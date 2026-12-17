'use client'

import { useState } from 'react'
import { Phone, MessageCircle, Link2, Globe, GlobeLock, Bookmark, ArrowUpRight, Send } from 'lucide-react'
import type { Lead, LeadStatus } from '@/types'
import { setLeadStatus } from '@/lib/services/leads'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { OpportunityScore } from './OpportunityScore'
import { StatusBadge } from './StatusBadge'
import { linkLabel, whatsappUrl } from '@/lib/contact'
import { cn } from '@/lib/utils'
import { classificarSite, gerarMensagem, linkWhatsApp, normalizarTelefone, type Remetente } from '@/lib/mensagem'

interface LeadCardProps {
  lead: Lead
  /** Assinante que se apresenta na mensagem pronta. */
  remetente: Remetente
  onToggleSave?: (id: string) => void
  onViewDetails?: (id: string) => void
  /** Chamado quando o card muda o lead (ex.: vira "contatado" ao enviar mensagem). */
  onLeadChange?: (previousId: string, lead: Lead) => void
}

// O card mostra só o necessário para entrar em contato; endereço, avaliações e anotações
// ficam na página de detalhes.
export function LeadCard({ lead, remetente, onToggleSave, onViewDetails, onLeadChange }: LeadCardProps) {
  const whatsapp = whatsappUrl(lead.phone)
  const [mensagemTruncada, setMensagemTruncada] = useState(false)
  const [statusLocal, setStatusLocal] = useState<LeadStatus | null>(null)
  const [erroStatus, setErroStatus] = useState<string | null>(null)
  const status = statusLocal ?? lead.status
  const podeEnviarMensagem =
    normalizarTelefone(lead.phone).tipo === 'movel' && classificarSite(lead.website) !== 'proprio'

  // Gera no clique para sortear uma variação nova a cada abertura.
  function abrirMensagem() {
    const texto = gerarMensagem(lead, remetente)
    const link = texto ? linkWhatsApp(lead.phone, texto) : null
    if (!link) return
    setMensagemTruncada(link.truncado)
    // Abre antes de qualquer await: senão o navegador bloqueia a nova aba.
    window.open(link.url, '_blank', 'noopener,noreferrer')
    marcarContatado()
  }

  async function marcarContatado() {
    if (status !== 'novo') return
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return
    setStatusLocal('contatado')
    setErroStatus(null)
    const res = await setLeadStatus(user.id, lead, 'contatado', { onlyIfNovo: true })
    if (res.error) {
      setStatusLocal(null)
      setErroStatus(`Mensagem aberta, mas o status não foi salvo: ${res.error}`)
      return
    }
    setStatusLocal(res.lead.status)
    onLeadChange?.(lead.id, res.lead)
  }

  return (
    <Card className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-[var(--color-ink-900)]">
            {lead.name}
          </p>
          <p className="mt-0.5 text-sm text-[var(--color-ink-500)]">{lead.category}</p>
        </div>
        <OpportunityScore score={lead.opportunityScore} />
      </div>

      <div className="flex flex-col gap-2 text-sm">
        {lead.phone ? (
          <div className="flex items-center justify-between gap-2">
            <a
              href={`tel:${lead.phone}`}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-900)] hover:text-[var(--color-signal-600)]"
            >
              <Phone size={14} className="text-[var(--color-ink-400)]" />
              {lead.phone}
            </a>
            {whatsapp && (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-[var(--color-green-100)] px-2 py-0.5 text-xs font-medium text-[var(--color-green-600)] hover:brightness-95"
              >
                <MessageCircle size={12} />
                WhatsApp
              </a>
            )}
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[var(--color-ink-400)]">
            <Phone size={14} />
            Sem telefone
          </span>
        )}
        {lead.website && (
          <a
            href={lead.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-w-0 items-center gap-1.5 text-[var(--color-signal-600)] hover:underline"
          >
            <Link2 size={14} className="shrink-0 text-[var(--color-ink-400)]" />
            <span className="truncate">{linkLabel(lead.website)}</span>
          </a>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {lead.hasWebsite ? (
          <Badge tone="neutral" icon={<Globe size={12} />}>
            Com website
          </Badge>
        ) : (
          <Badge tone="red" icon={<GlobeLock size={12} />}>
            Sem website
          </Badge>
        )}
        {status !== 'novo' && <StatusBadge status={status} />}
      </div>

      {podeEnviarMensagem && (
        <div className="flex flex-col gap-1">
          <Button variant="secondary" size="sm" fullWidth icon={<Send size={14} />} onClick={abrirMensagem}>
            Enviar mensagem
          </Button>
          {mensagemTruncada && (
            <p className="text-xs text-[var(--color-red-600)]">
              A mensagem passou de 2000 caracteres e foi cortada. Revise antes de enviar.
            </p>
          )}
          {erroStatus && <p className="text-xs text-[var(--color-red-600)]">{erroStatus}</p>}
        </div>
      )}

      <div className="mt-auto flex items-center gap-2 border-t border-[var(--color-ink-100)] pt-4">
        <Button
          variant="secondary"
          size="sm"
          fullWidth
          icon={<Bookmark size={14} className={cn(lead.saved && 'fill-current')} />}
          onClick={() => onToggleSave?.(lead.id)}
        >
          {lead.saved ? 'Salvo' : 'Salvar'}
        </Button>
        <Button
          variant="primary"
          size="sm"
          fullWidth
          icon={<ArrowUpRight size={14} />}
          iconPosition="right"
          onClick={() => onViewDetails?.(lead.id)}
        >
          Ver detalhes
        </Button>
      </div>
    </Card>
  )
}
