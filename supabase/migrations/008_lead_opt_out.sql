-- ==============================================================================
-- 008 — OPT-OUT DO LEAD (LGPD Art. 18, § 2º — oposição ao legítimo interesse)
--
-- Contexto: .lgpd/lia/a003-catalogo-leads.md. O catálogo `leads` se apoia em legítimo
-- interesse, que só vale se o dono do negócio puder pedir para sair e não voltar na próxima
-- busca do Google.
--
-- 1. normalize_br_phone(): mesma regra de normalização do app (só os dígitos nacionais).
-- 2. lead_suppressions: lista de supressão. Guarda o place_id e o HMAC do telefone, nunca
--    o número em claro.
-- 3. dsar_requests: registro de cada pedido (prova de atendimento — Art. 37; prazo do Art. 19).
-- 4. suppress_lead(): apaga o lead do catálogo (em cascata, também dos CRMs dos assinantes)
--    e grava a supressão, tudo numa transação.
-- Tudo acessível só pelo service_role. O formulário público chama a API do servidor.
-- ==============================================================================

-- 1. Normalização de telefone BR -> dígitos nacionais (DDD + número), ou NULL se inválido.
CREATE OR REPLACE FUNCTION public.normalize_br_phone(p_phone TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  WITH d AS (SELECT regexp_replace(coalesce(p_phone, ''), '\D', '', 'g') AS v),
       s AS (SELECT CASE WHEN v LIKE '55%' AND length(v) IN (12, 13) THEN substr(v, 3) ELSE v END AS v FROM d),
       z AS (SELECT regexp_replace(v, '^0+', '') AS v FROM s)
  SELECT CASE WHEN length(v) IN (10, 11) THEN v ELSE NULL END FROM z;
$$;

CREATE INDEX IF NOT EXISTS idx_leads_phone_norm ON public.leads (public.normalize_br_phone(phone));

-- 2. Lista de supressão
CREATE TABLE IF NOT EXISTS public.lead_suppressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id TEXT,
  phone_hash TEXT,
  request_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (place_id IS NOT NULL OR phone_hash IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_lead_suppressions_place ON public.lead_suppressions (place_id) WHERE place_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_lead_suppressions_phone ON public.lead_suppressions (phone_hash) WHERE phone_hash IS NOT NULL;

-- 3. Registro de pedidos de titulares
CREATE TABLE IF NOT EXISTS public.dsar_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL CHECK (kind IN ('lead_opt_out')),
  channel TEXT NOT NULL DEFAULT 'web' CHECK (channel IN ('web', 'email')),
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'fulfilled', 'rejected')),
  subject_ref TEXT NOT NULL,            -- HMAC do telefone (nunca o número)
  requester_ip_hash TEXT,               -- só para limitar abuso; sem IP em claro
  affected_leads INTEGER NOT NULL DEFAULT 0,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '15 days',  -- Art. 19, II
  fulfilled_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_dsar_requests_ip_time ON public.dsar_requests (requester_ip_hash, received_at DESC);

ALTER TABLE public.lead_suppressions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsar_requests ENABLE ROW LEVEL SECURITY;
-- Sem policies: authenticated/anon não leem nem escrevem. Só o service_role (ignora a RLS).
REVOKE ALL ON public.lead_suppressions FROM anon, authenticated;
REVOKE ALL ON public.dsar_requests FROM anon, authenticated;

-- 4. Execução do opt-out
CREATE OR REPLACE FUNCTION public.suppress_lead(p_phone_digits TEXT, p_phone_hash TEXT, p_ip_hash TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request UUID;
  v_count INTEGER := 0;
BEGIN
  IF p_phone_digits IS NULL OR length(p_phone_digits) NOT IN (10, 11) OR p_phone_hash IS NULL THEN
    RAISE EXCEPTION 'Telefone inválido.' USING HINT = 'invalid_phone';
  END IF;

  INSERT INTO public.dsar_requests (kind, channel, subject_ref, requester_ip_hash)
  VALUES ('lead_opt_out', 'web', p_phone_hash, p_ip_hash)
  RETURNING id INTO v_request;

  -- Supressão pelo telefone: barra o número mesmo que o negócio mude de place_id.
  INSERT INTO public.lead_suppressions (phone_hash, request_id)
  VALUES (p_phone_hash, v_request)
  ON CONFLICT (phone_hash) WHERE phone_hash IS NOT NULL DO NOTHING;

  -- Supressão pelo place_id de cada lead já catalogado com esse número.
  INSERT INTO public.lead_suppressions (place_id, request_id)
  SELECT l.place_id, v_request FROM public.leads l
   WHERE public.normalize_br_phone(l.phone) = p_phone_digits AND l.place_id IS NOT NULL
  ON CONFLICT (place_id) WHERE place_id IS NOT NULL DO NOTHING;

  -- Eliminação (CASCADE remove também de saved_leads).
  DELETE FROM public.leads WHERE public.normalize_br_phone(phone) = p_phone_digits;
  GET DIAGNOSTICS v_count = ROW_COUNT;

  UPDATE public.dsar_requests
     SET status = 'fulfilled', fulfilled_at = NOW(), affected_leads = v_count
   WHERE id = v_request;

  RETURN json_build_object('ok', true, 'request_id', v_request, 'removed', v_count);
END;
$$;

REVOKE ALL ON FUNCTION public.suppress_lead(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.suppress_lead(TEXT, TEXT, TEXT) TO service_role;
