import { describe, expect, it } from 'vitest'
import {
  apresentacao,
  artigoDoNome,
  classificarSite,
  gerarMensagem,
  linkWhatsApp,
  nomeCurto,
  normalizarTelefone,
  perfilDoNicho,
} from './mensagem'
import { CATEGORIES } from '@/mocks/leads'

const manha = new Date(2026, 11, 9, 9, 0)
const tarde = new Date(2026, 11, 9, 15, 0)
const noite = new Date(2026, 11, 9, 20, 0)
const primeiro = () => 0
const ultimo = () => 0.999
const ana = { nome: 'Ana Souza' }

describe('normalizarTelefone', () => {
  it('reconhece celular em vários formatos', () => {
    for (const t of ['(41) 99999-0000', '41999990000', '+55 41 99999-0000', '5541999990000', '041999990000']) {
      expect(normalizarTelefone(t)).toEqual({ tipo: 'movel', e164: '5541999990000' })
    }
  })
  it('fixo e inválido não têm e164', () => {
    expect(normalizarTelefone('(41) 3333-0000')).toEqual({ tipo: 'fixo' })
    expect(normalizarTelefone('554133330000')).toEqual({ tipo: 'fixo' })
    expect(normalizarTelefone('41899990000')).toEqual({ tipo: 'invalido' })
    expect(normalizarTelefone('123')).toEqual({ tipo: 'invalido' })
    expect(normalizarTelefone(undefined)).toEqual({ tipo: 'invalido' })
  })
})

describe('classificarSite', () => {
  it('classifica nas três classes', () => {
    expect(classificarSite(undefined)).toBe('nenhum')
    expect(classificarSite('  ')).toBe('nenhum')
    expect(classificarSite('https://instagram.com/clinica')).toBe('rede_social')
    expect(classificarSite('https://www.doctoralia.com.br/x')).toBe('rede_social')
    expect(classificarSite('https://clinica.business.site')).toBe('rede_social')
    expect(classificarSite('https://clinicasorriso.com.br')).toBe('proprio')
  })
})

describe('nomeCurto', () => {
  it('corta no primeiro separador', () => {
    expect(nomeCurto('Clínica Sorriso - Dentista em Curitiba')).toBe('Clínica Sorriso')
    expect(nomeCurto('Odonto Vida | Implantes / Ortodontia')).toBe('Odonto Vida')
    expect(nomeCurto('Consultório Ana – Centro')).toBe('Consultório Ana')
  })
  it('trunca em palavra inteira acima de 45 caracteres', () => {
    const r = nomeCurto('Clínica Odontológica Especializada em Implantes Dentários Avançados')
    expect(r).toBe('Clínica Odontológica Especializada em')
    expect(r.length).toBeLessThanOrEqual(45)
  })
})

describe('gerarMensagem', () => {
  const base = { name: 'Clínica Sorriso - Dentista', city: 'Curitiba', category: 'Clínica Odontológica' }

  it('não gera para site próprio', () => {
    expect(gerarMensagem({ ...base, website: 'https://sorriso.com.br' }, ana)).toBeNull()
  })

  it('sem site, sem demo', () => {
    expect(gerarMensagem(base, ana, manha, primeiro)).toBe(
      'Bom dia! Me chamo Ana Souza e trabalho com criação de sites.\n\n' +
        'Pesquisei "dentista em Curitiba" no Google e a Clínica Sorriso aparece no mapa, mas sem site. ' +
        'Quem clica não encontra os tratamentos, a equipe nem os convênios aceitos.\n\n' +
        'Posso montar um modelo da página de vocês e te mostrar ainda hoje, sem compromisso. Quer que eu faça?'
    )
  })

  it('rede social usa o nome real da rede', () => {
    const msg = gerarMensagem({ ...base, website: 'https://facebook.com/sorriso', demoUrl: 'x' }, ana, noite, ultimo)!
    expect(msg.startsWith('Olá, boa noite!')).toBe(true)
    expect(msg).toContain('no Google e a Clínica Sorriso está no mapa, tem Facebook, mas não tem site próprio. O Facebook serve')
    expect(msg).toContain('Quer dar uma olhada? Mando o link agora.')
  })

  it('saudação segue a hora', () => {
    expect(gerarMensagem(base, ana, tarde, primeiro)!.startsWith('Boa tarde!')).toBe(true)
  })

  it('adapta o texto ao nicho', () => {
    const barbearia = gerarMensagem({ name: 'Barbearia do Zé', city: 'Londrina', category: 'Barbearia' }, ana, manha, primeiro)!
    expect(barbearia).toContain('"barbearia em Londrina"')
    expect(barbearia).toContain('os serviços, os preços nem como agendar um horário')
    expect(barbearia).not.toMatch(/dentista|convênios/)

    const oficina = gerarMensagem(
      { name: 'Auto Center X', city: 'Curitiba', category: 'Oficina Mecânica', website: 'https://instagram.com/x' },
      ana,
      manha,
      primeiro
    )!
    expect(oficina).toContain('quem já conhece a oficina; o site serve quem está procurando uma oficina agora')
  })

  it('varia o texto entre chamadas', () => {
    const textos = new Set(Array.from({ length: 50 }, () => gerarMensagem(base, ana, manha)))
    expect(textos.size).toBeGreaterThan(1)
  })
})

