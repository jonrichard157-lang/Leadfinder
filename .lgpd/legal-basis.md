# Bases Legais por Atividade de Tratamento — OrbeLead

**Última atualização**: 2026-12-15
**Fonte**: [`data-map.md`](./data-map.md) v1
**Status**: rascunho, aguardando revisão do Encarregado/jurídico

Nenhuma atividade trata dado sensível diretamente (Art. 11 não se aplica), mas veja a ressalva na A003. Nenhuma usa consentimento. Por isso não existe "aceite" para gerenciar, só transparência e oposição.

## Resumo

| ID | Atividade | Base legal | LIA |
|---|---|---|---|
| A001 | Cadastro e autenticação | Art. 7º, V | — |
| A002 | Plano e cotas | Art. 7º, V | — |
| A003 | Catálogo de leads | **Art. 7º, IX** + §§ 3º, 4º, 7º | [lia/a003](./lia/a003-catalogo-leads.md) — **condicionado** |
| A004 | Mini-CRM | OrbeLead como operador (Art. 39); assinante → Art. 7º, V | — |
| A005 | Exportação / contato | Igual à A004 | (coberto pela A003) |
| A006 | Histórico de buscas | Art. 7º, V | — |
| A007 | Agente de IA | Art. 7º, V | — |
| A008 | Pagamentos | Art. 7º, V + Art. 7º, II | — |
| A009 | Acesso de equipe | Art. 7º, V + Art. 7º, IX (antifraude) | simplificado abaixo |
| A010 | Logs | Art. 7º, II (Marco Civil, Art. 15) + Art. 7º, IX | simplificado abaixo |
| A011 | Landing (Google Fonts) | Art. 7º, IX | simplificado abaixo |

---

## A001 — Cadastro e autenticação {#a001}
- **Finalidade**: criar e manter a conta, autenticar e recuperar a senha
- **Dados tratados**: e-mail, senha (hash), nome, empresa, avatar, sessão, IP/UA
- **Sensíveis?**: Não
- **Base legal**: Art. 7º, V — execução de contrato
- **Justificativa**: sem conta não há prestação do serviço contratado. Consentimento seria inadequado porque o titular não pode recusar e continuar usando o serviço
- **Retenção**: enquanto a conta estiver ativa; depois disso, só o necessário para defesa (Art. 7º, VI / Art. 16, I) por até 5 anos (CDC, Art. 27)
- **Revogação possível?**: Não (encerra junto com o contrato)
- **Última revisão**: 2026-12-15

## A002 — Plano e cotas {#a002}
- **Finalidade**: aplicar os limites do plano contratado
- **Dados tratados**: plano, papel, contadores de uso
- **Sensíveis?**: Não
- **Base legal**: Art. 7º, V
- **Justificativa**: é inerente ao contrato
- **Retenção**: junto com a conta
- **Revogação possível?**: Não
- **Última revisão**: 2026-12-15

## A003 — Catálogo de leads {#a003}
- **Finalidade**: formar um catálogo de negócios locais para prospecção comercial B2B pelos assinantes
- **Dados tratados**: nome do negócio, telefone, endereço + coordenadas, site, avaliações, categoria, `opportunity_score`, `raw_data`
- **Sensíveis?**: Não diretamente. **Ressalva**: a categoria pode revelar dado sensível (saúde, religião, sindicato). Para esses casos o legítimo interesse **não vale** (Art. 11 não o prevê) → excluir essas categorias do catálogo
- **Base legal**: Art. 7º, IX — legítimo interesse, com Art. 7º, §§ 3º e 4º (dado tornado manifestamente público pelo titular) e § 7º (tratamento posterior compatível com a finalidade original: ser contatado comercialmente)
- **Justificativa**: consentimento não é viável porque não há relação prévia com o titular. Execução de contrato não se aplica porque o titular não é parte. O § 4º **não dispensa** base legal nem os direitos do titular, só reforça a expectativa razoável
- **LIA**: [`lia/a003-catalogo-leads.md`](./lia/a003-catalogo-leads.md). **Aprovação condicionada** a: opt-out, lista de supressão, transparência, minimização (`raw_data`), retenção e termos de uso aceitável
- **Retenção**: proposta de 90 dias sem uso **[confirmar contra os termos do Google]**; entradas da lista de supressão, indefinidamente (só o hash)
- **Revogação possível?**: Sim, via **oposição** (Art. 18, § 2º), atendida pela lista de supressão
- **Última revisão**: 2026-12-15

