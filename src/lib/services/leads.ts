import { calculateOpportunityScore } from '@/lib/scoring'
import { supabase } from '@/lib/supabase'
import type { Lead, LeadNote, LeadStatus, DashboardStats } from '@/types'
import type { Json } from '@/types/database'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Leads vindos da busca usam o place_id (ex: "gp_ChIJ..."); os do banco usam o UUID.
 * Filtrar `id` (uuid) com um place_id faz o Postgres rejeitar a consulta inteira.
 */
function leadLookupColumn(leadId: string): 'id' | 'place_id' {
  return UUID_RE.test(leadId) ? 'id' : 'place_id'
}

interface DbLead {
  id: string
  place_id: string | null
  name: string
  category: string | null
  address: string | null
  city: string | null
  state: string | null
  phone: string | null
  has_website: boolean
  website: string | null
  rating: number
  reviews_count: number
  opportunity_score: number
  source: 'google_places' | 'manual'
  created_at: string
}

interface DbSavedLead {
  id: string
  user_id: string
  lead_id: string
  status: LeadStatus
  is_saved?: boolean // false: só acompanhado no funil, fora de "Salvos"
  notes: LeadNote[]
  created_at: string
  updated_at: string
  leads: DbLead | null
}

function mapDbLeadToLead(dbLead: DbLead, savedLead?: DbSavedLead | null): Lead {
  return {
    id: dbLead.id,
    name: dbLead.name,
    category: dbLead.category || 'Geral',
    address: dbLead.address || '',
    city: dbLead.city || '',
    state: dbLead.state || '',
    phone: dbLead.phone || undefined,
    hasWebsite: dbLead.has_website,
    website: dbLead.website || undefined,
    rating: Number(dbLead.rating) || 0,
    reviewsCount: dbLead.reviews_count || 0,
    // Recalculada na leitura: a coluna pode ter a nota de uma versão antiga da fórmula.
    opportunityScore: calculateOpportunityScore({
      hasWebsite: dbLead.has_website,
      rating: dbLead.rating,
      reviewsCount: dbLead.reviews_count,
      phone: dbLead.phone,
    }),
    status: savedLead?.status || 'novo',
    saved: Boolean(savedLead) && savedLead?.is_saved !== false,
    source: dbLead.source || 'google_places',
    foundAt: dbLead.created_at,
    notes: savedLead?.notes || [],
  }
}

/**
 * Leads que o usuário salvou de propósito (pasta "Salvos", Dashboard).
 */
export function getSavedLeads(userId: string): Promise<Lead[]> {
  return fetchUserLeads(userId, true)
}

/**
 * Todos os leads que o usuário acompanha: salvos e os que só estão no funil (ex.: contatados).
 */
export function getTrackedLeads(userId: string): Promise<Lead[]> {
  return fetchUserLeads(userId, false)
}

async function fetchUserLeads(userId: string, onlySaved: boolean): Promise<Lead[]> {
  try {
    let query = supabase
      .from('saved_leads')
      .select(`
        id,
        user_id,
        lead_id,
        status,
        is_saved,
        notes,
        created_at,
        updated_at,
        leads (*)
      `)
      .eq('user_id', userId)
    if (onlySaved) query = query.eq('is_saved', true)
    const { data, error } = await query.order('created_at', { ascending: false })

    if (error) {
      console.error('Erro ao buscar leads salvos:', error)
      return []
    }

    if (!data || data.length === 0) {
      return []
    }

    return (data as unknown as DbSavedLead[])
      .filter((row): row is DbSavedLead & { leads: DbLead } => row.leads !== null)
      .map((row) => mapDbLeadToLead(row.leads, row))
  } catch (err) {
    console.error('Falha inesperada ao buscar leads salvos:', err)
    return []
  }
}

/**
 * IDs (UUID e place_id) dos leads salvos pelo usuário, para marcar "Salvo" em resultados de busca.
 */
export async function getSavedLeadKeys(userId: string): Promise<Set<string>> {
  const keys = new Set<string>()
  const { data, error } = await supabase
    .from('saved_leads')
    .select('lead_id, leads(place_id)')
    .eq('user_id', userId)
    .eq('is_saved', true)

  if (error) {
    console.error('Erro ao buscar leads salvos:', error)
    return keys
  }

  ;(data as unknown as { lead_id: string; leads: { place_id: string | null } | null }[]).forEach((r) => {
    keys.add(r.lead_id)
    if (r.leads?.place_id) keys.add(r.leads.place_id)
  })
  return keys
}

/**
 * Busca os detalhes de um lead por ID.
 */
