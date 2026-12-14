# OrbeLead — Auditoria Técnica do Projeto

**Data:** 04/11/2026 · **Branch:** `feature/ampliacao` (a partir de `main` @ `3cf9a24`)
**Escopo:** análise estática do repositório. Nenhum arquivo de código foi alterado, nenhuma migração foi executada e nenhum valor de `.env` foi lido.

> **Legenda de status**
> ✅ Funcionando · 🟡 Parcial / só interface · ❌ Não existe

> **Limitação:** o banco real do Supabase não foi consultado. O estado do banco descrito aqui vem de `supabase/schema.sql` e `supabase/migrations/`. Como os scripts são executados manualmente no SQL Editor, é preciso confirmar no painel do Supabase que as migrações 002 e 003 foram aplicadas em produção.

---

## A. Estado atual do projeto

O OrbeLead (antigo LeadFinder) é um **MVP funcional** de prospecção local. O usuário cria uma conta, busca empresas no Google Places por cidade e categoria, vê um Opportunity Score de 0 a 100, salva leads numa lista com status e anotações e exporta essa lista em CSV.

Hoje é um produto para **um usuário só**, centrado em achar "empresa sem site". **Cobrança, multi-tenant (workspaces/organizações), automação e integrações não existem.** Os planos estão escritos no código e só podem ser trocados manualmente no banco.

| Indicador | Valor |
|---|---|
| Arquivos de código (src) | ~60 · ~3,7 mil linhas em páginas e componentes |
| Rotas de API | 1 (`POST /api/leads/search`) |
| Tabelas | 7 (4 de domínio + 3 de equipe) |
| Testes automatizados | 0 |
| CI/CD | Deploy pela Vercel (sem pipeline de lint/teste) |
| Histórico Git | 10 commits |

---

## 1. Estrutura de diretórios

```
Leadfinder/
├── docs/                      ← (este relatório)
├── public/brand/              ícones e logo (+ SVGs padrão do Next sem uso)
├── scripts/brand-assets.mjs   gera os ícones da marca
├── supabase/
│   ├── schema.sql             tabelas base + RLS + trigger de cadastro
│   ├── migrations/002_…sql    papéis, cotas, códigos de equipe
│   ├── migrations/003_…sql    backfill de perfis
│   └── seed.sql               (vazio)
└── src/
    ├── app/                   App Router (Next 16)
    │   ├── page.tsx           landing
    │   ├── login | cadastro | recuperar-senha
    │   ├── app/               painel autenticado (dashboard, buscar, resultados,
    │   │                      meus-leads, leads/[id], assinatura, configuracoes, equipe)
    │   └── api/leads/search/route.ts
    ├── components/{brand,landing,layout,leads,ui}
    ├── hooks/useUser.ts
    ├── lib/                   scoring, export, contact, searchCache, services/*, supabase/*
    ├── mocks/                 leads.ts (CATEGORIES + MOCK_LEADS), plans.ts (PLANS)
    ├── types/index.ts
    └── proxy.ts               (substitui o middleware no Next 16)
```

**Observações:** a organização é clara e segue o App Router. Mesmo assim, dados de produção (`PLANS`, `CATEGORIES`) ficam numa pasta chamada `mocks/`, e `MOCK_LEADS` não é usado em lugar nenhum.

## 2. Tecnologias e dependências

| Camada | Tecnologia |
|---|---|
| Framework | **Next.js 16.3.1** (App Router, `proxy.ts`, build com `--webpack`), React 19.2 |
| Linguagem | TypeScript 5 (strict) |
| Estilo | Tailwind CSS 4 (tokens em `globals.css`), ícones `lucide-react` |
| Backend/BaaS | Supabase (Auth + Postgres + RLS + RPC), `@supabase/ssr` 0.12 |
| Dados externos | Google Places API (New) — Text Search |
| Hospedagem | Vercel |

