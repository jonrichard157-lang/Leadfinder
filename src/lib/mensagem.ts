import type { Lead } from '@/types'

// Mensagem de primeiro contato + link do WhatsApp com o texto já digitado.
// Nada aqui envia mensagem: o botão só abre a conversa, quem aperta enviar é o usuário.

export type TipoTelefone = 'movel' | 'fixo' | 'invalido'
export type ClasseSite = 'nenhum' | 'rede_social' | 'proprio'

/** Lead com o campo opcional de demo (ainda não existe no banco). */
export type LeadMensagem = Pick<Lead, 'name' | 'city' | 'website'> & { demoUrl?: string }

type Random = () => number

export const LIMITE_TEXTO = 2000

const ASSINATURA = 'Me chamo João Ricardo, sou desenvolvedor de sites aqui da região.'

/** Classifica um telefone brasileiro. `e164` só vem preenchido para celular. */
export function normalizarTelefone(telefone?: string): { tipo: TipoTelefone; e164?: string } {
  let digitos = (telefone ?? '').replace(/\D/g, '')
  if (digitos.startsWith('55') && (digitos.length === 12 || digitos.length === 13)) {
    digitos = digitos.slice(2)
  }
  digitos = digitos.replace(/^0+/, '')
  if (digitos.length === 11 && digitos[2] === '9') return { tipo: 'movel', e164: `55${digitos}` }
  if (digitos.length === 10) return { tipo: 'fixo' }
  return { tipo: 'invalido' }
}

// Ordem importa: o primeiro domínio encontrado define o nome usado na mensagem.
const REDES: { dominio: string; nome: string; artigo: 'O' | 'A' }[] = [
  { dominio: 'instagram.com', nome: 'Instagram', artigo: 'O' },
  { dominio: 'facebook.com', nome: 'Facebook', artigo: 'O' },
  { dominio: 'fb.com', nome: 'Facebook', artigo: 'O' },
  { dominio: 'linktr.ee', nome: 'Linktree', artigo: 'O' },
  { dominio: 'beacons.ai', nome: 'página de links', artigo: 'A' },
  { dominio: 'bio.link', nome: 'página de links', artigo: 'A' },
  { dominio: 'linkbio', nome: 'página de links', artigo: 'A' },
  { dominio: 'wa.me', nome: 'WhatsApp', artigo: 'O' },
  { dominio: 'whatsapp.com', nome: 'WhatsApp', artigo: 'O' },
  { dominio: 'linkedin.com', nome: 'LinkedIn', artigo: 'O' },
  { dominio: 'youtube.com', nome: 'YouTube', artigo: 'O' },
  { dominio: 'tiktok.com', nome: 'TikTok', artigo: 'O' },
  { dominio: 'doctoralia', nome: 'Doctoralia', artigo: 'O' },
  { dominio: 'boaconsulta', nome: 'BoaConsulta', artigo: 'O' },
  { dominio: 'business.site', nome: 'perfil no Google', artigo: 'O' },
  { dominio: 'negocio.site', nome: 'perfil no Google', artigo: 'O' },
  { dominio: 'google.com', nome: 'perfil no Google', artigo: 'O' },
]

function redeDoSite(website: string) {
  const url = website.toLowerCase()
  return REDES.find((r) => url.includes(r.dominio))
}

export function classificarSite(website?: string): ClasseSite {
  const valor = website?.trim()
  if (!valor) return 'nenhum'
  return redeDoSite(valor) ? 'rede_social' : 'proprio'
}

/** Corta o nome do Google no primeiro separador e limita a 45 caracteres em palavra inteira. */
export function nomeCurto(nome: string): string {
  let curto = nome.trim()
  for (const sep of [' - ', ' | ', ' / ', ' — ', ' – ']) {
    const i = curto.indexOf(sep)
    if (i > 0) curto = curto.slice(0, i)
  }
  curto = curto.trim()
  if (curto.length <= 45) return curto
  const corte = curto.slice(0, 46)
  const ultimoEspaco = corte.lastIndexOf(' ')
  return (ultimoEspaco > 0 ? corte.slice(0, ultimoEspaco) : curto.slice(0, 45)).trim()
}