export async function getLeadById(leadId: string, userId?: string): Promise<Lead | null> {
  try {
    // 1. Tenta buscar no banco de dados na tabela `leads`
    const { data: dbLead, error } = await supabase
      .from('leads')
      .select('*')
      .eq(leadLookupColumn(leadId), leadId)
      .maybeSingle()

    if (!error && dbLead) {
      let savedRecord: DbSavedLead | null = null

      if (userId) {
        const { data: savedData } = await supabase
          .from('saved_leads')
          .select('*')
          .eq('user_id', userId)
          .eq('lead_id', dbLead.id)
          .maybeSingle()

        if (savedData) {
          savedRecord = savedData as unknown as DbSavedLead
        }
      }

      return mapDbLeadToLead(dbLead as DbLead, savedRecord)
    }

    if (error) {
      console.error('Erro ao buscar lead por ID:', error)
    }
    return null
  } catch (err) {
    console.error('Erro ao buscar lead por ID:', err)
    return null
  }
}

/**
 * Salva ou desmarca um lead na lista de prospecção do usuário.
 */
export async function toggleSaveLead(
  userId: string,
  lead: Lead
): Promise<{ saved: boolean; lead: Lead; error?: string }> {
  try {
    // 1. O lead precisa existir no catálogo `leads`. Só o servidor grava nele (rota de busca),
    //    para que nenhum usuário consiga inserir dados falsos vistos pelos demais.
    const { data: existingLead } = await supabase
      .from('leads')
      .select('id')
      .eq(leadLookupColumn(lead.id), lead.id)
      .maybeSingle()

    if (!existingLead) {
      return {
        saved: lead.saved,
        lead,
        error: 'Não foi possível salvar o lead. Refaça a busca e tente novamente.',
      }
    }

    const targetLeadId: string = existingLead.id

    // 2. Verifica se já está salvo pelo usuário
    const { data: existingSaved } = await supabase
      .from('saved_leads')
      .select('id, is_saved, status')
      .eq('user_id', userId)
      .eq('lead_id', targetLeadId)
      .maybeSingle()

    if (existingSaved && !existingSaved.is_saved) {
      // Já estava no funil (ex.: contatado): só passa a aparecer em "Salvos".
      const { error } = await supabase.from('saved_leads').update({ is_saved: true }).eq('id', existingSaved.id)
      if (error) return { saved: false, lead, error: 'Não foi possível salvar o lead.' }
      return { saved: true, lead: { ...lead, id: targetLeadId, saved: true } }
    } else if (existingSaved) {
      // Remove dos salvos. Se o lead já anda no funil, mantém o status e só tira de "Salvos".
      if (existingSaved.status !== 'novo') {
        await supabase.from('saved_leads').update({ is_saved: false }).eq('id', existingSaved.id)
      } else {
        await supabase.from('saved_leads').delete().eq('id', existingSaved.id)
      }
      return { saved: false, lead: { ...lead, id: targetLeadId, saved: false } }
    } else {
      // Salva para o usuário. O trigger `enforce_lead_quota` conta o uso do mês
      // e bloqueia quando o limite do plano é atingido (equipe não tem limite).
      const { error: saveError } = await supabase.from('saved_leads').insert({
        user_id: userId,
        lead_id: targetLeadId,
        status: lead.status || 'novo',
        notes: (lead.notes || []) as unknown as Json,
      })

      if (saveError) {
        console.error('Erro ao salvar lead:', saveError)
        return {
          saved: false,
          lead: { ...lead, id: targetLeadId, saved: false },
          error: saveError.hint === 'lead_limit' ? saveError.message : 'Não foi possível salvar o lead.',
        }
      }

      return { saved: true, lead: { ...lead, id: targetLeadId, saved: true } }
    }
  } catch (err) {
    console.error('Erro ao alternar salvamento de lead:', err)
    return { saved: lead.saved, lead, error: 'Não foi possível salvar o lead.' }
  }
}

/**
 * Define o status de um lead no funil sem salvá-lo em "Salvos".
 * Se o usuário ainda não acompanhava o lead, cria o registro (conta na cota do plano).
 * `onlyIfNovo`: não rebaixa um lead que já avançou (usado pelo "Enviar mensagem").
 */
