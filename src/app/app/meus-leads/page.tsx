'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Search, FileSpreadsheet, Loader2, Bookmark, Handshake } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { LeadCard } from '@/components/leads/LeadCard'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useUser } from '@/hooks/useUser'
import { getTrackedLeads, toggleSaveLead } from '@/lib/services/leads'
import { exportLeadsToCsv } from '@/lib/export'
import type { Lead, LeadStatus } from '@/types'
import { cn } from '@/lib/utils'

type Pasta = 'salvos' | 'negociacao'

const PASTAS: Array<{ id: Pasta; label: string; icon: typeof Bookmark }> = [
  { id: 'salvos', label: 'Salvos', icon: Bookmark },
  { id: 'negociacao', label: 'Em negociação', icon: Handshake },
]

// Abas dentro de "Em negociação": todo lead que saiu do status "novo".
const TABS: Array<{ id: LeadStatus | 'todos'; label: string }> = [
  { id: 'todos', label: 'Todos' },
  { id: 'contatado', label: 'Contatados' },
  { id: 'em_negociacao', label: 'Em negociação' },
  { id: 'convertido', label: 'Convertidos' },
  { id: 'descartado', label: 'Descartados' },
]

function naPasta(lead: Lead, pasta: Pasta) {
  return pasta === 'salvos' ? lead.saved : lead.status !== 'novo'
}

export default function MyLeadsPage() {
  const router = useRouter()
  const { user, profile } = useUser()
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [pasta, setPasta] = useState<Pasta>('salvos')
  const [activeTab, setActiveTab] = useState<LeadStatus | 'todos'>('todos')
  const [query, setQuery] = useState('')
  const [, startTransition] = useTransition()

  useEffect(() => {
    async function loadLeads() {
      if (!user) return
      setLoading(true)
      try {
        const data = await getTrackedLeads(user.id)
        setLeads(data)
      } finally {
        setLoading(false)
      }
    }

    loadLeads()
  }, [user])

  const leadsDaPasta = useMemo(() => leads.filter((l) => naPasta(l, pasta)), [leads, pasta])

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return leadsDaPasta.filter((lead) => {
      const matchesTab = pasta === 'salvos' || activeTab === 'todos' || lead.status === activeTab
      const matchesQuery =
        lead.name.toLowerCase().includes(q) ||
        lead.category.toLowerCase().includes(q) ||
        lead.city.toLowerCase().includes(q)
      return matchesTab && matchesQuery
    })
  }, [leadsDaPasta, pasta, activeTab, query])

  async function handleToggleSave(id: string) {
    if (!user) return
    const targetLead = leads.find((l) => l.id === id)
    if (!targetLead) return

    // Atualização otimista. Lead que já anda no funil continua em "Em negociação".
    const novoSaved = !targetLead.saved
    setLeads((prev) =>
      novoSaved || targetLead.status !== 'novo'
        ? prev.map((l) => (l.id === id ? { ...l, saved: novoSaved } : l))
        : prev.filter((l) => l.id !== id)
    )

    startTransition(async () => {
      const res = await toggleSaveLead(user.id, targetLead)
      if (res.error) {
        setLeads((prev) => (prev.some((l) => l.id === id) ? prev.map((l) => (l.id === id ? targetLead : l)) : [targetLead, ...prev]))
        window.alert(res.error)
      }
    })
  }

  function handleLeadChange(previousId: string, changed: Lead) {
    setLeads((prev) => prev.map((l) => (l.id === previousId ? changed : l)))
  }

  function handleExportCsv() {
    const nome = pasta === 'salvos' ? 'salvos' : `negociacao-${activeTab}`
    exportLeadsToCsv(filtered.length > 0 ? filtered : leadsDaPasta, `orbelead-meus-leads-${nome}`)
  }

  return (
    <AppLayout
      title="Meus Leads"
      subtitle={
        loading
          ? 'Carregando seus leads...'
          : `${leads.filter((l) => l.saved).length} salvos · ${leads.filter((l) => l.status !== 'novo').length} em negociação`
      }
    >
      <div className="flex flex-col gap-6">
        {/* Pastas */}
        <div className="flex gap-1 border-b border-[var(--color-ink-200)]">
          {PASTAS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setPasta(id)
                setActiveTab('todos')
              }}
              className={cn(
                '-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
                pasta === id
                  ? 'border-[var(--color-signal-600)] text-[var(--color-ink-900)]'
                  : 'border-transparent text-[var(--color-ink-500)] hover:text-[var(--color-ink-800)]'
              )}
            >
              <Icon size={16} />
              {label}
              <span className="rounded-full bg-[var(--color-ink-100)] px-1.5 text-xs font-semibold text-[var(--color-ink-600)]">
                {leads.filter((l) => naPasta(l, id)).length}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Status Tabs (só em "Em negociação") */}
          <div className="flex flex-wrap gap-1.5">
            {pasta === 'negociacao' && TABS.map((tab) => {
              const count =
                tab.id === 'todos' ? leadsDaPasta.length : leadsDaPasta.filter((l) => l.status === tab.id).length
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                    activeTab === tab.id
                      ? 'bg-[var(--color-signal-600)] text-white'
                      : 'border border-[var(--color-ink-200)] bg-white text-[var(--color-ink-600)] hover:bg-[var(--color-ink-50)]'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 text-xs font-semibold',
                      activeTab === tab.id
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--color-ink-100)] text-[var(--color-ink-600)]'
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="sm:w-64">
              <Input
                placeholder="Buscar por nome ou cidade..."
                icon={<Search size={16} />}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <Button
              variant="secondary"
              size="md"
              icon={<FileSpreadsheet size={16} />}
              onClick={handleExportCsv}
              disabled={leadsDaPasta.length === 0}
            >
              Exportar CSV
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-[var(--color-ink-400)]">
            <Loader2 size={32} className="animate-spin text-[var(--color-signal-600)]" />
            <p className="mt-3 text-sm">Carregando seus leads do banco de dados...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--color-ink-200)] py-16 text-center">
            <p className="font-medium text-[var(--color-ink-700)]">Nenhum lead encontrado</p>
            <p className="mt-1 text-sm text-[var(--color-ink-500)]">
              {leadsDaPasta.length === 0
                ? pasta === 'salvos'
                  ? 'Você ainda não salvou nenhum lead. Realize uma busca para começar sua lista!'
                  : 'Nenhum lead em negociação. Ao clicar em "Enviar mensagem", o lead aparece aqui como contatado.'
                : 'Nenhum lead corresponde aos filtros ou busca selecionada.'}
            </p>
            {leadsDaPasta.length === 0 && pasta === 'salvos' && (
              <div className="mt-4">
                <Button size="sm" onClick={() => router.push('/app/buscar')}>
                  Buscar Novos Leads
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={lead}
                remetente={{ nome: profile?.full_name, empresa: profile?.company }}
                onToggleSave={handleToggleSave}
                onLeadChange={handleLeadChange}
                onViewDetails={(id) => router.push(`/app/leads/${id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