**Pontos importantes:**
- São poucas dependências (6 de runtime). Não há validação de dados (zod), gerenciamento de estado/cache de requisições (React Query/SWR), testes nem observabilidade (Sentry etc.).
- O `npm audit --omit=dev` aponta **3 vulnerabilidades (1 crítica, 2 altas) no `sharp`**, que entra como dependência transitiva do Next (otimização de imagens). Elas vêm das bibliotecas libheif e librsvg.
- O `AGENTS.md` avisa que o Next 16 tem APIs diferentes das versões anteriores. Antes de qualquer mudança, é preciso consultar `node_modules/next/dist/docs/`.
- `node_modules` não está instalado neste clone. Por isso o `tsc` não pôde validar os tipos agora.

## 3. Páginas e componentes

| Rota | Função | Status |
|---|---|---|
| `/` | Landing (Hero, Features, HowItWorks, Pricing, FAQ, Footer) | ✅ |
| `/login`, `/cadastro` | Auth por e-mail/senha | ✅ |
| `/recuperar-senha` | Envia link de reset | 🟡 o link redireciona para `/app/configuracoes`, mas não existe tela dedicada para trocar a senha (veja §6) |
| `/app` | Dashboard: 4 KPIs + 3 leads recentes | ✅ |
| `/app/buscar` | Formulário de filtros | ✅ |
| `/app/resultados` | Lista, ordenação por score, salvar, CSV | ✅ |
| `/app/meus-leads` | Lista salva, abas por status, CSV | ✅ |
| `/app/leads/[id]` | Detalhe, status, anotações, WhatsApp | ✅ |
| `/app/assinatura` | Plano atual + cards de planos | 🟡 só visual: botões "Assinar" e "Gerenciar cobrança" não fazem nada; o histórico de faturas é estático |
| `/app/configuracoes` | Perfil, senha, notificações, código de equipe | 🟡 a aba **Notificações** são checkboxes que não salvam nada |
| `/app/equipe` | Admin: gerar e revogar códigos, remover membros | ✅ |

Todas as páginas do painel são **Client Components** (`'use client'`) que acessam o Supabase direto do navegador. Server Components ou Server Actions não são usados para buscar dados.

**Componentes reutilizáveis:** `Button`, `Card`, `Badge`, `Input/Label`, `LeadCard`, `OpportunityScore`, `StatCard`, `StatusBadge`, `AppLayout`/`Sidebar`/`Topbar`, `Logo`. Formam uma base de design system pequena e coerente.

## 4. Rotas e APIs

| Endpoint | Método | Auth | Descrição |
|---|---|---|---|
| `/api/leads/search` | POST | Sessão Supabase (cookie) | Consome a cota → chama o Google Places → grava o cache em `leads` → registra em `searches` → marca os já salvos |

Todo o resto (salvar lead, status, notas, perfil, equipe) é feito **do cliente**, direto contra o PostgREST/RPC do Supabase, e depende só do RLS. **Não há** API pública, webhooks, API de exportação nem rate limit por IP.

## 5. Banco de dados (Supabase)

| Tabela | Finalidade | RLS |
|---|---|---|
| `profiles` | 1:1 com `auth.users`; plano, papel, limites e contadores do mês | SELECT/UPDATE do próprio perfil; UPDATE só nas colunas `full_name, company, avatar_url, updated_at` (002) |
| `leads` | Catálogo **global e compartilhado** de empresas (chave `place_id`) | SELECT e INSERT para qualquer autenticado; sem UPDATE/DELETE |
| `saved_leads` | Lista do usuário: status + `notes` (JSONB) | ALL onde `user_id = auth.uid()` |
| `searches` | Histórico de buscas (filtros JSONB, contagem) | ALL do próprio usuário |
| `team_access_codes` | Códigos de equipe (só o hash SHA-256) | RLS sem políticas → só via função |
| `team_code_redemptions` | Quem usou cada código | idem |
| `team_code_attempts` | Tentativas inválidas (anti força bruta) | idem |

**Funções e triggers:** `handle_new_user` (cria o perfil), `consume_search`, `enforce_lead_quota` (trigger em `saved_leads`), `reset_usage_if_new_month`, `create_team_code`, `redeem_team_code`, `team_overview`, `revoke_team_code`, `remove_team_member`, `is_team_admin`.

