import { ChevronDown } from 'lucide-react'

const FAQS = [
  {
    question: 'Como o OrbeLead encontra empresas sem website?',
    answer:
      'A busca consulta as fichas públicas do Google Maps na cidade e no nicho que você escolher e verifica se há um site próprio cadastrado. Quem só tem Instagram, Facebook ou link de WhatsApp também conta como “sem site”.',
  },
  {
    question: 'O que conta como uma busca?',
    answer:
      'Cada vez que você escolhe um nicho e uma cidade e clica em buscar, usa 1 busca da sua cota. Ela traz até 20 empresas. Em cidades pequenas ou com filtros muito restritos, pode trazer menos.',
  },
  {
    question: 'Como a nota de 0 a 100 é calculada?',
    answer:
      'O Opportunity Score soma quatro sinais: não ter site próprio (45 pontos), número de avaliações no Google (até 30), nota média (até 15) e contato (10 para celular, 5 para fixo). Quanto maior, mais movimento o negócio tem e mais falta o site faz.',
  },
  {
    question: 'Preciso instalar alguma coisa?',
    answer: 'Não. O OrbeLead funciona direto no navegador, em qualquer computador ou celular.',
  },
  {
    question: 'O OrbeLead envia as mensagens por mim?',
    answer:
      'Não. Quando o lead tem celular e não tem site próprio, o OrbeLead escreve a primeira mensagem e abre a conversa no WhatsApp com o texto pronto. Você revisa e decide se envia.',
  },
  {
    question: 'Os dados são atualizados com que frequência?',
    answer:
      'As buscas são feitas na hora, então os resultados mostram o que está publicado no Google no momento da consulta.',
  },
  {
    question: 'Posso cancelar minha assinatura quando quiser?',
    answer:
      'Sim. Você cancela a renovação na página de Assinatura, sem multa. O plano continua ativo até o fim do período já pago.',
  },
  {
    question: 'Quais são as formas de pagamento?',
    answer:
      'Os pagamentos são processados pelo Mercado Pago. A assinatura mensal é cobrada no cartão; créditos avulsos aceitam cartão, Pix ou boleto.',
  },
  {
    question: 'E se a cota do meu plano acabar antes do fim do mês?',
    answer:
      'Você não é cobrado a mais. Pode esperar a cota renovar no mês seguinte, fazer upgrade de plano ou comprar créditos avulsos de buscas e leads. Os créditos não expiram e só são usados depois da cota do plano.',
  },
  {
    question: 'O plano grátis expira?',
    answer: 'Não expira. O plano Grátis é permanente, com 10 buscas e 10 leads salvos por mês.',
  },
]

// <details> nativo: as respostas ficam no HTML (buscadores e leitores as encontram) e abrem
// mesmo antes de o JavaScript carregar.
export function Faq() {
  return (
    <section id="faq" className="py-20">
      <div className="mx-auto max-w-3xl px-4 md:px-6">
        <h2 className="text-balance text-center font-display text-3xl font-semibold text-[var(--color-ink-900)]">
          Perguntas frequentes
        </h2>

        <div className="mt-10 divide-y divide-[var(--color-ink-100)] rounded-xl border border-[var(--color-ink-100)] bg-white">
          {FAQS.map((faq, i) => (
            <details key={faq.question} className="group" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 [&::-webkit-details-marker]:hidden">
                <span className="font-medium text-[var(--color-ink-900)]">{faq.question}</span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-[var(--color-ink-400)] transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="px-6 pb-4 text-sm leading-relaxed text-[var(--color-ink-600)]">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
