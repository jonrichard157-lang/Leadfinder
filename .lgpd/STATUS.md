# Status LGPD — OrbeLead

## F2 — Data mapping ✓
- 11 atividades inventariadas (`data-map.md` v1)
- 0 envolvem dados sensíveis (A003 pode revelá-los indiretamente pela categoria do negócio)
- 0 envolvem menores (produto B2B)
- 1 marcada como alto risco → RIPD pendente: A003 (catálogo de leads)
- 11 gaps registrados (G1–G11); crítico: G2 (sem opt-out/supressão para o lead)

## F10 — ROPA (rascunho v0.1)
- `ROPA.md` v0.1: 9 atividades como controlador, 2 como operador
- Bases legais **propostas**: faltam `legal-basis.md` + LIA da A003
- Encarregado não designado
- Revisão semestral: 2027-06-15

## Próximos passos
1. ~~`lgpd-legal-basis`~~ ✓
2. `lgpd-dpo-encarregado`
3. `lgpd-ripd` para A003
4. ~~`lgpd-dsar` (opt-out do lead)~~ ✓ — DSAR do assinante pendente
5. `lgpd-retention-erasure` (G1, G6)

## F1 — Legal basis ✓ (rascunho)
- 11 atividades com base legal em `legal-basis.md`
- 0 usam consentimento
- 4 usam legítimo interesse: A003 (LIA completo, **aprovação condicionada**), A009, A010, A011 (LIAs simplificados; A011 falha no teste de necessidade → auto-hospedar as fontes)
- 7 usam execução de contrato (A008 também com obrigação legal; A010 com o Marco Civil)
- ROPA atualizado para v0.2
- Bloqueador do legítimo interesse da A003: opt-out + lista de supressão + transparência + retenção + remoção do `raw_data` + termos de uso aceitável

## F5 — DSAR (parcial)
- Opt-out do lead: `/remover-meu-negocio` + `POST /api/privacidade/opt-out` + migration 008
- Supressão aplicada nas duas buscas (rápida e agente), falhando fechado
- Prazo: atendimento imediato; registro em `dsar_requests`
- Pendente: exportação e exclusão da conta do assinante; canal do encarregado
- **Deploy**: aplicar a migration 008 e configurar `LEAD_SUPPRESSION_SECRET` na Vercel