**Observações:**
- As migrações são aplicadas à mão (`schema.sql` + `migrations/00x`). A ferramenta oficial de migrações do Supabase (CLI) não é usada, então não há controle de versão nem dos tipos gerados do banco.
- A coluna `leads.raw_data` existe mas nunca é preenchida.
- `seed.sql` está vazio.
- **Não existem tabelas** de organização/workspace, assinatura, pagamento, faturas, eventos de uso, campanhas, tags, atividades/timeline, integrações ou notificações.

## 6. Autenticação e permissões

- ✅ E-mail e senha via Supabase Auth. Sessão em cookie, renovada no `proxy.ts`, que protege `/app/*` e tira o usuário logado das páginas de login.
- ✅ Papéis `user` / `team` / `admin` em `profiles.role`. O usuário não consegue alterar o próprio papel (GRANT por coluna). Um admin promove alguém por código de uso único.
- ✅ As regras de cota e de admin ficam no banco (`SECURITY DEFINER`), não no navegador.
- 🟡 **Recuperação de senha incompleta:** o link do e-mail leva para `/app/configuracoes`. Como não há rota de callback (`/auth/callback` com `exchangeCodeForSession`) nem tratamento do evento `PASSWORD_RECOVERY`, a sessão de recuperação pode não ser criada. Nesse caso, o `proxy` manda o usuário para `/login`. É preciso testar esse fluxo de ponta a ponta.
- 🟡 A confirmação de cadastro por e-mail depende da configuração do painel do Supabase. Não há rota de callback no código.
- ❌ Não existe login social (Google), 2FA, convite por e-mail, papéis dentro de uma organização nem auditoria de ações.
- O papel `admin` é **global da plataforma**, não de um cliente. O "multiusuário" do plano Agência não existe.

## 7. Integração com Google Places

`src/lib/services/search.ts`, ✅ funcionando:
- Usa a Places API (New) `places:searchText`, com `languageCode pt-BR` e `regionCode BR`, e uma field mask enxuta.
- Estratégia: até 3 páginas da busca na cidade. Se faltar resultado, mais 4 buscas, uma por quadrante, ao redor do centro (mediana das coordenadas). O limite é **6 requisições por busca** e **20 leads** no resultado.
- Redes sociais, WhatsApp, Linktree, iFood e apps de agendamento contam como "sem site próprio" (`NON_WEBSITE_HOSTS`).
- Sem a chave da API, o modo dev gera leads simulados; em produção, a busca dá erro.

**Limitações:**
- Não há geocodificação real. A cidade vira texto livre ("Curitiba, PR"), e `city`/`state` são tirados da string digitada, não do endereço retornado pelo Google.
- O raio só vale na segunda etapa (quadrantes). A primeira etapa ignora o raio.
- Antes de chamar o Google, o sistema **não consulta o próprio cache** (`leads`). Toda busca é cobrada, mesmo que se repita.
- Não há Place Details (horário, fotos, Google Maps URL), nem retry/backoff, nem medição do custo por usuário.
- Os termos de uso do Google Places restringem guardar dados por tempo indeterminado (só o `place_id` pode ser guardado sem limite). O cache permanente em `leads` precisa de **revisão jurídica e de conformidade**.

## 8. Sistema de buscas e filtros

✅ Filtros: localização (texto), categoria (lista fixa em `mocks/leads.ts` ou "Todas"), raio, só sem site, nota mínima e mínimo de avaliações. A busca sempre exige que a empresa tenha telefone ou link.
✅ Os filtros ficam na URL (`/app/resultados?...`), e o resultado fica guardado no `sessionStorage` (5 últimas buscas), então voltar da página de detalhes não gasta cota.
🟡 A ordenação existe só por score (liga/desliga). Não há paginação, "carregar mais", mapa nem busca por palavra-chave livre.
❌ Não existem buscas salvas/recorrentes, alertas de novos leads, busca em lote de várias cidades nem filtros por horário, bairro ou porte.
🟡 O histórico (`searches`) é gravado, mas **não aparece em nenhuma tela**.

## 9. Cadastro e armazenamento de leads