## A004 / A005 — Mini-CRM, exportação e contato {#a004}
- **Finalidade**: permitir ao assinante organizar e contatar os leads
- **Papel**: para os dados dos leads, o **assinante é controlador** e o OrbeLead é **operador** (Art. 39). Para o próprio assinante, Art. 7º, V
- **Base legal do assinante perante o lead**: legítimo interesse do próprio assinante, apoiado na avaliação da A003
- **Justificativa**: é o assinante quem decide quem contatar, o que anotar e o que exportar
- **Exige**: cláusula de operador e de uso aceitável nos Termos de Uso (gap G5)
- **Retenção**: até o assinante excluir o lead ou a conta; o CSV exportado fica fora do controle do OrbeLead
- **Última revisão**: 2026-12-15

## A006 — Histórico de buscas {#a006}
- **Base legal**: Art. 7º, V
- **Justificativa**: funcionalidade do produto e contabilização do uso contratado
- **Retenção**: proposta de 12 meses
- **Última revisão**: 2026-12-15

## A007 — Agente de IA {#a007}
- **Base legal**: Art. 7º, V
- **Justificativa**: funcionalidade pedida pelo próprio assinante. Não são enviados identificadores (e-mail/ID) à Anthropic
- **Atenção**: transferência internacional (EUA) → Arts. 33–36, cláusulas-padrão (Res. 19/2024) **[verificar o DPA da Anthropic]**
- **Retenção**: igual à A006; na Anthropic, conforme o contrato
- **Última revisão**: 2026-12-15

## A008 — Pagamentos {#a008}
- **Base legal**: Art. 7º, V (cobrança) + Art. 7º, II (guarda fiscal: CTN, Arts. 173–174)
- **Justificativa**: a guarda dos registros pagos é obrigação legal; **não deve** ser apagada junto com a conta (gap G6). Na exclusão da conta, desvincular ou pseudonimizar em vez de usar CASCADE
- **Retenção**: 5 anos a contar do exercício seguinte ao pagamento
- **Última revisão**: 2026-12-15

## A009 — Acesso de equipe {#a009}
- **Base legal**: Art. 7º, V (vínculo com o colaborador) + Art. 7º, IX (antifraude: tentativas de resgate)
- **LIA simplificado**: interesse em segurança (Art. 10, II — proteção) · dado mínimo (ID + horário) · expectativa alta (é o próprio colaborador) → prevalece, com retenção de 90 dias para as tentativas
- **Última revisão**: 2026-12-15

## A010 — Logs {#a010}
- **Base legal**: Art. 7º, II — Marco Civil, Art. 15 (guarda obrigatória de registros de acesso a aplicações por 6 meses) + Art. 7º, IX (diagnóstico)
- **LIA simplificado**: interesse em segurança e estabilidade · expectativa alta · impacto baixo → prevalece, desde que os logs não gravem o corpo das requisições nem e-mails
- **Retenção**: 6 meses (acesso); erros pelo prazo do provedor
- **Última revisão**: 2026-12-15

## A011 — Landing page {#a011}
- **Base legal**: Art. 7º, IX
- **LIA simplificado**: o IP enviado ao Google Fonts **não é necessário** (dá para hospedar as fontes localmente com `next/font`) → o teste de necessidade **falha**. Recomendação: auto-hospedar as fontes e eliminar a atividade
- **Última revisão**: 2026-12-15
