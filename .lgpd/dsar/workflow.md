# DSAR — Direitos do Titular — OrbeLead

**Versão**: v0.1 · **Data**: 2026-12-15 · **Prazo legal**: 15 dias corridos (Art. 19, II)

## Implementado

### Opt-out do lead (Art. 18, § 2º — oposição ao legítimo interesse da A003)

| Item | Onde |
|---|---|
| Página pública, sem cadastro | `/remover-meu-negocio` (link no rodapé da landing) |
| API | `POST /api/privacidade/opt-out` `{ telefone }` |
| Banco | migration `008_lead_opt_out.sql`: `lead_suppressions`, `dsar_requests`, `suppress_lead()`, `normalize_br_phone()` |
| Filtro na busca | `filterSuppressed()` em `/api/leads/search` e `/api/agent/run`, **antes** de gravar e de exibir |

**Fluxo**
1. O titular informa o telefone. Nenhum outro dado é pedido (Art. 6º, III).
2. Normalização para os dígitos nacionais (mesma regra no TS e no SQL).
3. Uma transação faz quatro coisas:
   - registra o pedido em `dsar_requests`;
   - grava a supressão pelo HMAC do telefone e pelo `place_id` de cada lead encontrado;
   - apaga o lead do catálogo (em cascata, também do CRM dos assinantes);
   - marca o pedido como `fulfilled`.
4. O titular recebe um protocolo. **O atendimento é imediato, bem dentro dos 15 dias.**
5. As buscas seguintes descartam o número e os `place_id` suprimidos. Se a lista estiver inacessível, a busca **falha fechado** (erro 500) em vez de mostrar um lead que pediu para sair.

**Decisões**
- **Sem verificação de identidade.** O pior abuso possível é tirar o negócio de outra pessoa da base de prospecção, um dano baixo e reversível. Exigir mais dados contraria a necessidade (Art. 6º, III) e onera o titular (Art. 18, § 5º).
- **A resposta é sempre a mesma**, exista ou não o número na base. Assim a página não serve para descobrir quem está catalogado.
- **O telefone nunca fica em claro:** é guardado como HMAC-SHA256 com `LEAD_SUPPRESSION_SECRET`. Um SHA-256 simples seria revertido por força bruta.
- **Retenção da supressão: indefinida.** O dado mínimo é necessário para cumprir a própria oposição (Art. 16).
- **Antiabuso:** limite de 5 pedidos por hora por IP (o IP é guardado só como HMAC), mais um campo-isca contra robôs.

**Limite conhecido:** cópias já exportadas em CSV pelos assinantes ficam fora do alcance do OrbeLead (A005). A página avisa o titular, e os Termos de Uso devem obrigar o assinante a respeitar pedidos diretos (gap G5).

## Pendente
| Direito | Para quem | Situação |
|---|---|---|
| I/II confirmação e acesso | lead | Manual, via e-mail do encarregado (falta designá-lo) |
| I–IX | assinante | Correção já existe em `/app/configuracoes`. Faltam exportação, exclusão de conta (respeitando os 5 anos fiscais da A008) e o canal do encarregado |
| Alertas de prazo (dias 10/13) | todos | Só fazem sentido para os pedidos manuais |