✅ Salvar/remover lead (`toggleSaveLead`): garante que a empresa existe em `leads` e cria/apaga a linha em `saved_leads`.
✅ Status do funil: `novo → contatado → em_negociacao → convertido / descartado`.
✅ Anotações em `saved_leads.notes` (array JSONB).
✅ CSV com BOM UTF-8 (compatível com Excel).
✅ Link de WhatsApp só para celular BR.

**Problemas:**
- Os leads vindos do Google são inseridos com `ignoreDuplicates`, e o RLS não permite UPDATE. **Os dados nunca são atualizados**: score, nota, telefone e site ficam como na primeira busca, para sempre.
- O score salvo no banco é congelado. Se a fórmula mudar, os leads antigos ficam inconsistentes.
- `addLeadNote` lê o array inteiro e grava de volta. Se duas abas salvarem notas ao mesmo tempo, uma sobrescreve a outra (*race condition*). Em caso de erro, a nota aparece na tela mas não foi salva.
- Não existe cadastro manual de lead (o tipo `source: 'manual'` existe, mas não há formulário), nem importação de CSV, tags, responsável, valor do negócio, próxima ação/lembrete, nem histórico de interações.
- Os erros aparecem com `window.alert`.

## 10. Opportunity Score

✅ `src/lib/scoring.ts` é uma regra determinística: base 50, **sem site +35 / com site −30**, nota de −8 a +10, volume de avaliações de −8 a +12, telefone +5, com o resultado limitado a 0–100. "Alta oportunidade" é score ≥ 75.

**Limitações:**
- É calculado no servidor durante a busca e gravado no banco. Não tem versão nem explicação ("por que 82?").
- O parâmetro `category` é recebido mas **não é usado** (o comentário promete um peso por categoria).
- A pontuação mede só "falta de site". Para um produto de inteligência comercial, faltam sinais de presença digital (Instagram ativo, Google Business completo, fotos, horário), concorrência na região e encaixe com o perfil de cliente ideal (ICP) do usuário.
- O landing promete "Opportunity Score completo" no plano Pro. Hoje não há diferença de score entre planos.

## 11. Planos, assinaturas e controle de uso

| Item | Status |
|---|---|
| Definição dos planos (Grátis R$0, Pro R$97, Agência R$247) | 🟡 escrita no código (`mocks/plans.ts`) |
| Cota de buscas (Grátis: 10/mês; Pro/Agência: ilimitado) | ✅ aplicada no banco (`consume_search`) |
| Cota de leads salvos (Grátis: 10; Agência: ilimitado) | ✅ aplicada no banco (trigger) |
| Cota do Pro = 500 leads | ❌ **não implementada**: quem vira Pro mantém `monthly_lead_limit = 10`, porque nada atualiza os limites quando o plano muda |
| Reset mensal | ✅ preguiçoso (*lazy*): zera o contador na primeira ação do mês |
| Equipe/admin sem limites | ✅ |
| Checkout, cobrança, webhooks, faturas, upgrade/downgrade, trial, cancelamento | ❌ não existe nenhum gateway (Stripe, Asaas, Mercado Pago…) |
| Recursos por plano ("múltiplos usuários", "integrações", "organização por cliente") | ❌ só no texto da página de preços |

**Detalhes da cota:**
- A busca é cobrada **antes** de chamar o Google. Se o Google falhar, o usuário perde a busca.
- Cada salvamento conta como uso. Remover e salvar de novo gasta outra unidade (é intencional como anti-abuso, mas não está documentado para o usuário).
- `consume_search` lança o erro de limite e, ao mesmo tempo, o contador no topo da página só atualiza com `refreshProfile`. Isso é aceitável.

## 12. Segurança e vulnerabilidades

