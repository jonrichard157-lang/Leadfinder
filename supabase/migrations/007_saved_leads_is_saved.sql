-- =============================================================================
-- 007: separa "Salvos" de "Em negociação"
-- - saved_leads passa a guardar também leads só acompanhados no funil (ex.: contatados
--   pelo botão "Enviar mensagem") sem que o usuário os tenha salvo.
-- - is_saved = true: aparece em "Salvos". Linhas existentes continuam salvas.
-- - A cota mensal (enforce_lead_quota, BEFORE INSERT) segue contando toda linha nova.
-- Idempotente. RODAR ANTES do deploy do código: o código novo filtra por is_saved
-- e, sem a coluna, as listas de leads voltam vazias. O código antigo ignora a coluna.
-- =============================================================================

ALTER TABLE public.saved_leads
  ADD COLUMN IF NOT EXISTS is_saved BOOLEAN NOT NULL DEFAULT true;
