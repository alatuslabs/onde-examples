import { afterEach, describe, expect, test } from 'bun:test'
import {
  filterByContinent,
  filterByCurrency,
  getCountryByCode,
  listCountries,
  normalizeOndeFeature,
  searchCountries
} from './after.ts'
import { normalizeRestCountry } from './before.ts'

const ORIGINAL_FETCH = globalThis.fetch

afterEach(() => {
  globalThis.fetch = ORIGINAL_FETCH
})

function stubFetch(
  handler: (url: URL, init?: RequestInit) => Response | Promise<Response>
): void {
  const mockFetch = async (
    input: string | URL | Request,
    init?: RequestInit
  ): Promise<Response> => {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url
    return handler(new URL(rawUrl), init)
  }
  globalThis.fetch = Object.assign(mockFetch, {
    preconnect: ORIGINAL_FETCH.preconnect
  })
}

const GERMANY_REST_COUNTRIES = {
  cca2: 'DE',
  cca3: 'DEU',
  ccn3: '276',
  name: { common: 'Germany', official: 'Federal Republic of Germany' },
  continents: ['Europe'],
  flag: '🇩🇪',
  flags: {
    svg: 'https://flags.onde.earth/4x3/de.svg',
    png: 'https://flags.onde.earth/4x3/w320/de.png'
  },
  idd: { root: '+4', suffixes: ['9'] },
  currencies: { EUR: { name: 'Euro', symbol: '€' } },
  capital: ['Berlin'],
  timezones: ['UTC+01:00'],
  postalCode: { format: '#####', regex: '^(?:\\d{5})$' }
}

const GERMANY_ONDE_FEATURE = {
  type: 'Feature',
  id: 'DE',
  geometry: null,
  properties: {
    code: 'DE',
    alpha3Code: 'DEU',
    numericCode: '276',
    name: 'Germany',
    continentCode: 'EU',
    flag: {
      emoji: '🇩🇪',
      svg: 'https://flags.onde.earth/4x3/de.svg',
      png: 'https://flags.onde.earth/4x3/w320/de.png'
    },
    callingCode: '+49',
    currencyCode: 'EUR',
    capital: { id: 'city_berlin', name: 'Berlin' },
    timeZones: ['Europe/Berlin', 'Europe/Busingen'],
    postalCode: { format: '#####', pattern: '^(?:\\d{5})$' }
  }
}

const UNITED_STATES_ONDE_FEATURE = {
  type: 'Feature',
  id: 'US',
  geometry: null,
  properties: {
    code: 'US',
    alpha3Code: 'USA',
    numericCode: '840',
    name: 'United States',
    continentCode: 'NA',
    flag: {
      emoji: '🇺🇸',
      svg: 'https://flags.onde.earth/4x3/us.svg',
      png: 'https://flags.onde.earth/4x3/w320/us.png'
    },
    callingCode: '+1',
    currencyCode: 'USD',
    capital: { id: 'city_dc', name: 'Washington' },
    timeZones: ['America/New_York'],
    postalCode: { format: '#####', pattern: '^(?:\\d{5})$' }
  }
}

describe('REST Countries to Onde field parity', () => {
  test('maps legacy v3.1 and Onde GeoJSON payloads into the same CountryRecord shape', () => {
    const legacy = normalizeRestCountry(GERMANY_REST_COUNTRIES)
    const migrated = normalizeOndeFeature(GERMANY_ONDE_FEATURE)

    expect(migrated).toEqual({
      ...legacy,
      timeZones: ['Europe/Berlin', 'Europe/Busingen']
    })
  })

  test('keeps NANP calling code at root "+1" when REST Countries lists multiple area-code suffixes', () => {
    const us = normalizeRestCountry({
      ...GERMANY_REST_COUNTRIES,
      cca2: 'US',
      cca3: 'USA',
      ccn3: '840',
      name: { common: 'United States' },
      continents: ['North America'],
      idd: { root: '+1', suffixes: ['201', '202', '212'] }
    })
    expect(us.callingCode).toBe('+1')
    expect(us.continentCode).toBe('NA')
  })
})

describe('Onde Country API client', () => {
  test('lists countries, sends ETag on revalidation, and filters by continent and currency', async () => {
    const requests: { url: URL; headers: Headers }[] = []
    let callCount = 0

    stubFetch((url, init) => {
      requests.push({ url, headers: new Headers(init?.headers) })
      callCount += 1
      if (callCount === 1) {
        return new Response(
          JSON.stringify({
            type: 'FeatureCollection',
            features: [GERMANY_ONDE_FEATURE, UNITED_STATES_ONDE_FEATURE]
          }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/geo+json',
              ETag: '"v2026-12-13"'
            }
          }
        )
      }
      return new Response(null, {
        status: 304,
        headers: { ETag: '"v2026-12-13"' }
      })
    })

    const first = await listCountries('onde_sk_test', { languages: 'en' })
    expect(first.notModified).toBe(false)
    expect(first.etag).toBe('"v2026-12-13"')
    expect(first.countries).toHaveLength(2)
    expect(requests[0]?.url.pathname).toBe('/v1/countries')
    expect(requests[0]?.url.searchParams.get('languages')).toBe('en')
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer onde_sk_test')

    expect(filterByContinent(first.countries, 'eu').map((c) => c.code)).toEqual([
      'DE'
    ])
    expect(filterByCurrency(first.countries, 'usd').map((c) => c.code)).toEqual([
      'US'
    ])

    const revalidated = await listCountries('onde_sk_test', {
      etag: first.etag ?? undefined
    })
    expect(revalidated).toEqual({
      countries: [],
      etag: '"v2026-12-13"',
      notModified: true
    })
    expect(requests[1]?.headers.get('If-None-Match')).toBe('"v2026-12-13"')
  })

  test('looks up a country by code, searches by name, and surfaces API error details', async () => {
    let step = 0
    const requests: URL[] = []

    stubFetch((url) => {
      requests.push(url)
      step += 1
      if (step === 1) {
        return new Response(
          JSON.stringify({
            type: 'FeatureCollection',
            features: [GERMANY_ONDE_FEATURE]
          }),
          { status: 200 }
        )
      }
      if (step === 2) {
        return new Response(JSON.stringify({ detail: 'Country not found.' }), {
          status: 404
        })
      }
      if (step === 3) {
        return new Response(
          JSON.stringify({
            type: 'FeatureCollection',
            features: [GERMANY_ONDE_FEATURE]
          }),
          { status: 200 }
        )
      }
      return new Response(JSON.stringify({ detail: 'Invalid API key.' }), {
        status: 401
      })
    })

    const germany = await getCountryByCode('DEU', 'onde_sk_test')
    expect(germany?.code).toBe('DE')
    expect(requests[0]?.pathname).toBe('/v1/countries/DEU')

    expect(await getCountryByCode('ZZ', 'onde_sk_test')).toBeNull()

    const results = await searchCountries('Alemania', 'onde_sk_test')
    expect(results.map((c) => c.code)).toEqual(['DE'])
    expect(requests[2]?.pathname).toBe('/v1/countries/search')
    expect(requests[2]?.searchParams.get('q')).toBe('Alemania')

    await expect(searchCountries('Germany', 'bad_key')).rejects.toThrow(
      'Invalid API key.'
    )
  })
})
