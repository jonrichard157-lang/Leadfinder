# LIA — Teste de Legítimo Interesse — A003 Catálogo de leads

## Identificação

- **Atividade**: A003 — Catálogo de negócios locais para prospecção B2B ([data-map](../data-map.md))
- **Controlador**: *[razão social / CNPJ]*
- **Base legal avaliada**: LGPD, Art. 7º, IX, c/c Art. 10 e Art. 7º, §§ 3º, 4º e 7º
- **Data**: 2026-12-15
- **Versão**: v0.1 (rascunho)
- **Próxima revisão**: 2027-06-15, ou antes se mudar a fonte, a finalidade ou os dados

## Contexto

O OrbeLead consulta a Google Places API por nicho + cidade e grava em `public.leads` os negócios encontrados: nome, telefone, endereço com coordenadas, site, avaliações, categoria e o payload completo em `raw_data`. Também calcula um `opportunity_score`. O catálogo é **compartilhado**: qualquer assinante autenticado pode ler os registros. Os assinantes usam o resultado para oferecer serviços (sobretudo criação de sites) por telefone e WhatsApp.

Parte dos titulares é pessoa jurídica, fora da LGPD. Outra parte relevante é **MEI, autônomo ou profissional liberal**, em que o nome do negócio e o celular identificam uma pessoa natural (Art. 5º, I). Este LIA vale para essa segunda parte.

---

## 1. Teste de finalidade

| Pergunta | Resposta |
|---|---|
| Qual o interesse perseguido? | (a) **Do controlador**: oferecer um serviço de prospecção B2B. (b) **De terceiros (assinantes)**: encontrar clientes para os próprios serviços. (c) **Do titular**: receber ofertas relacionadas à própria atividade empresarial, como presença digital para quem não tem site |
| É lícito, específico e real? | Sim. A prospecção comercial B2B é atividade lícita. O Art. 10, I cita expressamente o "apoio e promoção de atividades do controlador". A finalidade é concreta e já está em operação |
| Quem se beneficia? | Controlador, assinantes e, potencialmente, o titular |
| Prejuízo sem o tratamento | O produto deixa de existir. Não há alternativa viável de pedir consentimento prévio a titulares que ainda não se conhece |

**Resultado**: ✅ aprovado

## 2. Teste de necessidade

| Pergunta | Resposta |
|---|---|
| Estritamente necessário (Art. 10, II)? | **Em parte.** Nome, categoria, cidade/UF, telefone e site são necessários para a finalidade. **Não são necessários**: o `raw_data` completo, as coordenadas exatas e o `internationalPhoneNumber` duplicado |
| Existe forma menos invasiva? | Sim: (1) guardar só o `place_id` e consultar os detalhes na hora; (2) guardar os campos mínimos com prazo de validade; (3) não persistir o `raw_data` |
| Os dados são os mínimos (Art. 6º, III)? | **Não, hoje.** O `raw_data` guarda o payload completo do Google sem uso identificado |
| A retenção é limitada? | **Não.** O catálogo cresce indefinidamente (gap G1) |

**Resultado**: ⚠️ aprovado **com ajustes obrigatórios**: remover o `raw_data`, reduzir as coordenadas a cidade/bairro (se o mapa não precisar delas) e fixar a retenção

## 3. Teste de balanceamento

| Fator | Avaliação |
|---|---|
| Expectativa razoável do titular | **Média.** O titular publicou telefone e endereço no Google Meu Negócio justamente para ser contatado por clientes. Contato B2B relacionado ao negócio é previsível. Já ser contatado em série por vários vendedores, e ter os dados num catálogo de terceiro, é **menos** previsível |
| Impacto potencial | **Moderado.** O principal risco é o incômodo de contatos comerciais repetidos (vários assinantes ligando para o mesmo lead), que pode chegar a assédio. Não há risco financeiro nem de discriminação, salvo pelo item abaixo |
| Categoria do dado | **Comum**, de natureza profissional. É **contextual** quando a categoria revela dado sensível (clínica de saúde mental, templo religioso, sindicato) |
| Vulnerabilidade do titular | Baixa a moderada: microempreendedor, às vezes com pouca familiaridade digital |
| Forma de coleta | **Indireta** (terceiro), sem conhecimento do titular. Agrava o risco |
| Salvaguardas existentes hoje | RLS e escrita restrita ao service_role. **Faltam**: transparência, opt-out, supressão, retenção e limite de contatos |

