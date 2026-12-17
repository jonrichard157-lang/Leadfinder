# Mapa de Dados — OrbeLead

**Versão**: v1
**Data**: 2026-12-15
**Método**: engenharia reversa do código (migrations `supabase/migrations/001–007`, rotas `src/app/api/*`, serviços `src/lib/*`, telas `src/app/*`)
**Owner global**: Encarregado / DPO — *[a designar]*

> Itens marcados **[confirmar]
** não podem ser deduzidos do código (ex.: região do projeto Supabase em produção) e precisam de confirmação do responsável.

## Visão geral — quem são os titulares

| Titular | Onde aparece | Relação com o OrbeLead |
|---|---|---|
| **Assinante** (usuário do SaaS) | `auth.users`, `profiles`, `subscriptions`, `billing_payments`, `searches`, `saved_leads` | Cliente — dado coletado dele próprio |
| **Lead** (negócio local encontrado na busca) | `leads` (catálogo compartilhado) | **Não é cliente e não sabe que está na base.** Dado vem do Google Places. Muitos são MEI / autônomos / profissionais liberais → nome do negócio e celular frequentemente **são** dado de pessoa física |
| **Membro de equipe** (staff interno) | `profiles.role`, `team_access_codes`, `team_code_redemptions` | Funcionário / colaborador |

Ponto central: o **lead** é o titular de maior risco. O telefone celular de um MEI (ex.: "Salão da Maria", `(11) 9xxxx-xxxx`) identifica uma pessoa natural, então está sob a LGPD (Art. 5º, I), mesmo sendo um "dado de empresa".

---

## Atividades de Tratamento

### A001 — Cadastro e autenticação do assinante