describe('apresentacao', () => {
  it('usa os dados do assinante', () => {
    expect(apresentacao({ nome: ' Ana  Souza ', empresa: 'Studio Sol' })).toBe(
      'Me chamo Ana Souza, da Studio Sol, e trabalho com criação de sites.'
    )
  })
  it('não usa o começo do e-mail como nome', () => {
    expect(apresentacao({ nome: 'ana.souza12' })).toBe('Trabalho com criação de sites.')
    expect(apresentacao({})).toBe('Trabalho com criação de sites.')
    expect(apresentacao({ empresa: 'Studio Sol' })).toContain('Falo da Studio Sol')
  })
})

describe('linkWhatsApp', () => {
  it('monta a URL com texto codificado', () => {
    expect(linkWhatsApp('(41) 99999-0000', 'Olá! Tudo bem?')).toEqual({
      url: 'https://wa.me/5541999990000?text=Ol%C3%A1!%20Tudo%20bem%3F',
      truncado: false,
    })
  })
  it('não monta para fixo/inválido', () => {
    expect(linkWhatsApp('(41) 3333-0000', 'oi')).toBeNull()
    expect(linkWhatsApp(undefined, 'oi')).toBeNull()
  })
  it('trunca abaixo de 2000 caracteres', () => {
    const r = linkWhatsApp('41999990000', 'a'.repeat(2500))!
    expect(r.truncado).toBe(true)
    expect(decodeURIComponent(r.url.split('text=')[1]).length).toBe(1999)
  })
})

describe('perfilDoNicho', () => {
  it('reconhece todos os nichos da busca', () => {
    const esperado: Record<string, string> = {
      Confeitaria: 'confeitaria',
      'Clínica de Fisioterapia': 'fisioterapia',
      'Oficina Mecânica': 'oficina mecânica',
      'Estúdio de Pilates': 'pilates',
      'Escritório de Advocacia': 'advogado',
      'Pet Shop': 'pet shop',
      'Clínica Odontológica': 'dentista',
      Dentista: 'dentista',
      Barbearia: 'barbearia',
      'Estúdio de Yoga': 'yoga',
      'Construção Civil': 'construtora',
      Restaurante: 'restaurante',
      'Salão de Beleza': 'salão de beleza',
    }
    for (const [cat, busca] of Object.entries(esperado)) expect(perfilDoNicho(cat).busca).toBe(busca)
  })
  it('todo nicho da busca tem mensagem própria', () => {
    const genericos = CATEGORIES.filter((c) => c !== 'Todas as categorias').filter((c) =>
      perfilDoNicho(c).falta[0].includes('como entrar em contato')
    )
    expect(genericos).toEqual([])
  })
  it('casos que se confundem por palavra-chave', () => {
    expect(perfilDoNicho('Clínica Veterinária').busca).toBe('clínica veterinária')
    expect(perfilDoNicho('Estética Automotiva').busca).toBe('lava jato')
    expect(perfilDoNicho('Clínica Oftalmológica').busca).toBe('oftalmologista')
    expect(perfilDoNicho('Imobiliária').busca).toBe('imobiliária')
    expect(perfilDoNicho('Academia').busca).toBe('academia')
    expect(perfilDoNicho('Clínica de Estética').busca).toBe('clínica de estética')
  })
  it('categoria desconhecida usa a própria categoria', () => {
    expect(perfilDoNicho('Floricultura').busca).toBe('floricultura')
    expect(perfilDoNicho(undefined).busca).toBe('empresas')
  })
})

describe('artigoDoNome', () => {
  it('usa "o" para nomes masculinos e "a" no resto', () => {
    expect(artigoDoNome('Consultório Ana')).toBe('o')
    expect(artigoDoNome('Instituto Sorriso')).toBe('o')
    expect(artigoDoNome('Clínica Sorriso')).toBe('a')
    expect(artigoDoNome('Odonto Vida')).toBe('a')
  })
})
