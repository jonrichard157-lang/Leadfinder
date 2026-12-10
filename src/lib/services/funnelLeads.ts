import type { SupabaseClient } from '@supabase/supabase-js'

// Situação dos leads do usuário para a busca (place_id = id do lead nos resultados):
// - emNegociacao: status diferente de "novo". A busca pula essas empresas e procura outras.
// - salvos: salvos que ainda estão como "novo". Aparecem na busca, marcados como "Salvo".
// Recebe o client da sessão do usuário (RLS limita às linhas dele).

const PAGE = 1000 // limite de linhas por consulta do PostgREST

interface Row {
  status: string
  is_saved: boolean | null
  leads: { place_id: string | null } | null
}

export async function getFunnelPlaceIds(
  supabase: SupabaseClient,
  userId: string
): Promise<{ emNegociacao: Set<string>; salvos: Set<string> }> {
  const emNegociacao = new Set<string>()
  const salvos = new Set<string>()

  try {
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from('saved_leads')
        .select('status, is_saved, leads(place_id)')
        .eq('user_id', userId)
        .range(from, from + PAGE - 1)
      if (error) throw error

      for (const r of (data ?? []) as unknown as Row[]) {
        const placeId = r.leads?.place_id
        if (!placeId) continue
        if (r.status !== 'novo') emNegociacao.add(placeId)
        else if (r.is_saved !== false) salvos.add(placeId)
      }
      if (!data || data.length < PAGE) break
    }
  } catch (err) {
    // Falhar aqui não deve impedir a busca: no pior caso, empresas em negociação reaparecem.
    console.warn('Não foi possível ler os leads do funil:', err)
  }

  return { emNegociacao, salvos }
}
