# ROPA — Registro de Operações de Tratamento de Dados Pessoais — OrbeLead

**Fundamento**: LGPD, Art. 37 · Modelo simplificado ANPD para ATPP (jun/2023), ampliado com campos 9–12
**Versão**: v0.3 (RASCUNHO — aguardando revisão do Encarregado/jurídico)
**Data**: 2026-12-15
**Fonte**: [`data-map.md`](./data-map.md) v1

### Changelog
| Versão | Data | Mudança |
|---|---|---|
| v0.1 | 2026-12-15 | Primeira versão, gerada a partir do mapa de dados (engenharia reversa do código) |
| v0.2 | 2026-12-15 | Bases legais fundamentadas em `legal-basis.md`; LIA da A003 (aprovação condicionada) |
| v0.3 | 2026-12-15 | A007: operador do agente de IA trocado de Anthropic para OpenAI |

> **Bases legais**: ver [`legal-basis.md`](./legal-basis.md). O LIA da A003 ([`lia/a003-catalogo-leads.md`](./lia/a003-catalogo-leads.md)) aprova o legítimo interesse **com condições**. Encarregado ainda não designado.

---

## 1. Informações de contato

| Papel | Nome | Contato |
|---|---|---|
| Controlador | *[razão social / CNPJ]* | *[e-mail]* |
| Encarregado (DPO) | *[a designar — Art. 41]* | *[canal público]* |
| Operadores | Supabase, Vercel, OpenAI, Google (Fonts) | ver seção 4 |

---

## 2. Atividades em que o OrbeLead é CONTROLADOR

| ID | Operação / finalidade | Hipótese legal | Titulares | Dados pessoais | Fonte | Retenção |
|---|---|---|---|---|---|---|
| A001 | Cadastro, autenticação e gestão da conta | Art. 7º, V | Assinantes | e-mail, senha (hash), nome, empresa, avatar, sessão, IP/UA | Titular | Conta ativa + 5 anos *(a implementar)* |
| A002 | Controle de plano, cotas e uso | Art. 7º, V | Assinantes | plano, papel, contadores de uso | Observado | Junto com a conta |
| **A003** ⚠️ | **Catálogo de negócios locais para prospecção B2B** | **Art. 7º, IX — legítimo interesse** (+ §§ 3º, 4º, 7º: dado tornado público). LIA: condicionado | Responsáveis por negócios locais (MEI, autônomos, profissionais liberais) | nome do negócio, telefone, endereço + coordenadas, website, avaliações, categoria, pontuação de oportunidade, payload Google | **Terceiro** (Google Places) | **Indefinida — GAP G1** |
| A006 | Histórico de buscas | Art. 7º, V | Assinantes | filtros, intenção gerada pela IA, contagem | Titular/observado | Indefinida → proposta 12 meses |
| A007 | Agente de busca com IA | Art. 7º, V | Assinantes | texto livre do pedido, local | Titular | Igual à A006 + política da OpenAI |
| A008 | Assinaturas e pagamentos | Art. 7º, V + Art. 7º, II (fiscal) | Assinantes pagantes | e-mail do pagador, IDs de pagamento/assinatura, valores, status | Titular + Mercado Pago | 5 anos (CTN) *(hoje é apagado em CASCADE — GAP G6)* |
| A009 | Acesso de equipe e antifraude dos códigos | Art. 7º, V + IX | Colaboradores | resgates, tentativas, nome, e-mail | Observado | Indefinida → proposta 90 dias (tentativas) |
| **A010** | Logs de aplicação/segurança | **Art. 7º, IX** + Marco Civil, Art. 15 | Assinantes, visitantes | IP, UA, URL, erros | Observado | Mín. 6 meses (Marco Civil) *[confirmar]* |
| **A011** | Site público | **Art. 7º, IX** | Visitantes | IP (Google Fonts) | Observado | Do provedor |

**Em destaque (legítimo interesse — Art. 37, parte final)**: A003, A009 (parte de segurança), A010, A011.

## 3. Atividades em que o OrbeLead é OPERADOR (em nome do assinante)

| ID | Operação | Controlador | Titulares | Dados | Retenção |
|---|---|---|---|---|---|
| A004 | Mini-CRM: salvar leads, status, anotações | Assinante | Leads | status, anotações em texto livre | Até o assinante excluir ou encerrar a conta |
| A005 | Exportação CSV e links de contato (`tel:` / `wa.me`) | Assinante | Leads | dados do catálogo | Fora do sistema depois da exportação |

> A divisão de papéis precisa estar escrita nos **Termos de Uso** (cláusula de operador, Art. 39) — GAP G5.

---

## 4. Compartilhamento e transferência internacional

| Destinatário | Atividades | Papel | País | Mecanismo (Arts. 33–36 / Res. 19/2024) |
|---|---|---|---|---|
| Supabase | A001–A004, A006, A008–A010 | Operador | **[confirmar região]** | Cláusulas-padrão *[verificar]* |
| Vercel | todas | Operador | EUA | Cláusulas-padrão *[verificar]* |
| OpenAI | A007 | Operador | EUA | Cláusulas-padrão *[verificar]* |
| Google — Places API | A003 | Fonte (terceiro) | EUA | Termos Google Maps Platform |
| Google — Fonts | A011 | Operador | EUA | *eliminável (hospedar as fontes localmente)* |
| Mercado Pago | A008 | Controlador independente | Brasil | N/A |
| Meta/WhatsApp | A005 | Terceiro (ação do assinante) | EUA | N/A (OrbeLead não envia) |

Nenhum compartilhamento com fins de venda de dados foi encontrado.

## 5. Medidas de segurança (Art. 46)

- TLS em todo o tráfego; chaves de API e `service_role` só no servidor
- Row Level Security no Postgres; tabelas por usuário filtradas por `auth.uid()`
- Catálogo `leads`: escrita só via `service_role` (migration 004)
- Senhas com hash (Supabase Auth); códigos de equipe guardados só como hash, com limite de tentativas
- Validação de assinatura do webhook do Mercado Pago (**falha aberta quando o segredo falta — GAP G7**)
- **Ausentes**: log de auditoria, política de retenção automatizada, criptografia em nível de coluna

## 6. Avaliação de risco

| ID | Alto risco (Res. 2/2022, Art. 4º)? | RIPD |
|---|---|---|
| A003 | **Sim** — larga escala, dado de terceiro, contato comercial não solicitado, pontuação automatizada | **Pendente** (`RIPD/ripd-a003-catalogo-leads.md`) |
| demais | Não | N/A |

**Decisão automatizada (Art. 20)**: `opportunity_score` classifica negócios, mas só serve para ordenar resultados, sem efeito jurídico para o titular. Documentar no RIPD.

## 7. Observações

1. **Direitos do lead (Art. 18)**: hoje não há canal para o lead pedir exclusão ou se opor, nem lista de supressão. Uma exclusão seria refeita na próxima busca (**GAP G2 — crítico**).
2. Itens **[confirmar]** dependem de informação fora do código (região do Supabase, DPAs, retenção de logs da Vercel, termos atuais do Google).
3. Lista completa de gaps: [`data-map.md#gaps`](./data-map.md).

---

## ⏸ Checkpoint
- [ ] Revisão do Encarregado / jurídico → então promover para v1.0
- [ ] Revisão semestral: **2027-06-15**