export async function setLeadStatus(
  userId: string,
  lead: Lead,
  status: LeadStatus,
  { onlyIfNovo = false }: { onlyIfNovo?: boolean } = {}
): Promise<{ lead: Lead; error?: string }> {
  try {
    const { data: catalogLead } = await supabase
      .from('leads')
      .select('id')
      .eq(leadLookupColumn(lead.id), lead.id)
      .maybeSingle()
    if (!catalogLead) return { lead, error: 'Não foi possível atualizar o status. Refaça a busca.' }
    const leadId: string = catalogLead.id

    const { data: existing } = await supabase
      .from('saved_leads')
      .select('id, status, is_saved')
      .eq('user_id', userId)
      .eq('lead_id', leadId)
      .maybeSingle()

    if (existing) {
      const saved = existing.is_saved !== false
      if (onlyIfNovo && existing.status !== 'novo') {
        return { lead: { ...lead, id: leadId, status: existing.status, saved } }
      }
      const { error } = await supabase
        .from('saved_leads')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
      if (error) return { lead, error: 'Não foi possível atualizar o status.' }
      return { lead: { ...lead, id: leadId, status, saved } }
    }

    const { error } = await supabase.from('saved_leads').insert({
      user_id: userId,
      lead_id: leadId,
      status,
      is_saved: false,
      notes: lead.notes || [],
    })
    if (error) {
      console.error('Erro ao registrar status do lead:', error)
      return {
        lead,
        error: error.hint === 'lead_limit' ? error.message : 'Não foi possível atualizar o status.',
      }
    }
    return { lead: { ...lead, id: leadId, status, saved: false } }
  } catch (err) {
    console.error('Erro inesperado ao definir status do lead:', err)
    return { lead, error: 'Não foi possível atualizar o status.' }
  }
}

/**
 * Atualiza o status de prospecção de um lead salvo (ex: 'novo' -> 'em_negociacao').
 */
export async function updateLeadStatus(
  userId: string,
  leadId: string,
  status: LeadStatus
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('saved_leads')
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('lead_id', leadId)

    if (error) {
      console.error('Erro ao atualizar status do lead:', error)
      return false
    }

    return true
  } catch (err) {
    console.error('Erro inesperado ao atualizar status do lead:', err)
    return false
  }
}

/**
 * Adiciona uma anotação a um lead salvo pelo usuário.
 */
export async function addLeadNote(
  userId: string,
  leadId: string,
  content: string
): Promise<LeadNote[]> {
  try {
    const { data: savedRecord, error: fetchErr } = await supabase
      .from('saved_leads')
      .select('id, notes')
      .eq('user_id', userId)
      .eq('lead_id', leadId)
      .maybeSingle()

    if (fetchErr || !savedRecord) {
      console.error('Lead não encontrado nos salvos para adicionar nota:', fetchErr)
      const newNote: LeadNote = {
        id: crypto.randomUUID(),
        content,
        createdAt: new Date().toISOString(),
      }
      return [newNote]
    }

    const currentNotes: LeadNote[] = Array.isArray(savedRecord.notes) ? (savedRecord.notes as unknown as LeadNote[]) : []
    const newNote: LeadNote = {
      id: crypto.randomUUID(),
      content,
      createdAt: new Date().toISOString(),
    }

    const updatedNotes = [newNote, ...currentNotes]

    const { error: updateErr } = await supabase
      .from('saved_leads')
      .update({
        notes: updatedNotes as unknown as Json,
        updated_at: new Date().toISOString(),
      })
      .eq('id', savedRecord.id)

    if (updateErr) {
      console.error('Erro ao salvar anotação no banco:', updateErr)
    }

    return updatedNotes
  } catch (err) {
    console.error('Falha ao adicionar anotação:', err)
    return [{ id: crypto.randomUUID(), content, createdAt: new Date().toISOString() }]
  }
}

/**
 * Calcula as estatísticas em tempo real para o Dashboard do usuário.
 */
export async function getUserDashboardStats(userId: string): Promise<DashboardStats> {
  try {
    const [savedLeads, { data: searches }] = await Promise.all([
      getSavedLeads(userId),
      supabase.from('searches').select('results_count').eq('user_id', userId),
    ])

    const leadsFound = (searches ?? []).reduce((sum, s) => sum + (s.results_count || 0), 0)
    const leadsSaved = savedLeads.length
    const leadsWithoutWebsite = savedLeads.filter((l) => !l.hasWebsite).length
    const highOpportunity = savedLeads.filter((l) => l.opportunityScore >= 75).length

    return {
      leadsFound,
      leadsSaved,
      leadsWithoutWebsite,
      highOpportunity,
    }
  } catch (err) {
    console.error('Erro ao calcular estatísticas do dashboard:', err)
    return {
      leadsFound: 0,
      leadsSaved: 0,
      leadsWithoutWebsite: 0,
      highOpportunity: 0,
    }
  }
}