function sortear<T>(opcoes: readonly T[], random: Random): T {
  return opcoes[Math.min(Math.floor(random() * opcoes.length), opcoes.length - 1)]
}

// Primeiras palavras de nome que pedem artigo masculino ("o Consultório X").
const MASCULINOS = ['consultório', 'consultorio', 'centro', 'instituto', 'espaço', 'espaco', 'estúdio', 'studio', 'núcleo', 'nucleo', 'grupo', 'dr', 'dr.']

/** "o" ou "a" antes do nome da clínica. Na dúvida, "a" (de "a clínica"). */
export function artigoDoNome(nome: string): 'o' | 'a' {
  const primeira = nome.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  return MASCULINOS.includes(primeira) ? 'o' : 'a'
}

function saudacao(agora: Date, random: Random): string {
  const h = agora.getHours()
  const periodo = h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite'
  const capitalizado = periodo[0].toUpperCase() + periodo.slice(1)
  return sortear([capitalizado, `Olá, ${periodo}`], random)
}

/**
 * Texto da mensagem de primeiro contato, ou `null` quando o lead já tem site próprio.
 * `agora` e `random` são injetáveis para testes.
 */
export function gerarMensagem(
  lead: LeadMensagem,
  agora: Date = new Date(),
  random: Random = Math.random
): string | null {
  const classe = classificarSite(lead.website)
  if (classe === 'proprio') return null

  const cidade = lead.city
  const clinica = nomeCurto(lead.name)
  const comArtigo = `${artigoDoNome(clinica)} ${clinica}`
  const abertura = sortear(
    [
      `Pesquisei "dentista em ${cidade}" no Google e ${comArtigo} aparece no mapa`,
      `Procurei "dentista em ${cidade}" no Google e ${comArtigo} aparece no mapa`,
      `Fiz uma busca por "dentista em ${cidade}" no Google e ${comArtigo} está no mapa`,
    ],
    random
  )

  let corpo: string
  if (classe === 'nenhum') {
    corpo =
      `${abertura}, mas sem site. ` +
      sortear(
        [
          'Quem clica não encontra os tratamentos, a equipe nem os convênios aceitos.',
          'Quem clica não acha a lista de tratamentos, a equipe nem os convênios.',
          'Quem chega ali não vê os tratamentos, a equipe nem os convênios aceitos.',
        ],
        random
      )
  } else {
    const rede = redeDoSite(lead.website!)!
    corpo =
      `${abertura}, tem ${rede.nome}, mas não tem site próprio. ` +
      `${rede.artigo} ${rede.nome} serve quem já conhece a clínica; ` +
      'o site serve quem está procurando um dentista agora e não sabe o nome de vocês.'
  }

  const fecho = lead.demoUrl
    ? 'Fiz um modelo da página de vocês pra mostrar a diferença. ' +
      sortear(
        [
          'Quer ver? Mando o link em um minuto.',
          'Posso mandar o link aqui pra você ver?',
          'Quer dar uma olhada? Mando o link agora.',
        ],
        random
      )
    : 'Posso montar um modelo da página de vocês e te mostrar ainda hoje, sem compromisso. ' +
      sortear(['Quer que eu faça?', 'Quer que eu monte?', 'Faço e te mando?'], random)

  return `${saudacao(agora, random)}! ${ASSINATURA}\n\n${corpo}\n\n${fecho}`
}

/**
 * URL do wa.me com o texto já digitado. Retorna `null` se o telefone não for celular.
 * Textos com 2000 caracteres ou mais são truncados (`truncado: true`).
 */
export function linkWhatsApp(
  telefone: string | undefined,
  texto: string
): { url: string; truncado: boolean } | null {
  const { tipo, e164 } = normalizarTelefone(telefone)
  if (tipo !== 'movel' || !e164) return null
  const truncado = texto.length >= LIMITE_TEXTO
  const final = truncado ? texto.slice(0, LIMITE_TEXTO - 1) : texto
  return { url: `https://wa.me/${e164}?text=${encodeURIComponent(final)}`, truncado }
}
