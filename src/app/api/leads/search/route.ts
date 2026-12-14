import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { searchLocalPlaces } from '@/lib/services/search'
import { parseSearchFilters } from '@/lib/validation/search'
import type { Json } from '@/types/database'
import type { Lead } from '@/types'

// Erros do banco que podem ser mostrados ao usuário como estão (mensagens escritas por nós).
const USER_FACING_HINTS: Record<string, number> = {
  search_limit: 403,
  rate_limit: 429,
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Não autorizado. Faça login para realizar buscas.' },
        { status: 401 }
      )
    }

    // 1. Valida os filtros antes de gastar cota.
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 })
    }
    const parsed = parseSearchFilters(body)
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }
    const filters = parsed.filters

    // Criado antes de consumir a cota: sem a service role configurada, falha sem gastar a busca.
    const admin = createAdminClient()

    // 2. Consome uma busca da cota (e do limite de frequência) antes de chamar o Google.
    const { error: quotaError } = await supabase.rpc('consume_search')
    if (quotaError) {
      const status = quotaError.hint ? USER_FACING_HINTS[quotaError.hint] : undefined
      if (status) {
        return NextResponse.json({ error: quotaError.message }, { status })
      }
      console.error('Falha ao verificar a cota de buscas:', quotaError)
      return NextResponse.json({ error: 'Não foi possível verificar sua cota. Tente novamente.' }, { status: 500 })
    }

    // 3. Busca no provedor. Se falhar, devolve a busca ao usuário.
    let rawLeads: Lead[]
    try {
      rawLeads = await searchLocalPlaces(filters)
    } catch (providerErr) {
      const { error: refundError } = await admin.rpc('refund_search', { p_user: user.id })
      if (refundError) console.error('Falha ao devolver a busca:', refundError)
      throw providerErr
    }

    // 4. Grava/atualiza o catálogo compartilhado. Só o servidor escreve em `leads`
    //    (migração 004), então os dados vêm sempre do provedor, nunca do navegador.
    if (rawLeads.length > 0) {
      const { error: upsertError } = await admin.from('leads').upsert(
        rawLeads.map((l) => ({
          place_id: l.id,
          name: l.name,
          category: l.category,
          address: l.address,
          city: l.city,
          state: l.state,
          phone: l.phone || null,
          has_website: l.hasWebsite,
          website: l.website || null,
          rating: l.rating,
          reviews_count: l.reviewsCount,
          opportunity_score: l.opportunityScore,
          source: l.source,
        })),
        { onConflict: 'place_id' }
      )
      if (upsertError) console.error('Erro ao salvar leads no catálogo:', upsertError)
    }

    // 5. Histórico de buscas do usuário.
    const { error: historyError } = await supabase.from('searches').insert({
      user_id: user.id,
      filters: filters as unknown as Json,
      results_count: rawLeads.length,
    })
    if (historyError) console.warn('Erro ao salvar histórico de busca:', historyError)

    // 6. Marca os leads que o usuário já salvou.
    const { data: savedRecords } = await supabase
      .from('saved_leads')
      .select('lead_id, leads(place_id)')
      .eq('user_id', user.id)

    const savedPlaceIds = new Set<string>()
    for (const r of savedRecords ?? []) {
      if (r.leads?.place_id) savedPlaceIds.add(r.leads.place_id)
      if (r.lead_id) savedPlaceIds.add(r.lead_id)
    }

    const finalLeads: Lead[] = rawLeads.map((l) => ({ ...l, saved: savedPlaceIds.has(l.id) }))

    return NextResponse.json({
      success: true,
      leads: finalLeads,
      total: finalLeads.length,
      filters,
    })
  } catch (err: unknown) {
    console.error('Erro na API de busca de leads:', err)
    // Mensagens do provedor de busca já são escritas para o usuário; o resto vira genérico.
    const message =
      err instanceof Error && err.message.startsWith('Não foi possível consultar o Google')
        ? err.message
        : err instanceof Error && err.message.startsWith('Busca indisponível')
          ? err.message
          : 'Erro interno ao realizar a busca. Tente novamente.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
