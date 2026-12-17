-- ==============================================================================
-- 009 — CUSTO DE API POR BUSCA
-- Quantas requisições ao Google Places cada busca gastou. NULL nas buscas antigas.
-- Pode ser executado mais de uma vez. Relatórios: supabase/checks/metricas.sql
-- ==============================================================================
ALTER TABLE public.searches ADD COLUMN IF NOT EXISTS google_requests INTEGER;
