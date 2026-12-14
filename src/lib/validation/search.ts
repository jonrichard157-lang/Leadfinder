import { z } from 'zod'
import type { SearchFilters } from '@/types'

// Valores vazios/ausentes caem no padrão, como antes; valores fora dos limites são rejeitados.
const emptyToUndefined = (v: unknown) => (v === '' || v === null ? undefined : v)

export const searchFiltersSchema = z.object({
  location: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(2, 'Informe a cidade.').max(120, 'Localização muito longa.').default('Curitiba, PR')
  ),
  category: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).max(80, 'Categoria muito longa.').default('Todas as categorias')
  ),
  radiusKm: z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(1, 'Raio mínimo de 1 km.').max(50, 'Raio máximo de 50 km.').default(10)
  ),
  onlyWithoutWebsite: z.preprocess((v) => v !== false && v !== 'false', z.boolean()),
  minRating: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(5).default(0)),
  minReviews: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(100000).default(0)),
})

export type ParsedSearch =
  | { ok: true; filters: SearchFilters }
  | { ok: false; error: string }

export function parseSearchFilters(body: unknown): ParsedSearch {
  const result = searchFiltersSchema.safeParse(body ?? {})
  if (!result.success) {
    return { ok: false, error: result.error.issues[0]?.message ?? 'Filtros inválidos.' }
  }
  return { ok: true, filters: result.data }
}
