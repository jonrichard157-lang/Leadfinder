'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Phone, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Input, Label } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

export default function RemoverMeuNegocioPage() {
  const [telefone, setTelefone] = useState('')
  const [site, setSite] = useState('')
  const [protocolo, setProtocolo] = useState<string | null>(null)
  const [enviado, setEnviado] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/privacidade/opt-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telefone, site }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Não foi possível concluir o pedido.')
      setProtocolo(json.protocolo ?? null)
      setEnviado(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir o pedido.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Remover meu negócio"
      subtitle="Tire o seu negócio da base de prospecção do OrbeLead."
      footer={
        <Link href="/" className="font-medium text-[var(--color-signal-600)]">
          Voltar para o início
        </Link>
      }
    >
      {enviado ? (
        <div className="rounded-lg border border-[var(--color-green-100)] bg-[var(--color-green-100)]/40 p-4">
          <div className="flex items-center gap-2 text-[var(--color-green-600)]">
            <CheckCircle2 size={18} />
            <p className="text-sm font-medium">Pedido concluído</p>
          </div>
          <p className="mt-1.5 text-sm text-[var(--color-ink-600)]">
            Se este número estava na nossa base, ele foi removido agora e não vai mais aparecer
            para os usuários do OrbeLead.
          </p>
          {protocolo && (
            <p className="mt-2 text-xs text-[var(--color-ink-500)]">
              Protocolo: <span className="font-mono">{protocolo}</span>
            </p>
          )}
          <p className="mt-2 text-xs text-[var(--color-ink-500)]">
            Quem já exportou a lista antes do seu pedido guarda uma cópia própria. Se essa pessoa
            entrar em contato, você pode pedir diretamente que ela apague os seus dados.
          </p>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <p className="text-sm text-[var(--color-ink-600)]">
            O OrbeLead mostra a profissionais (como criadores de sites) negócios locais encontrados
            no Google, com os dados que o próprio negócio publicou lá: nome, telefone, endereço e
            avaliações. Informe o telefone do seu negócio para sair da base. Não pedimos cadastro
            nem outros dados.
          </p>

          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <Label htmlFor="telefone">Telefone do negócio (com DDD)</Label>
            <Input
              id="telefone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(41) 99999-9999"
              icon={<Phone size={16} />}
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {/* Campo-isca contra robôs: escondido de pessoas e de leitores de tela. */}
          <div aria-hidden="true" className="hidden">
            <label htmlFor="site">Site</label>
            <input id="site" tabIndex={-1} autoComplete="off" value={site} onChange={(e) => setSite(e.target.value)} />
          </div>

          <Button type="submit" fullWidth size="lg" disabled={loading}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={18} className="animate-spin" />
                Enviando...
              </span>
            ) : (
              'Remover meu negócio'
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