| Campo | Valor |
|---|---|
| Slug | a001-cadastro-autenticacao |
| Finalidade | Criar e manter a conta, autenticar, recuperar senha |
| Base legal | Art. 7º, V — execução de contrato ([detalhes](./legal-basis.md#a001)) |
| Categorias de titulares | Assinantes adultos (sem verificação de idade — ver gaps) |
| Sensíveis? | Não |
| Dados | e-mail, senha (hash, gerida pelo Supabase Auth), nome completo, empresa, avatar_url, tokens de sessão (cookie), IP e user-agent nos logs do Supabase Auth |
| Fonte | Coletado do titular (`/cadastro`, `/configuracoes`) |
| Sistemas | `auth.users`, `public.profiles` (Supabase Postgres), cookies de sessão `@supabase/ssr` |
| Operadores | Supabase (banco + auth + envio de e-mail), Vercel (hospedagem) |
| Transferência intl. | Provável — Supabase região **[confirmar]**, Vercel (EUA) |
| Retenção | **Indefinida** — sem regra no código. Proposta: enquanto a conta estiver ativa + 5 anos (prescrição CDC, Art. 27) |
| Segurança | TLS, RLS por `auth.uid()`, senha com hash (Supabase), `ON DELETE CASCADE` de `auth.users` |
| Alto risco? | Não |
| RIPD | N/A |
| Owner | *[definir]* |

### A002 — Controle de plano, cotas e uso

| Campo | Valor |
|---|---|
| Slug | a002-plano-cotas |
| Finalidade | Aplicar os limites do plano contratado (buscas/dia, leads/mês, uso do agente) |
| Base legal | Art. 7º, V — execução de contrato |
| Categorias de titulares | Assinantes |
| Sensíveis? | Não |
| Dados | `plan`, `role`, `monthly_*_limit`, `*_used_this_month`, `searches_today`, `agent_runs/plans_used_this_month`, datas de uso |
| Fonte | Observado (gerado pelo uso) |
| Sistemas | `public.profiles` |
| Operadores | Supabase, Vercel |
| Transferência intl. | Igual à A001 |
| Retenção | Junto com a conta (A001) |
| Segurança | RLS; contadores alterados só por funções `SECURITY DEFINER` / service_role |
| Alto risco? | Não |
| RIPD | N/A |
| Owner | *[definir]* |

### A003 — Catálogo de leads (coleta de negócios locais via Google Places) ⚠️

| Campo | Valor |
|---|---|
| Slug | a003-catalogo-leads |
| Finalidade | Formar e reaproveitar um catálogo de negócios locais para prospecção comercial B2B pelos assinantes (e evitar chamadas repetidas e pagas à API) |
| Base legal | **Art. 7º, IX — legítimo interesse**, com dados tornados públicos pelo próprio titular (Art. 7º, §§ 3º, 4º e 7º). **Exige LIA (teste de legítimo interesse) documentado — Art. 10.** ([detalhes](./legal-basis.md#a003)) |
| Categorias de titulares | Responsáveis por negócios locais: MEIs, autônomos, profissionais liberais (pessoas naturais) e empresas (PJ — fora da LGPD) |
| Sensíveis? | Não diretamente. **Atenção:** a categoria do negócio pode **revelar** dado sensível (ex.: clínica de psicologia, terreiro/igreja, sindicato) — avaliar no RIPD |
| Dados | nome do negócio (às vezes o nome da pessoa), telefone (nacional e internacional — muitas vezes celular pessoal), endereço completo + coordenadas, cidade/UF, website, nota e nº de avaliações, categoria, `opportunity_score` (pontuação inferida), `raw_data` (payload completo do Google) |
| Fonte | **Terceiro** — Google Places API (`places:searchText`), não o titular |
| Sistemas | `public.leads` (catálogo **compartilhado entre todos os assinantes**, legível por qualquer usuário autenticado), cache de busca (`src/lib/searchCache.ts`) |
| Operadores | Google (fornecedor da fonte), Supabase, Vercel |
| Transferência intl. | Sim — Google (EUA), Vercel (EUA), Supabase **[confirmar]** |
| Retenção | **Indefinida** — o catálogo nunca é limpo. Também conflita com os termos da Google Maps Platform, que em geral só permitem guardar o `place_id` indefinidamente e o restante por tempo limitado **[confirmar nos termos vigentes]** |
| Segurança | Escrita só via service_role (migration 004 revoga INSERT/UPDATE/DELETE de `authenticated`); leitura aberta a qualquer autenticado |
| Alto risco? | **Sim (provável)** — larga escala + dado não coletado do titular + uso para contato comercial não solicitado + pontuação automatizada (`opportunity_score`) → Res. CD/ANPD 2/2022, Art. 4º |
| RIPD | **Pendente** — `RIPD/ripd-a003-catalogo-leads.md` |
| Owner | *[definir]* |

### A004 — Gestão de leads pelo assinante (mini-CRM)

| Campo | Valor |
|---|---|
| Slug | a004-crm-assinante |
| Finalidade | Permitir ao assinante salvar leads, marcar status de prospecção e registrar anotações |
| Base legal | Assinante → Art. 7º, V. Em relação ao lead, **o assinante é o controlador** do uso que faz; o OrbeLead atua como **operador** (Art. 39) → precisa constar nos Termos de Uso |
| Categorias de titulares | Assinantes; leads (indiretamente) |
| Sensíveis? | Não previsto, **mas as notas são texto livre** e podem conter qualquer coisa |
| Dados | `saved_leads.status`, `notes` (JSONB, texto livre), `is_saved`, datas |
| Fonte | Coletado do assinante |
| Sistemas | `public.saved_leads` |
| Operadores | Supabase, Vercel |
| Transferência intl. | Igual à A001 |
| Retenção | Apaga junto com a conta (CASCADE) ou com o lead. Sem prazo próprio |
| Segurança | RLS por `user_id` |
| Alto risco? | Não |
| RIPD | N/A (coberto pela A003) |
| Owner | *[definir]* |

### A005 — Exportação CSV e contato via WhatsApp/telefone

| Campo | Valor |
|---|---|
| Slug | a005-export-contato |
| Finalidade | Permitir que o assinante leve os leads para a própria planilha e inicie o contato (links `tel:` e `wa.me` com mensagem pronta) |
| Base legal | Assinante → Art. 7º, V. Contato com o lead → responsabilidade do assinante (controlador), apoiado no legítimo interesse da A003 |
| Categorias de titulares | Leads |
| Sensíveis? | Não |
| Dados | Mesmos da A003 + status de prospecção |
| Fonte | Catálogo (A003) |
| Sistemas | Arquivo CSV no dispositivo do assinante (`src/lib/export.ts`); link `wa.me` aberto no navegador |
| Operadores | Nenhum do OrbeLead. Meta/WhatsApp recebe o número quando o assinante clica (iniciativa do assinante) |
| Transferência intl. | Indireta (WhatsApp) — por ação do assinante |
| Retenção | Fora do controle do OrbeLead depois da exportação |
| Segurança | Nenhuma depois do download |
| Alto risco? | Faz parte do risco da A003 (dado sai do sistema e não dá para atender à eliminação depois) |
| RIPD | Incluir no RIPD da A003 |
| Owner | *[definir]* |

### A006 — Histórico de buscas

| Campo | Valor |
|---|---|
| Slug | a006-historico-buscas |
| Finalidade | Mostrar o histórico ao assinante e contabilizar o uso |
| Base legal | Art. 7º, V |
| Categorias de titulares | Assinantes |
| Sensíveis? | Não |
| Dados | `searches.filters` (nicho, cidade, filtros), `results_count`, `google_requests` (custo da busca), `mode`, `intent` (JSON gerado pelo agente), datas |
| Fonte | Coletado / observado |
| Sistemas | `public.searches` |
| Operadores | Supabase, Vercel |
| Transferência intl. | Igual à A001 |
| Retenção | **Indefinida**. Proposta: 12 meses |
| Segurança | RLS por `user_id` |
| Alto risco? | Não |
| RIPD | N/A |
| Owner | *[definir]* |

### A007 — Agente de busca com IA (API da OpenAI)

| Campo | Valor |
|---|---|
| Slug | a007-agente-ia |
| Finalidade | Transformar o pedido em texto livre do assinante em um plano de buscas |
| Base legal | Art. 7º, V |
| Categorias de titulares | Assinantes (e qualquer pessoa que o assinante cite no pedido) |
| Sensíveis? | Não previsto. O texto livre pode conter qualquer coisa |
| Dados | Texto do pedido, local padrão, limite de consultas (`src/lib/agent/plan.ts`). **Não envia** e-mail nem ID do usuário |
| Fonte | Coletado do assinante |
| Sistemas | Em trânsito para a OpenAI; o `intent` resultante fica em `searches` |
| Operadores | OpenAI (API) |
| Transferência intl. | **Sim — OpenAI (EUA)** |
| Retenção | No OrbeLead: igual à A006. Na OpenAI: enviado com `store: false` (não fica no painel); retenção de abuso conforme a política da API **[confirmar prazo; avaliar Zero Data Retention]** |
| Segurança | TLS; chave só no servidor |
| Alto risco? | Não |
| RIPD | N/A |
| Owner | *[definir]* |

### A008 — Assinaturas e pagamentos (Mercado Pago)

| Campo | Valor |
|---|---|
| Slug | a008-pagamentos |
| Finalidade | Cobrar assinaturas e pacotes de créditos e liberar o plano |
| Base legal | Art. 7º, V (execução de contrato) + Art. 7º, II (obrigação legal/fiscal na guarda dos registros) |
| Categorias de titulares | Assinantes pagantes |
| Sensíveis? | Não. Cartão e CPF ficam **no Mercado Pago**, não no OrbeLead |
| Dados | E-mail do pagador (enviado ao MP), `plan_id`, `provider_subscription_id`, `provider_payment_id`, valores, status, referência, datas |
| Fonte | Coletado do titular + retorno do Mercado Pago (webhook) |
| Sistemas | `public.subscriptions`, `public.billing_payments` |
| Operadores | Mercado Pago (em boa parte é **controlador independente** do dado de pagamento), Supabase, Vercel |
| Transferência intl. | MP opera no Brasil. Supabase/Vercel: igual à A001 |
| Retenção | **5 anos** após o pagamento (CTN, Art. 173–174). Hoje é apagado em CASCADE junto com a conta → **conflita com a obrigação fiscal** |
| Segurança | Validação da assinatura do webhook (`MP_WEBHOOK_SECRET`, **aceita sem validar se ausente** — ver gaps), RLS |
| Alto risco? | Não |
| RIPD | N/A |
| Owner | *[definir]* |

### A009 — Acesso de equipe (códigos de convite)

| Campo | Valor |
|---|---|
| Slug | a009-acesso-equipe |
| Finalidade | Conceder acesso interno (staff) e prevenir força bruta nos códigos |
| Base legal | Art. 7º, V (vínculo com o colaborador) + Art. 7º, IX (segurança) |
| Categorias de titulares | Colaboradores / equipe |
| Sensíveis? | Não |
| Dados | `team_access_codes` (hash do código, criador), `team_code_redemptions` (quem resgatou, quando), `team_code_attempts` (tentativas, data), e-mail e nome exibidos em `/app/equipe` |
| Fonte | Observado |
| Sistemas | Tabelas acima |
| Operadores | Supabase, Vercel |
| Transferência intl. | Igual à A001 |
| Retenção | **Indefinida**. Proposta: tentativas 90 dias; resgates enquanto durar o vínculo |
| Segurança | Código guardado só como hash, limite de tentativas, funções restritas a admin |
| Alto risco? | Não |
| RIPD | N/A |
| Owner | *[definir]* |

### A010 — Logs de aplicação e infraestrutura

| Campo | Valor |
|---|---|
| Slug | a010-logs |
| Finalidade | Diagnóstico de erros e segurança |
| Base legal | Art. 7º, IX (legítimo interesse — segurança); Marco Civil, Art. 15 (guardar registros de acesso a aplicações por 6 meses) |
| Categorias de titulares | Assinantes, visitantes |
| Sensíveis? | Não |
| Dados | IP, user-agent, URL, objetos de erro do Supabase/MP em `console.error` (podem conter IDs e e-mail) |
| Fonte | Observado |
| Sistemas | Vercel Logs, Supabase logs |
| Operadores | Vercel, Supabase |
| Transferência intl. | Sim (Vercel EUA) |
| Retenção | Padrão do provedor **[confirmar]**. O Marco Civil exige **no mínimo 6 meses** de registros de acesso — verificar se o plano da Vercel guarda isso |
| Segurança | Acesso ao painel da Vercel |
| Alto risco? | Não |
| RIPD | N/A |
| Owner | *[definir]* |

### A011 — Site público (landing page)

| Campo | Valor |
|---|---|
| Slug | a011-landing |
| Finalidade | Apresentar o produto |
| Base legal | Art. 7º, IX |
| Categorias de titulares | Visitantes |
| Dados | IP enviado ao **Google Fonts** (carregado de `fonts.googleapis.com` em `src/app/layout.tsx`) |
| Operadores | Google (EUA), Vercel |
| Transferência intl. | Sim |
| Retenção | Do provedor |
| Alto risco? | Não. Pode ser eliminado hospedando as fontes localmente (`next/font`) |
| Owner | *[definir]* |

---

## Operadores e terceiros identificados

| Terceiro | Atividades | Papel | País | Contrato/DPA |
|---|---|---|---|---|
| Supabase | A001–A004, A006, A008–A010 | Operador | **[confirmar região]** | [verificar DPA] |
| Vercel | todas | Operador | EUA | [verificar DPA] |
| Google (Places API) | A003 | Fonte de dados / terceiro | EUA | Termos da Maps Platform |
| Google Fonts | A011 | Operador | EUA | — |
| OpenAI (API) | A007 | Operador | EUA | [verificar DPA da OpenAI] |
| Mercado Pago | A008 | Controlador independente / operador | Brasil | Termos MP |
| Meta / WhatsApp | A005 | Terceiro (iniciativa do assinante) | EUA | — |

## Gaps encontrados durante o mapeamento

| # | Gap | Atividade | Prioridade |
|---|---|---|---|
| G1 | Nenhuma regra de retenção no sistema. O catálogo de leads e o histórico crescem para sempre | A003, A006, A009 | Alta |
| G2 | ✅ **Opt-out e supressão implementados** (migration 008, `/remover-meu-negocio`). Restante: lead não sabe que está na base e não tem canal para se opor ou pedir exclusão (Art. 18 + Art. 9º). Falta página pública de opt-out e uma lista de supressão (`suppressed_place_ids`) para impedir que o lead volte na próxima busca | A003 | **Crítica** |
| G3 | Não há LIA (teste de legítimo interesse) documentado para o catálogo | A003 | Alta |
| G4 | `raw_data` guarda o payload inteiro do Google (minimização, Art. 6º, III) | A003 | Média |
| G5 | Termos de Uso precisam dizer que o assinante é controlador do contato que faz, com regras de uso aceitável (sem spam, respeitar opt-out) | A004, A005 | Alta |
| G6 | Registros de pagamento somem em CASCADE ao excluir a conta, mas é preciso guardar 5 anos por obrigação fiscal | A008 | Média |
| G7 | O webhook aceita notificação sem validar quando `MP_WEBHOOK_SECRET` está ausente | A008 | Média (segurança, Art. 46) |
| G8 | Região do Supabase e DPAs de Vercel, Supabase e OpenAI não confirmados (transferência internacional, Res. 19/2024) | várias | Média |
| G9 | Categorias de negócio que revelam dado sensível (saúde, religião) não têm tratamento específico | A003 | Média |
| G10 | Google Fonts carregado de fora → IP de visitante vai ao Google sem necessidade | A011 | Baixa |
| G11 | Não existe política de privacidade publicada nem encarregado designado | global | Alta |

## Checklist de qualidade

- [x] Toda tabela com FK para usuário está coberta (`profiles`, `saved_leads`, `searches`, `subscriptions`, `billing_payments`, `team_*`)
- [x] Toda integração de terceiro está listada (Supabase, Vercel, Google Places, Google Fonts, OpenAI, Mercado Pago, WhatsApp)
- [x] Toda atividade tem base legal proposta (pendente validar em `legal-basis.md` + LIA da A003)
- [x] Atividades de alto risco estão flagadas (A003)
- [x] Menores: não é público-alvo (produto B2B). Não há verificação de idade, mas o ECA Digital não se aplica a princípio
- [ ] Retenção definida (sem "indefinido") — **falta: A001, A003, A006, A009, A010** (ver G1)
