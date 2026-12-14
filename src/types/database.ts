// Tipos do banco no formato gerado por `supabase gen types typescript`.
// Escrito a partir de supabase/migrations/. Quando o projeto estiver
// vinculado à CLI, substitua por: npm run db:types
// (veja docs/DEVELOPMENT.md).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          company: string | null
          plan: 'free' | 'pro' | 'agencia'
          role: 'user' | 'team' | 'admin'
          monthly_lead_limit: number
          leads_used_this_month: number
          monthly_search_limit: number
          searches_used_this_month: number
          usage_month: string
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          company?: string | null
          plan?: 'free' | 'pro' | 'agencia'
          role?: 'user' | 'team' | 'admin'
          monthly_lead_limit?: number
          leads_used_this_month?: number
          monthly_search_limit?: number
          searches_used_this_month?: number
          usage_month?: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
        Relationships: []
      }
      leads: {
        Row: {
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
          source: string
          raw_data: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          place_id?: string | null
          name: string
          category?: string | null
          address?: string | null
          city?: string | null
          state?: string | null
          phone?: string | null
          has_website?: boolean
          website?: string | null
          rating?: number
          reviews_count?: number
          opportunity_score?: number
          source?: string
          raw_data?: Json | null
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['leads']['Insert']>
        Relationships: []
      }
      saved_leads: {
        Row: {
          id: string
          user_id: string
          lead_id: string
          status: 'novo' | 'contatado' | 'em_negociacao' | 'convertido' | 'descartado'
          notes: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          lead_id: string
          status?: 'novo' | 'contatado' | 'em_negociacao' | 'convertido' | 'descartado'
          notes?: Json
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['saved_leads']['Insert']>
        Relationships: [
          {
            foreignKeyName: 'saved_leads_lead_id_fkey'
            columns: ['lead_id']
            isOneToOne: false
            referencedRelation: 'leads'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'saved_leads_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      searches: {
        Row: {
          id: string
          user_id: string
          filters: Json
          results_count: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          filters: Json
          results_count?: number
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['searches']['Insert']>
        Relationships: [
          {
            foreignKeyName: 'searches_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      consume_search: {
        Args: Record<string, never>
        Returns: Json
      }
      refund_search: {
        Args: { p_user: string }
        Returns: undefined
      }
      redeem_team_code: {
        Args: { p_code: string }
        Returns: Json
      }
      team_overview: {
        Args: Record<string, never>
        Returns: Json
      }
      create_team_code: {
        Args: { p_label?: string; p_max_uses?: number; p_valid_days?: number }
        Returns: Json
      }
      revoke_team_code: {
        Args: { p_code_id: string }
        Returns: undefined
      }
      remove_team_member: {
        Args: { p_user_id: string }
        Returns: undefined
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