| # | Severidade | Achado |
|---|---|---|
| S1 | **Alta** | **Catálogo `leads` aberto para escrita:** qualquer usuário autenticado pode fazer INSERT de qualquer linha (`WITH CHECK (true)`) direto pelo PostgREST, com `place_id` arbitrário. Isso permite envenenar o catálogo compartilhado (nome, telefone, site falsos), e esses dados aparecem para outros usuários que salvarem o mesmo `place_id`. A escrita deveria acontecer só no servidor (service role ou RPC). |
| S2 | **Alta** | **Dependência `sharp` com CVE crítico e altos** (via Next). Atualizar o Next/sharp. |
| S3 | Média | **Possível open redirect no login:** `?redirect=` é passado direto para `router.push`. URLs absolutas ou `//dominio` precisam de validação (aceitar só caminhos que começam com `/` e não com `//`). |
| S4 | Média | **Sem rate limit na API de busca:** a cota mensal protege o plano Grátis, mas contas Pro/equipe/admin podem disparar chamadas ilimitadas ao Google (até 6 por busca). É um risco de custo, inclusive com conta comprometida. |
| S5 | Média | **Entrada da API não validada:** `location` e `category` aceitam qualquer texto/tamanho, e `radiusKm` não tem limite máximo. Falta schema (zod), limites e sanitização. |
| S6 | Baixa | `is_team_admin()` devolve `true` quando `auth.uid() IS NULL`. É seguro hoje porque `anon` não tem EXECUTE, mas é frágil: se um GRANT for dado a `anon` por engano, o cliente anônimo vira admin. |
| S7 | Baixa | Mensagens de erro do Postgres/Supabase são repassadas ao cliente (`err.message`), o que pode expor detalhes internos. |
| S8 | Baixa | Não há headers de segurança configurados (CSP, HSTS, X-Frame-Options) em `next.config.ts`. |
| S9 | Info | `leads` é visível para todos os autenticados (SELECT `true`). É intencional (catálogo), mas significa que cada usuário pode listar o catálogo inteiro, incluindo leads coletados por outros. |
| ✅ | — | `.env*` está no `.gitignore` (só o `.env.example` é versionado). A chave do Google é usada só no servidor. Códigos de equipe guardados em hash, com limite de tentativas. Colunas sensíveis de `profiles` protegidas por GRANT. |

## 13. Problemas técnicos e oportunidades de melhoria

- **Zero testes** e nenhuma etapa de CI que rode lint e build antes do deploy.
- **Acesso a dados só no cliente:** waterfalls, `useUser` repetido em cada página (cada uma refaz `getUser` + `profiles`), sem cache nem invalidação. Server Components/Actions deixariam o código mais seguro e rápido.
- **Tipos do banco escritos à mão** (`DbLead`, `DbSavedLead`) e conversões com `as unknown as`. Gerar os tipos com `supabase gen types` resolveria.
- Erros de busca/salvamento são engolidos (`console.error` + valor padrão), e o usuário não fica sabendo que algo falhou.
- O dashboard calcula "leads encontrados" somando o histórico inteiro no cliente. Isso não escala.
- `getSavedLeads` não tem paginação.
- Dados de produção ficam em `mocks/`. Há assets padrão do Next em `public/` sem uso.
- Não há i18n (tudo em pt-BR no código), logs estruturados nem monitoramento.
- `seed.sql` vazio, e não existe ambiente de staging documentado.

---

## B. Funcionalidades existentes

| Funcionalidade | Status |
|---|---|
| Landing page com preços e FAQ | ✅ |
| Cadastro / login / logout | ✅ |
| Recuperação de senha | 🟡 |
| Proteção de rotas `/app` | ✅ |
| Busca no Google Places com filtros | ✅ |
| Regra "sem site próprio" (redes sociais não contam) | ✅ |
| Opportunity Score | ✅ (regra simples) |
| Cache das últimas buscas na aba | ✅ |
| Salvar/remover leads | ✅ |
| Funil de status + anotações | ✅ |
| Detalhe do lead + link de WhatsApp | ✅ |
| Exportação CSV | ✅ |
| Dashboard com KPIs | ✅ |
| Cotas mensais de busca/lead no banco | ✅ (Pro com limite incorreto) |
| Papéis team/admin + códigos de equipe | ✅ |
| Página de assinatura | 🟡 só interface |
| Preferências de notificação | 🟡 só interface |
| Histórico de buscas | 🟡 gravado, sem tela |
| Pagamentos, multi-tenant, automação, integrações, cadastro manual | ❌ |

## C. Problemas encontrados (prioridade)

