import type { Lead } from '@/types'

// Mensagem de primeiro contato + link do WhatsApp com o texto já digitado.
// Nada aqui envia mensagem: o botão só abre a conversa, quem aperta enviar é o usuário.

export type TipoTelefone = 'movel' | 'fixo' | 'invalido'
export type ClasseSite = 'nenhum' | 'rede_social' | 'proprio'

/** Lead com o campo opcional de demo (ainda não existe no banco). */
export type LeadMensagem = Pick<Lead, 'name' | 'city' | 'website'> & {
  category?: string | null
  demoUrl?: string
}

type Random = () => number

export const LIMITE_TEXTO = 2000

/** Quem envia: o assinante logado, nunca um nome fixo. */
export interface Remetente {
  nome?: string | null
  empresa?: string | null
}

/**
 * Apresentação do assinante. Sem nome no cadastro, o perfil guarda o começo do e-mail
 * ("joao123"): nomes com número, @, ponto ou _ são ignorados para não ir parar na mensagem.
 */
export function apresentacao({ nome, empresa }: Remetente): string {
  const n = (nome ?? '').replace(/\s+/g, ' ').trim()
  const e = (empresa ?? '').replace(/\s+/g, ' ').trim()
  const nomeValido = n && !/[\d@._]/.test(n)
  if (nomeValido) return `Me chamo ${n}${e ? `, da ${e},` : ''} e trabalho com criação de sites.`
  return e ? `Falo da ${e}, trabalhamos com criação de sites.` : 'Trabalho com criação de sites.'
}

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

/** "o" ou "a" antes do nome do negócio. Na dúvida, "a" (de "a empresa"). */
export function artigoDoNome(nome: string): 'o' | 'a' {
  const primeira = nome.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  return MASCULINOS.includes(primeira) ? 'o' : 'a'
}

/** Textos que mudam conforme o nicho do lead. */
export interface PerfilNicho {
  /** O que o cliente digita no Google, sem a cidade. */
  busca: string
  /** O que quem clica não encontra (três variações). */
  falta: readonly [string, string, string]
  /** "quem está procurando ___ agora". */
  procura: string
  /** "serve quem já conhece ___". */
  local: string
}

function perfil(
  busca: string,
  itens: string,
  procura: string,
  local: string
): PerfilNicho {
  return {
    busca,
    falta: [
      `Quem clica não encontra ${itens}.`,
      `Quem clica não acha ${itens}.`,
      `Quem chega ali não vê ${itens}.`,
    ],
    procura,
    local,
  }
}

