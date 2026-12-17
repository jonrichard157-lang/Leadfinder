import { normalizarTelefone } from '@/lib/mensagem'

interface OpportunityScoreParams {
  hasWebsite: boolean
  rating?: number | null
  reviewsCount?: number | null
  phone?: string | null
  category?: string | null
}

/** Pontos máximos de cada sinal. Somam 100: a nota só chega ao teto se todos forem ótimos. */
export const SCORE_WEIGHTS = { semSite: 45, avaliacoes: 30, nota: 15, contato: 10 } as const

const REVIEWS_FOR_MAX = 200
const PRIOR_RATING = 4
const PRIOR_REVIEWS = 5

/**
 * Opportunity Score (0 a 100): quanto vale a pena abordar a empresa para vender um site.
 * - Sem site próprio: 45.
 * - Movimento, pelo número de avaliações: até 30, em escala logarítmica (ir de 5 para 50
 *   importa mais do que de 150 para 195). Máximo com 200.
 * - Nota no Google: até 15, de 3,0 a 5,0. Com poucas avaliações, a nota é puxada para 4,0,
 *   para um único 5 estrelas não valer tanto quanto cem.
 * - Contato: celular 10 (dá para chamar no WhatsApp), fixo 5.
 */
export function calculateOpportunityScore({
  hasWebsite,
  rating,
  reviewsCount,
  phone,
}: OpportunityScoreParams): number {
  const stars = Number(rating) || 0
  const reviews = Math.max(0, Number(reviewsCount) || 0)

  let score = hasWebsite ? 0 : SCORE_WEIGHTS.semSite

  score += SCORE_WEIGHTS.avaliacoes * Math.min(1, Math.log1p(reviews) / Math.log1p(REVIEWS_FOR_MAX))

  if (stars > 0 && reviews > 0) {
    const ajustada = (stars * reviews + PRIOR_RATING * PRIOR_REVIEWS) / (reviews + PRIOR_REVIEWS)
    score += SCORE_WEIGHTS.nota * Math.min(1, Math.max(0, (ajustada - 3) / 2))
  }

  const { tipo } = normalizarTelefone(phone ?? undefined)
  if (tipo === 'movel') score += SCORE_WEIGHTS.contato
  else if (tipo === 'fixo') score += SCORE_WEIGHTS.contato / 2

  return Math.round(score)
}
