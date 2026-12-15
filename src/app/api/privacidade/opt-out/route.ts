import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { phoneDigits } from '@/lib/privacy/phone'
import { hashIp, hashPhone } from '@/lib/privacy/suppression'

/**
 * Opt-out público do dono de negócio (LGPD Art. 18, § 2º). Não exige conta nem dados além do
 * telefone (Art. 6º, III, e Art. 18, § 5º — sem ônus ao titular). Remove o negócio do catálogo
 * na hora e impede que ele volte nas próximas buscas.
 */
const Body = z.object({
  telefone: z.string().trim().min(8).max(30),
  // Campo-isca: invisível para pessoas, preenchido por robôs.
  site: z.string().max(0).optional().or(z.literal('')),
})

const MAX_PEDIDOS_POR_HORA = 5

export async function POST(request: NextRequest) {
  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Informe um telefone válido.' }, { status: 400 })
  }

  const digits = phoneDigits(parsed.data.telefone)
  if (!digits) {
    return NextResponse.json(
      { error: 'Telefone inválido. Use o número com DDD, como aparece no Google.' },
      { status: 400 }
    )
  }

  const admin = createAdminClient()
  const phoneHash = hashPhone(digits)
  if (!admin || !phoneHash) {
    console.error('Opt-out: SUPABASE_SERVICE_ROLE_KEY ou LEAD_SUPPRESSION_SECRET ausente.')
    return NextResponse.json(
      { error: 'Serviço temporariamente indisponível. Escreva para o encarregado de dados.' },
      { status: 503 }
    )
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null
  const ipHash = hashIp(ip)
  if (ipHash) {
    const umaHoraAtras = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    const { count } = await admin
      .from('dsar_requests')
      .select('id', { count: 'exact', head: true })
      .eq('requester_ip_hash', ipHash)
      .gte('received_at', umaHoraAtras)
    if ((count ?? 0) >= MAX_PEDIDOS_POR_HORA) {
      return NextResponse.json({ error: 'Muitos pedidos. Tente de novo em uma hora.' }, { status: 429 })
    }
  }

  const { data, error } = await admin.rpc('suppress_lead', {
    p_phone_digits: digits,
    p_phone_hash: phoneHash,
    p_ip_hash: ipHash,
  })
  if (error) {
    console.error('Opt-out: falha ao registrar:', error.message)
    return NextResponse.json({ error: 'Não foi possível concluir agora. Tente de novo.' }, { status: 500 })
  }

  // Mesma resposta haja ou não o número no catálogo: não revela quem está na base.
  const result = data as { request_id?: string } | null
  return NextResponse.json({ ok: true, protocolo: result?.request_id ?? null })
}
