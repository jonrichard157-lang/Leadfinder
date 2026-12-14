-- ==============================================================================
-- ORBELEAD — FASE 0: ENDURECIMENTO DE SEGURANÇA
-- Execute no SQL Editor do Supabase depois de 002 e 003.
-- Pode ser executado mais de uma vez sem efeitos colaterais.
--
-- ANTES de executar: configure SUPABASE_SERVICE_ROLE_KEY na Vercel e faça o deploy
-- do código desta fase. Depois desta migração, só o servidor grava em `leads`.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. CATÁLOGO `leads`: SEM ESCRITA PELO NAVEGADOR
--    Antes, qualquer usuário logado podia inserir qualquer empresa (WITH CHECK true)
--    direto pela API do Supabase. Agora só a API de busca (service role) grava.
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Usuários autenticados podem inserir novos leads" ON public.leads;
REVOKE INSERT, UPDATE, DELETE ON public.leads FROM anon, authenticated;

-- ------------------------------------------------------------------------------
-- 2. LIMITE DE FREQUÊNCIA DE BUSCAS (vale para todos, inclusive planos ilimitados)
--    Cada busca chama o Google até 6 vezes; isto limita custo e abuso.
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.search_rate_events (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_search_rate_events_user
  ON public.search_rate_events (user_id, created_at DESC);

-- RLS ligado e sem políticas: só as funções abaixo acessam.
ALTER TABLE public.search_rate_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.consume_search()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_unlimited BOOLEAN;
  v_last_minute INTEGER;
  v_last_hour INTEGER;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Não autenticado.' USING HINT = 'not_authenticated';
  END IF;

  PERFORM public.reset_usage_if_new_month(v_uid);

  -- O FOR UPDATE serializa buscas simultâneas do mesmo usuário (contagem exata).
  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Perfil não encontrado.' USING HINT = 'profile_not_found';
  END IF;

  SELECT
    count(*) FILTER (WHERE created_at > NOW() - INTERVAL '1 minute'),
    count(*)
    INTO v_last_minute, v_last_hour
    FROM public.search_rate_events
   WHERE user_id = v_uid AND created_at > NOW() - INTERVAL '1 hour';

  IF v_last_minute >= 5 OR v_last_hour >= 60 THEN
    RAISE EXCEPTION 'Muitas buscas em pouco tempo. Aguarde alguns minutos e tente novamente.'
      USING HINT = 'rate_limit';
  END IF;

  v_unlimited := v_profile.role IN ('team', 'admin') OR v_profile.plan IN ('pro', 'agencia');

  IF NOT v_unlimited AND v_profile.searches_used_this_month >= v_profile.monthly_search_limit THEN
    RAISE EXCEPTION 'Você atingiu o limite de % buscas do seu plano este mês.', v_profile.monthly_search_limit
      USING HINT = 'search_limit';
  END IF;

  INSERT INTO public.search_rate_events (user_id) VALUES (v_uid);
  DELETE FROM public.search_rate_events
   WHERE user_id = v_uid AND created_at < NOW() - INTERVAL '1 day';

  UPDATE public.profiles
     SET searches_used_this_month = searches_used_this_month + 1
   WHERE id = v_uid;

  RETURN json_build_object(
    'unlimited', v_unlimited,
    'used', v_profile.searches_used_this_month + 1,
    'limit', v_profile.monthly_search_limit
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_search() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_search() TO authenticated;

-- ------------------------------------------------------------------------------
-- 3. DEVOLUÇÃO DA BUSCA QUANDO O GOOGLE FALHA
--    Chamada só pelo servidor (service role) — o usuário não consegue se "reembolsar".
--    O evento de frequência continua contando, para não permitir repetição em loop.
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.refund_search(p_user UUID)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.profiles
     SET searches_used_this_month = GREATEST(searches_used_this_month - 1, 0)
   WHERE id = p_user;
$$;

REVOKE ALL ON FUNCTION public.refund_search(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_search(UUID) TO service_role;

-- ------------------------------------------------------------------------------
-- 4. is_team_admin(): requisições anônimas nunca contam como admin
--    Antes, "sem usuário logado" bastava. Continua liberado no SQL Editor e para a
--    service role (sem JWT de usuário), mas um JWT com role 'anon' é recusado mesmo
--    que um GRANT seja dado por engano no futuro.
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_team_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (auth.uid() IS NULL AND coalesce(auth.jwt() ->> 'role', '') <> 'anon')
      OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin');
$$;

REVOKE ALL ON FUNCTION public.is_team_admin() FROM PUBLIC, anon, authenticated;