1. **[Alta]** Escrita aberta no catálogo `leads` (S1).
2. **[Alta]** CVEs no `sharp` (S2).
3. **[Alta]** Plano Pro não recebe o limite de 500 leads. A troca de plano não ajusta os limites.
4. **[Alta]** Não existe cobrança: a receita depende de alterar o plano à mão no banco.
5. **[Média]** Open redirect no login (S3); sem rate limit nem validação na API (S4, S5).
6. **[Média]** Fluxo de recuperação de senha sem callback.
7. **[Média]** Dados de leads nunca atualizados; score congelado e sem versão.
8. **[Média]** Busca não reaproveita o cache do banco e cobra a cota mesmo quando o Google falha.
9. **[Média]** Race condition nas anotações (JSONB inteiro reescrito a cada nota).
10. **[Baixa]** Interfaces que não funcionam (Notificações, "Gerenciar cobrança", botões de assinar).
11. **[Baixa]** Sem testes nem CI; tipos do banco escritos à mão; `window.alert`.

## D. Funcionalidades que podem ser reaproveitadas

- **Design system** (`components/ui`, `layout`, `brand`) e tokens de cor do Tailwind.
- **Cliente Google Places** (`services/search.ts`): estratégia de paginação por quadrantes, field mask e `NON_WEBSITE_HOSTS`. Vale isolar como um "provedor" de dados.
- **Cotas no banco** (`consume_search`, `enforce_lead_quota`, reset mensal): o modelo está certo e serve de base para medir uso por organização.
- **Sistema de papéis e códigos de equipe:** hash, expiração e limite de tentativas são um padrão seguro, reaproveitável para convites.
- **Auth com `@supabase/ssr` + `proxy.ts`.**
- **Utilitários:** `contact.ts` (WhatsApp/rótulos), `export.ts` (CSV), `searchCache.ts`.
- **Modelo `leads` (catálogo) × `saved_leads` (relação do usuário):** a separação é boa e só precisa ganhar um `organization_id`.

## E. Funcionalidades que precisam ser modificadas

| Área | Modificação |
|---|---|
| `saved_leads` / `searches` / `profiles` | Passar a pertencer a uma **organização/workspace** (`organization_id`), com papéis por membro (owner, admin, membro) |
| Planos | Sair de `mocks/plans.ts` para uma tabela `plans` com limites e recursos; limites calculados a partir do plano da organização, e não guardados em cada perfil |
| Catálogo `leads` | Escrita só no servidor (service role/RPC); política de atualização periódica; revisar a retenção conforme os termos do Google |
| Opportunity Score | Versionar (`score_version`), explicar os motivos, usar a categoria, recalcular sob demanda e aceitar pesos configuráveis por ICP |
| API de busca | Validar a entrada, aplicar rate limit, consultar o cache antes do Google, só cobrar a cota quando houver sucesso, medir o custo |
| Anotações | Sair do array JSONB para uma tabela `lead_activities` (notas, ligações, mudanças de status) |
| Acesso a dados | Migrar leituras/escritas críticas para Server Components/Server Actions ou Route Handlers |
| Auth | Rota `/auth/callback` e tela de redefinir senha; validar o `redirect` |
| Assinatura / Notificações | Ligar as interfaces existentes ao back-end real |
| Organização do código | `mocks/` → `config/` ou banco; tipos gerados do Supabase |

## F. Funcionalidades novas necessárias (visão SaaS)

**Base de SaaS**
- Multi-tenant: organizações, convites por e-mail, papéis por organização.
- Billing: gateway (Stripe, ou Asaas/Mercado Pago para Pix/boleto no Brasil), checkout, webhooks, portal do cliente, trial, upgrade/downgrade, faturas.
- Medição de uso (tabela `usage_events`) e controle de recursos por plano.
- Painel de administração da plataforma (clientes, uso, custo do Google por conta).
- Onboarding (definir o ICP), login com Google, auditoria de ações.

**Inteligência comercial**
- Enriquecimento: Place Details (horário, fotos, link do Maps), redes sociais, CNPJ/Receita (porte, data de abertura), e-mail.
- Score v2 explicável e configurável por ICP.
- Mapa dos resultados, buscas salvas e alertas de novos leads.
- Buscas por região/lote (várias cidades e categorias).

