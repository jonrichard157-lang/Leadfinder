import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { searchLocalPlaces } from './search'
import type { SearchFilters } from '@/types'

const baseFilters: SearchFilters = {
  location: 'Curitiba, PR',
  category: 'Padaria',
  radiusKm: 5,
  onlyWithoutWebsite: true,
  minRating: 0,
  minReviews: 0,
}

function place(id: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    displayName: { text: `Empresa ${id}` },
    formattedAddress: 'Rua X, 1',
    location: { latitude: -25.43, longitude: -49.27 },
    nationalPhoneNumber: '(41) 99999-0000',
    rating: 4.5,
    userRatingCount: 30,
    ...extra,
  }
}

function googleResponse(places: unknown[], nextPageToken?: string) {
  return new Response(JSON.stringify({ places, nextPageToken }), { status: 200 })
}

describe('searchLocalPlaces (Google Places simulado)', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.stubEnv('GOOGLE_PLACES_API_KEY', 'test-key')
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    fetchMock.mockReset()
  })

  it('trata Instagram e WhatsApp como "sem site" e descarta quem tem site próprio', async () => {
    fetchMock.mockResolvedValueOnce(
      googleResponse([
        place('a', { websiteUri: 'https://instagram.com/padaria' }),
        place('b', { websiteUri: 'https://wa.me/5541999990000' }),
        place('c', { websiteUri: 'https://padariac.com.br' }),
      ])
    )
    fetchMock.mockImplementation(async () => googleResponse([]))

    const leads = await searchLocalPlaces(baseFilters)
    expect(leads.map((l) => l.id)).toEqual(['gp_a', 'gp_b'])
    expect(leads.every((l) => !l.hasWebsite)).toBe(true)
    expect(leads[0]).toMatchObject({ city: 'Curitiba', state: 'PR', source: 'google_places' })
  })

  it('descarta empresas sem telefone nem link e aplica nota/avaliações mínimas', async () => {
    fetchMock.mockResolvedValueOnce(
      googleResponse([
        place('semContato', { nationalPhoneNumber: undefined }),
        place('notaBaixa', { rating: 3.9 }),
        place('ok', { rating: 4.6, userRatingCount: 80 }),
      ])
    )
    fetchMock.mockImplementation(async () => googleResponse([]))

    const leads = await searchLocalPlaces({ ...baseFilters, minRating: 4, minReviews: 50 })
    expect(leads.map((l) => l.id)).toEqual(['gp_ok'])
  })

  it('nunca passa de 6 requisições ao Google por busca', async () => {
    let n = 0
    fetchMock.mockImplementation(async () =>
      googleResponse([place(`x${n++}`, { websiteUri: 'https://site.com.br' })], 'next')
    )

    const leads = await searchLocalPlaces(baseFilters)
    expect(leads).toEqual([])
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })

  it('para ao atingir 20 resultados', async () => {
    fetchMock.mockResolvedValueOnce(googleResponse(Array.from({ length: 20 }, (_, i) => place(`p${i}`)), 'next'))

    const leads = await searchLocalPlaces(baseFilters)
    expect(leads).toHaveLength(20)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('envia a chave e o field mask no cabeçalho, não na URL', async () => {
    fetchMock.mockImplementation(async () => googleResponse([]))
    await searchLocalPlaces(baseFilters)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://places.googleapis.com/v1/places:searchText')
    expect(init.headers['X-Goog-Api-Key']).toBe('test-key')
    expect(init.headers['X-Goog-FieldMask']).toContain('places.websiteUri')
    expect(JSON.parse(init.body).textQuery).toBe('Padaria em Curitiba, PR')
  })

  it('lança erro amigável quando o Google falha', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock.mockImplementation(async () => new Response("quota", { status: 429 }))
    await expect(searchLocalPlaces(baseFilters)).rejects.toThrow('Não foi possível consultar o Google Places')
  })

  it('em produção, sem chave, a busca fica indisponível', async () => {
    vi.stubEnv('GOOGLE_PLACES_API_KEY', '')
    vi.stubEnv('NODE_ENV', 'production')
    await expect(searchLocalPlaces(baseFilters)).rejects.toThrow('Busca indisponível')
  })
})
