# Desenvolvimento, banco e deploy

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor local (http://localhost:3000) |
| `npm run lint` | ESLint |
| `npm run typecheck` | Checagem de tipos (TypeScript) |
| `npm test` | Testes unitários (Vitest) — `npm run test:watch` para modo contínuo |
| `npm run build` | Build de produção |
| `npm run db:types` | Regenera `src/types/database.ts` a partir do banco vinculado |

A CI (`.github/workflows/ci.yml`) roda lint, tipos, testes, `npm audit` (dependências de produção, nível alto) e build em todo push para `main` e `feature/**` e em pull requests.

## Variáveis de ambiente

Veja `.env.example`. **`SUPABASE_SERVICE_ROLE_KEY` passou a ser obrigatória** (Fase 0): a API de busca grava o catálogo `leads` com ela. É uma chave de servidor. Nunca use o prefixo `NEXT_PUBLIC_` nem a importe em componentes `'use client'`.

## Banco de dados (Supabase CLI)

As migrações ficam em `supabase/migrations/`, em ordem numérica:

| Arquivo | Conteúdo |
|---|---|
| `001_initial_schema.sql` | Tabelas, RLS, trigger de criação de perfil (antigo `schema.sql`) |
| `002_team_access_and_limits.sql` | Papéis, cotas, códigos de equipe |
| `003_backfill_profiles.sql` | Perfis para contas antigas |
| `004_lock_leads_and_daily_search_cap.sql` | Catálogo `leads` só pelo servidor, teto diário de buscas |
| `005_billing_mercadopago.sql` | Planos, assinaturas, créditos avulsos (Mercado Pago) |
| `006_agent_usage.sql` | Uso do agente de busca |
| `007_saved_leads_is_saved.sql` | Separa leads salvos dos em negociação |

### Vincular o projeto (uma vez)

```bash
npx supabase login
npx supabase link --project-ref <ref-do-projeto>     # ref = trecho da URL do projeto
```

### Projeto que já existe (produção atual)

As migrações 001–003 já foram aplicadas à mão pelo SQL Editor. Para a CLI não tentar reaplicá-las, marque-as como aplicadas **uma única vez**:

```bash
npx supabase migration repair --status applied 001 002 003
npx supabase db push        # aplica só o que falta (004 em diante)
```

Antes, confirme no SQL Editor que a 002 está aplicada (por exemplo: a tabela `team_access_codes` existe).

### Depois de cada mudança no banco

```bash
npx supabase migration new <nome>   # cria o arquivo; escreva o SQL
npx supabase db push                # aplica no projeto vinculado
npm run db:types                    # atualiza os tipos
```

### Banco local (opcional, requer Docker)

`npx supabase start` sobe Postgres + Auth locais e aplica todas as migrações; `npx supabase db reset` recria do zero.

## Ambiente de staging (recomendado)

1. Crie um segundo projeto no Supabase (ex.: `orbelead-staging`).
2. Vincule-o e rode `npx supabase db push` (aplica 001→004 do zero).
3. Na Vercel, configure as variáveis do projeto de staging no ambiente **Preview**, e as de produção só em **Production**. Assim, cada branch/PR ganha um deploy de teste apontando para o banco de staging.
4. Teste migrações em staging antes de rodar `db push` em produção.

## Autenticação: configuração obrigatória no painel do Supabase

Em **Authentication → URL Configuration**:

- **Site URL:** a URL de produção (ex.: `https://orbelead.com.br`)
- **Redirect URLs:** adicione
  - `https://<dominio-de-producao>/auth/callback`
  - `https://*-<seu-time>.vercel.app/auth/callback` (deploys de preview)
  - `http://localhost:3000/auth/callback`

Os links de confirmação de cadastro e de recuperação de senha passam por `/auth/callback`, que cria a sessão e redireciona (para `/app` ou `/redefinir-senha`). Sem essas URLs na lista, o Supabase recusa o redirecionamento.

## Ordem de deploy da Fase 0

1. Configure `SUPABASE_SERVICE_ROLE_KEY` na Vercel (Production e Preview).
2. Adicione as Redirect URLs acima no Supabase.
3. Faça o deploy do código.
4. Aplique as migrações pendentes (`db push` ou SQL Editor).
5. Teste: busca, salvar lead, cadastro com confirmação por e-mail e recuperação de senha.