// Ordem importa: o primeiro grupo com palavra-chave contida na categoria vence.
const NICHOS: { chaves: string[]; perfil: PerfilNicho }[] = [
  // Saúde: os mais específicos vêm antes do grupo genérico de clínicas.
  {
    chaves: ['odonto', 'dentist', 'dental', 'ortodont', 'implante'],
    perfil: perfil('dentista', 'os tratamentos, a equipe nem os convênios aceitos', 'um dentista', 'a clínica'),
  },
  {
    chaves: ['oftalmo', 'olhos', 'oculista'],
    perfil: perfil('oftalmologista', 'os exames, os médicos nem os convênios aceitos', 'um oftalmologista', 'a clínica'),
  },
  {
    chaves: ['dermato'],
    perfil: perfil('dermatologista', 'os tratamentos, os médicos nem os convênios aceitos', 'um dermatologista', 'a clínica'),
  },
  {
    chaves: ['ortoped'],
    perfil: perfil('ortopedista', 'as especialidades, os médicos nem os convênios aceitos', 'um ortopedista', 'a clínica'),
  },
  {
    chaves: ['fisioterap', 'quiroprax', 'osteopat'],
    perfil: perfil('fisioterapia', 'os tratamentos, os profissionais nem os convênios aceitos', 'fisioterapia', 'a clínica'),
  },
  {
    chaves: ['psicólog', 'psicolog', 'psicoterap'],
    perfil: perfil('psicólogo', 'as abordagens, os valores nem como agendar uma sessão', 'um psicólogo', 'o consultório'),
  },
  {
    chaves: ['nutricion', 'nutrólog', 'nutrolog'],
    perfil: perfil('nutricionista', 'os atendimentos, os valores nem como agendar uma consulta', 'um nutricionista', 'o consultório'),
  },
  {
    chaves: ['fonoaudi'],
    perfil: perfil('fonoaudiólogo', 'os atendimentos, os convênios nem como agendar uma avaliação', 'um fonoaudiólogo', 'a clínica'),
  },
  {
    chaves: ['veterin'],
    perfil: perfil('clínica veterinária', 'os serviços, o horário de atendimento nem como agendar uma consulta', 'um veterinário', 'a clínica'),
  },
  // Antes de "estética": "estética automotiva" é lava-rápido.
  {
    chaves: ['lava jato', 'lava-jato', 'lava rápido', 'lava-rápido', 'estética automotiva', 'estetica automotiva'],
    perfil: perfil('lava jato', 'os serviços, os preços nem como agendar uma lavagem', 'onde lavar o carro', 'o lava jato'),
  },
  {
    chaves: ['cirurgia plástica', 'cirurgia plastica', 'cirurgião plástico', 'cirurgiao plastico'],
    perfil: perfil('cirurgião plástico', 'os procedimentos, os resultados nem como agendar uma avaliação', 'um cirurgião plástico', 'a clínica'),
  },
  {
    chaves: ['estética', 'estetica', 'depila', 'harmoniza', 'botox', 'laser'],
    perfil: perfil('clínica de estética', 'os procedimentos, os resultados nem os valores', 'um procedimento estético', 'a clínica'),
  },
  {
    chaves: ['médic', 'medic', 'clínica', 'clinica', 'consultório', 'consultorio', 'saúde', 'saude', 'terapia'],
    perfil: perfil('clínica', 'as especialidades, os profissionais nem os convênios aceitos', 'atendimento', 'a clínica'),
  },
  {
    chaves: ['ótica', 'otica'],
    perfil: perfil('ótica', 'os modelos, as marcas nem os preços', 'uma ótica', 'a loja'),
  },
  // Corpo e bem-estar
  {
    chaves: ['pilates'],
    perfil: perfil('pilates', 'as modalidades, os horários nem os planos', 'um estúdio de pilates', 'o estúdio'),
  },
  {
    chaves: ['yoga', 'ioga'],
    perfil: perfil('yoga', 'as aulas, os horários nem os planos', 'aulas de yoga', 'o estúdio'),
  },
  {
    chaves: ['academia', 'crossfit', 'fitness', 'muscula', 'personal'],
    perfil: perfil('academia', 'as modalidades, os horários nem os planos', 'uma academia', 'a academia'),
  },
  {
    chaves: ['tatua', 'tattoo'],
    perfil: perfil('estúdio de tatuagem', 'os trabalhos, os tatuadores nem como pedir um orçamento', 'um tatuador', 'o estúdio'),
  },
  // Serviços profissionais
  {
    chaves: ['advoca', 'advogad', 'jurídic', 'juridic'],
    perfil: perfil('advogado', 'as áreas de atuação, a equipe nem como agendar uma consulta', 'um advogado', 'o escritório'),
  },
  {
    chaves: ['contab', 'contador'],
    perfil: perfil('contador', 'os serviços, a equipe nem como pedir um orçamento', 'um contador', 'o escritório'),
  },
  {
    chaves: ['imobili'],
    perfil: perfil('imobiliária', 'os imóveis disponíveis, os corretores nem como agendar uma visita', 'um imóvel', 'a imobiliária'),
  },
  {
    chaves: ['seguro'],
    perfil: perfil('corretora de seguros', 'os seguros oferecidos, as seguradoras nem como pedir uma cotação', 'um seguro', 'a corretora'),
  },
  {
    chaves: ['arquitet', 'design de interiores'],
    perfil: perfil('arquiteto', 'os projetos já feitos, os serviços nem como pedir um orçamento', 'um arquiteto', 'o escritório'),
  },
  {
    chaves: ['fotógraf', 'fotograf'],
    perfil: perfil('fotógrafo', 'os trabalhos, os pacotes nem como pedir um orçamento', 'um fotógrafo', 'o estúdio'),
  },
  // Educação
  {
    chaves: ['autoescola', 'auto escola', 'cfc'],
    perfil: perfil('autoescola', 'as categorias, os pacotes nem como fazer a matrícula', 'uma autoescola', 'a autoescola'),
  },
  {
    chaves: ['idioma', 'inglês', 'ingles', 'espanhol'],
    perfil: perfil('escola de inglês', 'os cursos, os horários nem como fazer a matrícula', 'um curso de idiomas', 'a escola'),
  },
  {
    chaves: ['escola infantil', 'educação infantil', 'educacao infantil', 'berçário', 'bercario', 'creche'],
    perfil: perfil('escola infantil', 'a estrutura, a proposta pedagógica nem como agendar uma visita', 'uma escola para o filho', 'a escola'),
  },
  // Pets
  {
    chaves: ['pet', 'banho e tosa', 'animal'],
    perfil: perfil('pet shop', 'os serviços, os preços de banho e tosa nem como agendar', 'um pet shop', 'a loja'),
  },
  // Beleza
  {
    chaves: ['barbear', 'barber'],
    perfil: perfil('barbearia', 'os serviços, os preços nem como agendar um horário', 'uma barbearia', 'a barbearia'),
  },
  {
    chaves: ['salão', 'salao', 'cabeleire', 'beleza', 'manicure', 'unha', 'sobrancelha', 'cílios', 'cilios'],
    perfil: perfil('salão de beleza', 'os serviços, os preços nem como agendar um horário', 'um salão', 'o salão'),
  },
  // Automotivo
  {
    chaves: ['oficina', 'mecânic', 'mecanic', 'auto center', 'funilaria', 'automotiv', 'borracharia'],
    perfil: perfil('oficina mecânica', 'os serviços, as marcas atendidas nem como pedir um orçamento', 'uma oficina', 'a oficina'),
  },
  // Casa e obra
  {
    chaves: ['solar', 'fotovolt'],
    perfil: perfil('energia solar', 'os projetos instalados, a economia na conta nem como pedir um orçamento', 'energia solar', 'a empresa'),
  },
  {
    chaves: ['planejad', 'marcenaria', 'marceneiro'],
    perfil: perfil('móveis planejados', 'os projetos já feitos, os acabamentos nem como pedir um orçamento', 'móveis planejados', 'a empresa'),
  },
  {
    chaves: ['marmor', 'granito'],
    perfil: perfil('marmoraria', 'os materiais, os trabalhos já feitos nem como pedir um orçamento', 'uma marmoraria', 'a marmoraria'),
  },
  {
    chaves: ['vidraç', 'vidrac', 'vidro'],
    perfil: perfil('vidraçaria', 'os serviços, os trabalhos já feitos nem como pedir um orçamento', 'uma vidraçaria', 'a vidraçaria'),
  },
  {
    chaves: ['serralh'],
    perfil: perfil('serralheria', 'os serviços, os trabalhos já feitos nem como pedir um orçamento', 'uma serralheria', 'a serralheria'),
  },
  {
    chaves: ['dedetiz', 'pragas'],
    perfil: perfil('dedetizadora', 'os serviços, as pragas tratadas nem como pedir um orçamento', 'uma dedetizadora', 'a empresa'),
  },
  {
    chaves: ['desentup'],
    perfil: perfil('desentupidora', 'os serviços, a área atendida nem como chamar com urgência', 'uma desentupidora', 'a empresa'),
  },
  {
    chaves: ['chaveiro'],
    perfil: perfil('chaveiro', 'os serviços, a área atendida nem como chamar com urgência', 'um chaveiro', 'o chaveiro'),
  },
  {
    chaves: ['assistência técnica', 'assistencia tecnica', 'conserto', 'celular', 'informática', 'informatica'],
    perfil: perfil('assistência técnica', 'os serviços, as marcas atendidas nem como pedir um orçamento', 'uma assistência técnica', 'a loja'),
  },
  {
    chaves: ['constru', 'reforma', 'engenharia', 'empreiteir', 'pedreiro'],
    perfil: perfil('construtora', 'as obras já feitas, os serviços nem como pedir um orçamento', 'quem faça a obra', 'a empresa'),
  },
  // Eventos e hospedagem
  {
    chaves: ['buffet', 'festa', 'eventos'],
    perfil: perfil('buffet', 'os cardápios, os espaços nem como pedir um orçamento', 'um buffet', 'o buffet'),
  },
  {
    chaves: ['hotel', 'pousada', 'hostel'],
    perfil: perfil('pousada', 'os quartos, as fotos nem como fazer uma reserva', 'onde se hospedar', 'a pousada'),
  },
  // Alimentação
  {
    chaves: ['confeitar', 'doceria', 'bolo', 'padaria', 'panificadora', 'café', 'cafeteria'],
    perfil: perfil('confeitaria', 'o cardápio, os preços nem como fazer uma encomenda', 'uma confeitaria', 'a loja'),
  },
  {
    chaves: ['restaurante', 'pizzaria', 'lanchonete', 'hamburgu', 'churrascaria', 'sushi', 'comida', 'bar'],
    perfil: perfil('restaurante', 'o cardápio, os preços nem como pedir', 'onde comer', 'o restaurante'),
  },
]

