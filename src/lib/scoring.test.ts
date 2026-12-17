import { describe, expect, it } from 'vitest'
import { calculateOpportunityScore as score, SCORE_WEIGHTS } from './scoring'

const celular = '(41) 99999-0000'

describe('calculateOpportunityScore', () => {
  it('os pesos somam 100 e só o lead ideal chega lá', () => {
    expect(Object.values(SCORE_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100)
    expect(score({ hasWebsite: false, rating: 5, reviewsCount: 5000, phone: celular })).toBe(100)
  })

  it('separa leads sem site que antes empatavam em 100', () => {
    const forte = score({ hasWebsite: false, rating: 4.8, reviewsCount: 96, phone: celular })
    const medio = score({ hasWebsite: false, rating: 4.2, reviewsCount: 11, phone: celular })
    const fraco = score({ hasWebsite: false, rating: 0, reviewsCount: 0, phone: celular })
    expect([forte, medio, fraco]).toEqual([94, 78, 55])
  })

  it('ter site tira 45 pontos e impede "alta oportunidade" (75)', () => {
    const base = { rating: 5, reviewsCount: 5000, phone: celular }
    expect(score({ ...base, hasWebsite: false }) - score({ ...base, hasWebsite: true })).toBe(45)
    expect(score({ ...base, hasWebsite: true })).toBeLessThan(75)
  })

  it('um único 5 estrelas vale menos que muitas avaliações boas', () => {
    expect(score({ hasWebsite: false, rating: 5, reviewsCount: 1 })).toBeLessThan(
      score({ hasWebsite: false, rating: 4.5, reviewsCount: 40 })
    )
  })

  it('celular vale mais que fixo, que vale mais que nada', () => {
    const nota = (phone?: string) => score({ hasWebsite: false, phone })
    expect([nota(celular), nota('(41) 3333-0000'), nota('123'), nota()]).toEqual([55, 50, 45, 45])
  })

  it('nunca diminui com mais avaliações boas e fica entre 0 e 100', () => {
    for (const hasWebsite of [true, false]) {
      for (const rating of [0, 1, 3.4, 4, 4.5, 5]) {
        const notas = [0, 1, 5, 20, 50, 200, 5000].map((reviewsCount) => score({ hasWebsite, rating, reviewsCount }))
        expect(Math.min(...notas)).toBeGreaterThanOrEqual(0)
        expect(Math.max(...notas)).toBeLessThanOrEqual(100)
        if (rating >= 4) expect(notas).toEqual([...notas].sort((a, b) => a - b))
      }
    }
    expect(score({ hasWebsite: true, rating: null, reviewsCount: null })).toBe(0)
  })
})
