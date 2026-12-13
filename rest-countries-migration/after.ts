import type { CountryRecord } from './types.ts'

const ONDE_BASE_URL = 'https://api.onde.earth'

export type ListCountriesOptions = {
  readonly languages?: string
  readonly etag?: string
  readonly baseUrl?: string
}

export type ListCountriesResult = {
  readonly countries: readonly CountryRecord[]
  readonly etag: string | null
  readonly notModified: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is string => typeof item === 'string' && item.trim() !== ''
  )
}

export function normalizeOndeFeature(feature: unknown): CountryRecord {
  if (!isRecord(feature) || !isRecord(feature.properties)) {
    throw new Error('Unexpected Onde Country feature shape.')
  }
  const props = feature.properties
  const code = asString(props.code)
  const alpha3Code = asString(props.alpha3Code)
  const name = asString(props.name)
  const flag = isRecord(props.flag) ? props.flag : null
  const flagSvg = flag !== null ? asString(flag.svg) : null
  const flagPng = flag !== null ? asString(flag.png) : null

  if (
    code === null ||
    alpha3Code === null ||
    name === null ||
    flagSvg === null ||
    flagPng === null
  ) {
    throw new Error('Onde Country feature is missing required fields.')
  }

  const capital = isRecord(props.capital) ? asString(props.capital.name) : null
  const postalRaw = isRecord(props.postalCode) ? props.postalCode : null
  const postalFormat = postalRaw !== null ? asString(postalRaw.format) : null
  const postalPattern = postalRaw !== null ? asString(postalRaw.pattern) : null

  return {
    code,
    alpha3Code,
    numericCode: asString(props.numericCode),
    name,
    continentCode: asString(props.continentCode),
    flagEmoji: flag !== null ? (asString(flag.emoji) ?? '') : '',
    flagSvg,
    flagPng,
    callingCode: asString(props.callingCode),
    currencyCode: asString(props.currencyCode),
    capital,
    timeZones: asStringArray(props.timeZones),
    postalCode:
      postalFormat !== null && postalPattern !== null
        ? { format: postalFormat, pattern: postalPattern }
        : null
  }
}

function parseFeatureCollection(body: unknown): CountryRecord[] {
  if (!isRecord(body) || !Array.isArray(body.features)) {
    throw new Error('Unexpected Onde Country API response shape.')
  }
  return body.features.map(normalizeOndeFeature)
}

async function readErrorMessage(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null)
  if (isRecord(body)) {
    const detail = asString(body.detail)
    if (detail !== null) return detail
  }
  return `Onde API request failed with HTTP ${response.status}.`
}

export async function listCountries(
  apiKey: string,
  options: ListCountriesOptions = {}
): Promise<ListCountriesResult> {
  const url = new URL('/v1/countries', options.baseUrl ?? ONDE_BASE_URL)
  if (options.languages !== undefined) {
    url.searchParams.set('languages', options.languages)
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/geo+json'
  }
  if (options.etag !== undefined) {
    headers['If-None-Match'] = options.etag
  }

  const response = await fetch(url, { headers })
  const etag = response.headers.get('ETag')
  if (response.status === 304) {
    return { countries: [], etag, notModified: true }
  }
  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }
  return {
    countries: parseFeatureCollection(await response.json()),
    etag,
    notModified: false
  }
}

export async function getCountryByCode(
  code: string,
  apiKey: string,
  baseUrl = ONDE_BASE_URL
): Promise<CountryRecord | null> {
  const url = new URL(`/v1/countries/${encodeURIComponent(code)}`, baseUrl)
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/geo+json'
    }
  })
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }
  const countries = parseFeatureCollection(await response.json())
  return countries[0] ?? null
}

export async function searchCountries(
  query: string,
  apiKey: string,
  baseUrl = ONDE_BASE_URL
): Promise<CountryRecord[]> {
  const url = new URL('/v1/countries/search', baseUrl)
  url.searchParams.set('q', query)
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/geo+json'
    }
  })
  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }
  return parseFeatureCollection(await response.json())
}

export function filterByContinent(
  countries: readonly CountryRecord[],
  continentCode: string
): CountryRecord[] {
  const target = continentCode.toUpperCase()
  return countries.filter((country) => country.continentCode === target)
}

export function filterByCurrency(
  countries: readonly CountryRecord[],
  currencyCode: string
): CountryRecord[] {
  const target = currencyCode.toUpperCase()
  return countries.filter((country) => country.currencyCode === target)
}

async function main(): Promise<void> {
  const apiKey = process.env.ONDE_KEY
  if (apiKey === undefined || apiKey.trim() === '') {
    throw new Error('Set ONDE_KEY to a secret key from https://onde.earth/dashboard/keys.')
  }

  const { countries, etag } = await listCountries(apiKey)
  const europeanCountries = filterByContinent(countries, 'EU')
  const euroCountries = filterByCurrency(countries, 'EUR')
  const germany = await getCountryByCode('DEU', apiKey)
  const searchMatches = await searchCountries('Holland', apiKey)

  console.log(`Loaded ${countries.length} countries (ETag: ${etag ?? 'none'})`)
  console.log(`Europe (EU): ${europeanCountries.length} countries`)
  console.log(`Euro (EUR): ${euroCountries.length} countries`)
  console.log(
    `Lookup "DEU": ${germany?.name ?? 'not found'} (${germany?.callingCode ?? 'n/a'}, ${germany?.timeZones[0] ?? 'n/a'})`
  )
  console.log(
    `Search "Holland": ${searchMatches[0]?.name ?? 'not found'} (${searchMatches[0]?.code ?? 'n/a'})`
  )
}

if (import.meta.main) {
  await main()
}