/** Perfil do nicho a partir da categoria. Categoria desconhecida usa a própria categoria na busca. */
export function perfilDoNicho(categoria?: string | null): PerfilNicho {
  const cat = (categoria ?? '').trim().toLowerCase()
  const achado = cat ? NICHOS.find((n) => n.chaves.some((c) => cat.includes(c))) : undefined
  if (achado) return achado.perfil
  const generico = cat && cat !== 'geral' && cat !== 'serviços' && cat !== 'todas as categorias'
  return perfil(
    generico ? cat : 'empresas',
    'os serviços, os horários nem como entrar em contato',
    generico ? `${cat}` : 'esse serviço',
    'a empresa'
  )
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
  remetente: Remetente,
  agora: Date = new Date(),
  random: Random = Math.random
): string | null {
  const classe = classificarSite(lead.website)
  if (classe === 'proprio') return null

  const cidade = lead.city
  const clinica = nomeCurto(lead.name)
  const comArtigo = `${artigoDoNome(clinica)} ${clinica}`
  const nicho = perfilDoNicho(lead.category)
  const abertura = sortear(
    [
      `Pesquisei "${nicho.busca} em ${cidade}" no Google e ${comArtigo} aparece no mapa`,
      `Procurei "${nicho.busca} em ${cidade}" no Google e ${comArtigo} aparece no mapa`,
      `Fiz uma busca por "${nicho.busca} em ${cidade}" no Google e ${comArtigo} está no mapa`,
    ],
    random
  )

  let corpo: string
  if (classe === 'nenhum') {
    corpo =
      `${abertura}, mas sem site. ` +
      sortear(
        nicho.falta,
        random
      )
  } else {
    const rede = redeDoSite(lead.website!)!
    corpo =
      `${abertura}, tem ${rede.nome}, mas não tem site próprio. ` +
      `${rede.artigo} ${rede.nome} serve quem já conhece ${nicho.local}; ` +
      `o site serve quem está procurando ${nicho.procura} agora e não sabe o nome de vocês.`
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

  return `${saudacao(agora, random)}! ${apresentacao(remetente)}\n\n${corpo}\n\n${fecho}`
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
