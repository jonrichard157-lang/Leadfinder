import Link from 'next/link'
import { ArrowRight, GlobeLock, MessageCircle, Star } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { gerarMensagem } from '@/lib/mensagem'
import { calculateOpportunityScore } from '@/lib/scoring'

// Empresas fictícias. A nota e a mensagem saem das mesmas funções que o produto usa.
const EXEMPLOS = [
  { name: 'Clínica Sorriso Claro', category: 'Clínica odontológica', rating: 4.8, reviewsCount: 96 },
  { name: 'Odonto Vila Nova', category: 'Clínica odontológica', rating: 4.2, reviewsCount: 11 },
  { name: 'Consultório Dr. Exemplo', category: 'Dentista', rating: 3.4, reviewsCount: 7 },
]
const CIDADE = 'Sorocaba'
const MENSAGEM = gerarMensagem(
  { name: EXEMPLOS[0].name, category: EXEMPLOS[0].category, city: CIDADE },
  { nome: 'Ana' },
  new Date(2026, 0, 1, 9),
  () => 0
)

export function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 md:px-6 md:pt-24">
      <div className="grid items-center gap-12 md:grid-cols-2 md:gap-8">
        <div>
          <h1 className="text-balance font-display text-4xl font-semibold leading-[1.1] text-[var(--color-ink-900)] md:text-5xl">
            Encontre empresas que ainda não têm site.
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-[var(--color-ink-600)]">
            Escolha a cidade e o nicho. O OrbeLead lista os negócios locais sem site próprio, dá uma
            nota para cada um e deixa a primeira mensagem pronta no WhatsApp. Feito para quem vende
            sites e marketing digital.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/cadastro">
              <Button size="lg" icon={<ArrowRight size={18} />} iconPosition="right" fullWidth>
                Começar grátis
              </Button>
            </Link>
            <a href="#como-funciona">
              <Button size="lg" variant="secondary" fullWidth>
                Ver como funciona
              </Button>
            </a>
          </div>
          <p className="mt-4 text-sm text-[var(--color-ink-500)]">
            Sem cartão de crédito. 10 buscas e 10 leads salvos grátis por mês.
          </p>
        </div>

        {/* O fluxo inteiro: busca, lead com nota, mensagem e WhatsApp. */}
        <figure>
          <div className="rounded-xl border border-[var(--color-ink-100)] bg-white p-1.5 shadow-[0_1px_2px_rgba(17,26,46,0.06),0_12px_32px_-16px_rgba(17,26,46,0.18)]">
            <p className="border-b border-[var(--color-ink-100)] px-4 py-3 text-xs font-medium text-[var(--color-ink-500)]">
              Clínica odontológica em {CIDADE}, SP · só sem site
            </p>
            <ul className="divide-y divide-[var(--color-ink-100)]">
              {EXEMPLOS.map((row) => (
                <li key={row.name} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--color-ink-900)]">{row.name}</p>
                    <p className="mt-0.5 flex items-center gap-3 text-xs text-[var(--color-ink-500)]">
                      <span className="flex items-center gap-1">
                        <Star size={12} className="fill-[var(--color-amber-500)] text-[var(--color-amber-500)]" />
                        {row.rating.toLocaleString('pt-BR')} ({row.reviewsCount})
                      </span>
                      <span className="flex items-center gap-1 text-[var(--color-red-600)]">
                        <GlobeLock size={12} />
                        Sem site
                      </span>
                    </p>
                  </div>
                  <p className="shrink-0 text-right">
                    <span className="block font-display text-xl font-semibold text-[var(--color-ink-900)]">
                      {calculateOpportunityScore({ ...row, hasWebsite: false, phone: '(15) 90000-0000' })}
                    </span>
                    <span className="block text-xs text-[var(--color-ink-500)]">de 100</span>
                  </p>
                </li>
              ))}
            </ul>
            <div className="rounded-lg bg-[var(--color-green-100)]/50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-green-600)]">
                <MessageCircle size={14} />
                Mensagem pronta para {EXEMPLOS[0].name}
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--color-ink-700)]">
                {MENSAGEM}
              </p>
            </div>
          </div>
          <figcaption className="mt-3 text-center text-xs text-[var(--color-ink-500)]">
            Exemplo ilustrativo, com empresas fictícias.
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