**Prospecção e CRM**
- Pipeline Kanban, tags, responsável, valor do negócio, lembretes e tarefas.
- Timeline de atividades, cadastro manual e importação de CSV.

**Automação**
- Templates de mensagem (WhatsApp/e-mail) com variáveis e geração assistida por IA.
- Cadências/sequências de follow-up, envio de e-mail (Resend, SES), integração com a API oficial do WhatsApp Business.
- Webhooks e integrações (RD Station, HubSpot, Pipedrive, Google Sheets, Zapier/Make) e uma API pública com chaves.
- Jobs em segundo plano (filas/cron) para enriquecimento, buscas recorrentes e envios.

**Qualidade e operação**
- Testes (unitários para score e search; E2E com Playwright), CI no GitHub Actions, Sentry, logs, analytics de produto.
- Conformidade com a LGPD: base legal para tratar dados de contato de empresas, opt-out, política de privacidade e termos de uso.

## G. Riscos técnicos

| Risco | Impacto | Mitigação |
|---|---|---|
| Custo do Google Places sem controle (até 6 chamadas SKU Enterprise por busca, ilimitado nos planos pagos) | Margem negativa | Cache no banco, rate limit, medição do custo por organização, limite "justo" mesmo no ilimitado |
| Termos do Google sobre guardar e reutilizar dados | Suspensão da chave / jurídico | Guardar só o `place_id` sem prazo; atualizar os dados; revisão jurídica |
| Migração para multi-tenant com dados já existentes | Perda ou vazamento entre clientes | Migração em etapas, uma organização "pessoal" para cada usuário, testes de RLS |
| Migrações manuais no SQL Editor | Diferença entre ambientes | Adotar a CLI do Supabase (`supabase/migrations` versionado + staging) |
| RLS como única barreira (acesso direto do cliente) | Vazamento/abuso | Mover escritas sensíveis para o servidor; testes automatizados de política |
| Envio automatizado por WhatsApp/e-mail | Bloqueio de número/domínio, LGPD, spam | API oficial, opt-out, limites de envio, aquecimento de domínio |
| Next 16 com APIs novas | Retrabalho, bugs | Seguir os docs locais (`AGENTS.md`), fixar versões |
| Sem testes | Regressões em cada ampliação | Cobrir score, search e cotas antes de refatorar |

## H. Recomendações para a evolução

Ordem sugerida, cada fase entregável sozinha:

**Fase 0 — Fundação e correções (antes de qualquer feature)**
1. Corrigir S1 (escrita em `leads` só pelo servidor), S2 (atualizar Next/sharp) e S3 (validar `redirect`).
2. Validação (zod) e rate limit na `/api/leads/search`; só cobrar a cota quando o Google responder com sucesso.
3. Adotar a CLI do Supabase, gerar os tipos do banco e criar um ambiente de staging.
4. CI (lint + build + testes) e primeiros testes de `scoring`, `search` (com o Google simulado) e das funções SQL de cota.
5. Rota `/auth/callback` e fluxo completo de redefinição de senha.

**Fase 1 — Base SaaS**
6. Modelo multi-tenant (`organizations`, `memberships`) com RLS por organização.
7. Tabela `plans` + billing com webhooks; limites lidos do plano (resolve o bug do Pro).
8. `usage_events` + painel de uso e custo.

**Fase 2 — Inteligência**
9. Cache e atualização do catálogo, enriquecimento (Place Details, CNPJ, redes sociais).
10. Score v2 versionado, explicável e configurável por ICP.
11. Histórico, buscas salvas, alertas e mapa.

**Fase 3 — Prospecção e automação**
12. CRM: Kanban, `lead_activities`, tags, tarefas, cadastro manual e importação.
13. Templates, cadências, envio de e-mail/WhatsApp, jobs em segundo plano.
14. Integrações, webhooks e API pública.

**Princípios:** manter as funcionalidades atuais funcionando a cada fase; migrações sempre versionadas e reversíveis; regras de negócio e de cobrança no servidor ou banco, nunca só no cliente.