**Conclusão do balanceamento**: o interesse do controlador e dos assinantes **pode prevalecer** porque o dado foi tornado público pelo próprio titular para fins comerciais, o uso é compatível com essa finalidade (contato B2B sobre o negócio, Art. 7º, § 7º) e o impacto é moderado. **Essa conclusão só se sustenta se as salvaguardas da seção 4 marcadas como obrigatórias forem implementadas.** No estado atual (sem opt-out, sem supressão, sem retenção, sem transparência), o balanceamento **não** se sustenta numa fiscalização da ANPD.

## 4. Salvaguardas

**Obrigatórias, para que o legítimo interesse seja válido:**

- [ ] **Opt-out em 1 clique para o lead**: página pública (ex.: `/remover-meu-negocio`) que aceita telefone ou link do Google e não exige cadastro (Art. 18, § 2º)
- [ ] **Lista de supressão** (`suppressed_place_ids` + telefone normalizado com hash), consultada **antes** de gravar e de exibir resultados, para que o lead removido não volte na próxima busca
- [ ] **Transparência ativa**: seção na política de privacidade sobre o catálogo (fonte, finalidade, direitos, canal de opt-out) — Art. 9º e Art. 10, § 2º
- [ ] **Minimização**: parar de gravar o `raw_data` e apagar o histórico; manter só os campos usados
- [ ] **Retenção**: apagar ou reconsultar leads sem uso após N dias (proposta: 90 dias, alinhado aos termos do Google Maps Platform **[confirmar]**)
- [ ] **Termos de Uso / uso aceitável**: o assinante se obriga a identificar-se no primeiro contato, a oferecer descadastro e a não fazer contato em massa ou automatizado; o assinante é controlador do contato que realiza

**Recomendadas:**

- [ ] Mensagem pronta do WhatsApp (`src/lib/mensagem.ts`) com rodapé de saída (ex.: "Se não quiser mais contato, responda SAIR") e origem do dado
- [ ] Excluir do catálogo as categorias que revelam dado sensível (saúde mental, religião, sindicato, partidos), ou não exibi-las
- [ ] Limitar quantos assinantes podem salvar o mesmo lead num período, para reduzir o assédio
- [ ] Registrar os pedidos de opt-out (prova de atendimento — Art. 37)

## 5. RIPD necessário?

**Sim.** Larga escala potencial (catálogo nacional), dado não coletado do titular, uso para contato comercial não solicitado e pontuação automatizada (`opportunity_score`). Isso se enquadra nos critérios da Res. CD/ANPD 2/2022, Art. 4º, e permite à ANPD exigir o RIPD (Art. 10, § 3º). → produzir `RIPD/ripd-a003-catalogo-leads.md` via `lgpd-ripd`.

## 6. Decisão

- [ ] Aprovo o uso de legítimo interesse, **condicionado** à implementação das salvaguardas obrigatórias da seção 4 até *[data]*
- [ ] Rejeito — recomendo migrar para outra base

> Recomendação técnica: **aprovar com condição**. O consentimento (Art. 7º, I) não é viável neste modelo, porque não há contato prévio com o titular. Se as salvaguardas não forem implementadas, a alternativa é deixar de persistir o catálogo e só repassar os resultados da API em tempo real, sem armazenamento.

**Responsável pela decisão**: *[Encarregado / Jurídico]*
**Data**: *[ ]*
