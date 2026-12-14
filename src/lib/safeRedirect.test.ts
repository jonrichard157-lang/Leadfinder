import { describe, expect, it } from 'vitest'
import { safeRedirectPath } from './safeRedirect'

describe('safeRedirectPath', () => {
  it('aceita caminhos internos', () => {
    expect(safeRedirectPath('/app/meus-leads')).toBe('/app/meus-leads')
    expect(safeRedirectPath('/app/resultados?location=Curitiba%2C+PR')).toBe('/app/resultados?location=Curitiba%2C+PR')
  })

  it.each([
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    'javascript:alert(1)',
    'evil.com',
    '/\tevil',
    ' /app',
  ])('bloqueia %s', (value) => {
    expect(safeRedirectPath(value)).toBe('/app')
  })

  it('usa o padrão quando vazio', () => {
    expect(safeRedirectPath(null)).toBe('/app')
    expect(safeRedirectPath('', '/login')).toBe('/login')
  })
})
