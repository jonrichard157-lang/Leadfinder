/**
 * Dígitos nacionais (DDD + número, 10 ou 11 dígitos) de um telefone brasileiro, ou null.
 * Mesma regra de public.normalize_br_phone() (migration 008): as duas precisam concordar
 * para que o opt-out encontre o lead no catálogo.
 */
export function phoneDigits(phone?: string | null): string | null {
  let d = (phone ?? '').replace(/\D/g, '')
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) d = d.slice(2)
  d = d.replace(/^0+/, '')
  return d.length === 10 || d.length === 11 ? d : null
}
