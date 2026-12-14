import { describe, expect, it } from 'vitest'
import { parseSearchFilters } from './search'

describe('parseSearchFilters', () => {
  it('aplica os padrões para corpo vazio', () => {
    expect(parseSearchFilters({})).toEqual({
      ok: true,
      filters: {
        location: 'Curitiba, PR',
        category: 'Todas as categorias',
        radiusKm: 10,
        onlyWithoutWebsite: true,
        minRating: 0,
        minReviews: 0,
      },
    })
  })

  it('converte números enviados como texto e respeita onlyWithoutWebsite=false', () => {
    const r = parseSearchFilters({ location: ' São Paulo, SP ', radiusKm: '25', minRating: '4.5', minReviews: '10', onlyWithoutWebsite: false })
    expect(r).toMatchObject({
      ok: true,
      filters: { location: 'São Paulo, SP', radiusKm: 25, minRating: 4.5, minReviews: 10, onlyWithoutWebsite: false },
    })
  })

  it.each([
    [{ radiusKm: 500 }, 'Raio máximo'],
    [{ radiusKm: 0.5 }, 'Raio mínimo'],
    [{ location: 'x'.repeat(200) }, 'Localização muito longa'],
    [{ category: 'x'.repeat(100) }, 'Categoria muito longa'],
  ])('rejeita %o', (body, message) => {
    const r = parseSearchFilters(body)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toContain(message)
  })

  it('rejeita nota fora de 0–5 e avaliações negativas', () => {
    expect(parseSearchFilters({ minRating: 6 }).ok).toBe(false)
    expect(parseSearchFilters({ minReviews: -1 }).ok).toBe(false)
  })
})
