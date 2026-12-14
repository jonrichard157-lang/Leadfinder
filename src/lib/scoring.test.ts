import { describe, expect, it } from 'vitest'
import { calculateOpportunityScore } from './scoring'

describe('calculateOpportunityScore', () => {
  it('empresa sem site, bem avaliada e ativa recebe score máximo', () => {
    expect(
      calculateOpportunityScore({ hasWebsite: false, rating: 4.8, reviewsCount: 120, phone: '(41) 99999-0000' })
    ).toBe(100)
  })

  it('ter site derruba o score', () => {
    const semSite = calculateOpportunityScore({ hasWebsite: false, rating: 4.2, reviewsCount: 30 })
    const comSite = calculateOpportunityScore({ hasWebsite: true, rating: 4.2, reviewsCount: 30 })
    expect(semSite - comSite).toBe(65)
  })

  it('aplica os pesos de nota, avaliações e telefone', () => {
    // 50 + 35 (sem site) + 6 (nota 4.0) + 4 (5 avaliações) + 5 (telefone)
    expect(calculateOpportunityScore({ hasWebsite: false, rating: 4.0, reviewsCount: 5, phone: '41999990000' })).toBe(100)
    // 50 - 30 (site) - 8 (nota < 3.5) - 8 (0 avaliações)
    expect(calculateOpportunityScore({ hasWebsite: true, rating: 3.0, reviewsCount: 0 })).toBe(4)
  })

  it('ignora telefone curto e trata valores nulos', () => {
    expect(calculateOpportunityScore({ hasWebsite: true, rating: null, reviewsCount: null, phone: '123' })).toBe(12)
  })

  it('sempre fica entre 0 e 100', () => {
    for (const hasWebsite of [true, false]) {
      for (const rating of [0, 1, 3.4, 4, 4.5, 5]) {
        for (const reviewsCount of [0, 1, 5, 20, 50, 5000]) {
          const s = calculateOpportunityScore({ hasWebsite, rating, reviewsCount, phone: '41999990000' })
          expect(s).toBeGreaterThanOrEqual(0)
          expect(s).toBeLessThanOrEqual(100)
        }
      }
    }
  })
})
