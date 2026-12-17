import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Guarda quantas requisições ao Google a busca gastou (custo por conta: supabase/checks/metricas.sql).
 * Atualização separada e sem lançar erro: sem a migration 009, a busca e o histórico seguem normais.
 */
export async function recordGoogleRequests(admin: SupabaseClient | null, searchId: string, requests: number) {
  if (!admin) return
  const { error } = await admin.from('searches').update({ google_requests: requests }).eq('id', searchId)
  if (error) console.warn('Erro ao registrar o custo da busca:', error.message)
}
