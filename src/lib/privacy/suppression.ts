import 'server-only'
import { createHmac } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { phoneDigits } from './phone'

/**
 * Lista de supressão do catálogo (LGPD Art. 18, § 2º — ver .lgpd/lia/a003-catalogo-leads.md).
 * O telefone nunca é guardado em claro: vira um HMAC com LEAD_SUPPRESSION_SECRET. Um SHA-256
 * puro de telefone se reverte por força bruta, porque o espaço de números é pequeno.
 */
export function hashPhone(digits: string): string | null {
  const secret = process.env.LEAD_SUPPRESSION_SECRET
  if (!secret) return null
  return createHmac('sha256', secret).update(digits).digest('hex')
}

export function hashIp(ip: string | null): string | null {
  const secret = process.env.LEAD_SUPPRESSION_SECRET
  if (!secret || !ip) return null
  return createHmac('sha256', secret).update(`ip:${ip}`).digest('hex')
}

type Suppressible = { id: string; phone?: string }

/**
 * Remove dos resultados os negócios que pediram para sair. Roda antes de gravar no catálogo e
 * antes de devolver ao assinante. Se a lista não puder ser consultada, falha fechado: devolver
 * um lead que pediu para sair é pior do que uma busca sem resultados.
 */
export async function filterSuppressed<T extends Suppressible>(
  admin: SupabaseClient | null,
  leads: T[]
): Promise<T[]> {
  if (leads.length === 0) return leads
  if (!admin) throw new Error('Lista de supressão indisponível: SUPABASE_SERVICE_ROLE_KEY ausente.')

  const placeIds = leads.map((l) => l.id)
  const hashByLead = new Map<string, string>()
  for (const l of leads) {
    const d = phoneDigits(l.phone)
    const h = d ? hashPhone(d) : null
    if (h) hashByLead.set(l.id, h)
  }
  if (!process.env.LEAD_SUPPRESSION_SECRET) {
    console.error('LEAD_SUPPRESSION_SECRET ausente: supressão só por place_id.')
  }

  const hashes = [...new Set(hashByLead.values())]
  const orFilter = [`place_id.in.(${placeIds.map((p) => `"${p.replace(/"/g, '')}"`).join(',')})`]
  if (hashes.length > 0) orFilter.push(`phone_hash.in.(${hashes.join(',')})`)

  const { data, error } = await admin
    .from('lead_suppressions')
    .select('place_id, phone_hash')
    .or(orFilter.join(','))
  if (error) throw new Error(`Falha ao consultar a lista de supressão: ${error.message}`)

  const blockedPlaces = new Set(data?.map((r) => r.place_id).filter(Boolean))
  const blockedHashes = new Set(data?.map((r) => r.phone_hash).filter(Boolean))
  return leads.filter((l) => !blockedPlaces.has(l.id) && !blockedHashes.has(hashByLead.get(l.id) ?? ''))
}
