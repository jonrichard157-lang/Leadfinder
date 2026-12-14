import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

/**
 * Cliente com a service role: ignora o RLS. Usar SOMENTE em código de servidor
 * (Route Handlers / Server Actions), nunca em componentes 'use client'.
 * A variável SUPABASE_SERVICE_ROLE_KEY não tem prefixo NEXT_PUBLIC_, então o Next
 * não a envia para o navegador.
 */
export function createAdminClient() {
  if (typeof window !== 'undefined') {
    throw new Error('createAdminClient só pode ser usado no servidor.')
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY não configurada no servidor.')
  }

  return createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
