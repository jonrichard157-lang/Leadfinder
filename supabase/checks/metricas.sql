-- ==============================================================================
-- ORBELEAD — MÉTRICAS DE LANÇAMENTO (somente leitura; requer a migration 009)
-- No SQL Editor, selecione UM bloco por vez e execute. A equipe interna fica de fora.
-- ==============================================================================

-- 1. FUNIL por semana de cadastro: cadastro -> primeira busca -> lead salvo -> voltou -> pago
WITH c AS (
  SELECT p.id, p.created_at,
         EXISTS (SELECT 1 FROM public.searches s WHERE s.user_id = p.id) AS buscou,
         EXISTS (SELECT 1 FROM public.saved_leads l WHERE l.user_id = p.id AND l.is_saved) AS salvou,
         EXISTS (SELECT 1 FROM public.searches s WHERE s.user_id = p.id
                   AND s.created_at >= p.created_at + INTERVAL '7 days'
                   AND s.created_at <  p.created_at + INTERVAL '14 days') AS voltou,
         EXISTS (SELECT 1 FROM public.billing_payments b WHERE b.user_id = p.id AND b.kind = 'subscription') AS pagou
    FROM public.profiles p WHERE p.role = 'user'
)
SELECT date_trunc('week', created_at)::date AS semana,
       count(*) AS cadastros,
       round(100.0 * count(*) FILTER (WHERE buscou) / count(*)) AS pct_buscou,
       round(100.0 * count(*) FILTER (WHERE buscou AND salvou) / NULLIF(count(*) FILTER (WHERE buscou), 0)) AS pct_salvou_de_quem_buscou,
       round(100.0 * count(*) FILTER (WHERE voltou) / count(*)) AS pct_voltou_semana_2,
       round(100.0 * count(*) FILTER (WHERE pagou) / count(*), 1) AS pct_pagou
  FROM c GROUP BY 1 ORDER BY 1 DESC;

-- 2. CUSTO do Google por conta neste mês (US$ 0,035 por requisição; câmbio R$ 5,20: ajuste)
--    Não desconta a faixa gratuita do Google nem inclui buscas que terminaram em erro.
SELECT p.full_name, p.plan, count(*) AS buscas, sum(s.google_requests) AS requisicoes,
       round(sum(s.google_requests) * 0.035 * 5.20, 2) AS custo_reais
  FROM public.searches s JOIN public.profiles p ON p.id = s.user_id
 WHERE s.created_at >= date_trunc('month', NOW()) AND p.role = 'user'
 GROUP BY p.id, p.full_name, p.plan ORDER BY requisicoes DESC NULLS LAST;

-- 3. NICHOS mais buscados e quantas buscas voltaram vazias ou fracas (menos de 5), 30 dias.
--    Um pedido ao agente conta em cada nicho do plano, com o total de resultados do pedido.
SELECT lower(trim(n.nicho)) AS nicho, count(*) AS buscas,
       count(*) FILTER (WHERE s.results_count = 0) AS vazias,
       count(*) FILTER (WHERE s.results_count BETWEEN 1 AND 4) AS fracas
  FROM public.searches s
  JOIN public.profiles p ON p.id = s.user_id
 CROSS JOIN LATERAL (
   SELECT s.filters->>'category' AS nicho WHERE s.filters ? 'category'
   UNION ALL
   SELECT q->>'nicho' FROM jsonb_array_elements(
     CASE WHEN jsonb_typeof(s.filters->'consultas') = 'array' THEN s.filters->'consultas' ELSE '[]'::jsonb END) q
 ) n
 WHERE s.created_at >= NOW() - INTERVAL '30 days' AND p.role = 'user'
 GROUP BY 1 ORDER BY buscas DESC LIMIT 50;
