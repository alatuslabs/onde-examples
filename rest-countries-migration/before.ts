import type { CountryRecord } from './types.ts'

const REST_COUNTRIES_BASE_URL = 'https://restcountries.com/v3.1'

const CONTINENT_TO_CODE: Readonly<Record<string, string>> = {
  Africa: 'AF',
  Antarctica: 'AN',
  Asia: 'AS',
  Europe: 'EU',
  'North America': 'NA',
  Oceania: 'OC',
  'South America': 'SA'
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

function parseCallingCode(idd: unknown): string | null {
  if (!isRecord(idd)) return null
  const root = asString(idd.root)
  if (root === null) return null
  const suffixes = asStringArray(idd.suffixes)
  // REST Countries v3.1 splits calling codes into root + suffixes, where NANP
  // countries store area codes as multiple suffixes under "+1".
  if (suffixes.length === 1 && suffixes[0] !== undefined) {
    return `${root}${suffixes[0]}`
  }
  return root
}

export function normalizeRestCountry(raw: unknown): CountryRecord {
  if (!isRecord(raw)) {
    throw new Error('Unexpected REST Countries item shape.')
  }
  const code = asString(raw.cca2)
  const alpha3Code = asString(raw.cca3)
  const nameObj = isRecord(raw.name) ? raw.name : null
  const name = nameObj !== null ? asString(nameObj.common) : null
  const flags = isRecord(raw.flags) ? raw.flags : null
  const flagSvg = flags !== null ? asString(flags.svg) : null
  const flagPng = flags !== null ? asString(flags.png) : null

  if (
    code === null ||
    alpha3Code === null ||
    name === null ||
    flagSvg === null ||
    flagPng === null
  ) {
    throw new Error('REST Countries item is missing required fields.')
  }

  const continents = asStringArray(raw.continents)
  const firstContinent = continents[0]
  const continentCode =
    firstContinent !== undefined
      ? (CONTINENT_TO_CODE[firstContinent] ?? null)
      : null

  const currencies = isRecord(raw.currencies) ? Object.keys(raw.currencies) : []
  const capitals = asStringArray(raw.capital)
  const postalRaw = isRecord(raw.postalCode) ? raw.postalCode : null
  const postalFormat = postalRaw !== null ? asString(postalRaw.format) : null
  const postalRegex = postalRaw !== null ? asString(postalRaw.regex) : null

  return {
    code,
    alpha3Code,
    numericCode: asString(raw.ccn3),
    name,
    continentCode,
    flagEmoji: asString(raw.flag) ?? '',
    flagSvg,
    flagPng,
    callingCode: parseCallingCode(raw.idd),
    currencyCode: currencies[0] ?? null,
    capital: capitals[0] ?? null,
    timeZones: asStringArray(raw.timezones),
    postalCode:
      postalFormat !== null && postalRegex !== null
        ? { format: postalFormat, pattern: postalRegex }
        : null
  }
}

async function fetchRestCountries(path: string): Promise<CountryRecord[]> {
  const response = await fetch(`${REST_COUNTRIES_BASE_URL}${path}`)
  if (!response.ok) {
    throw new Error(`REST Countries request failed with HTTP ${response.status}.`)
  }
  const body: unknown = await response.json()
  if (!Array.isArray(body)) {
    throw new Error('Unexpected REST Countries response shape.')
  }
  return body.map(normalizeRestCountry)
}

export async function listCountriesLegacy(): Promise<CountryRecord[]> {
  return fetchRestCountries(
    '/all?fields=cca2,cca3,ccn3,name,continents,flag,flags,idd,currencies,capital,timezones,postalCode'
  )
}

export async function getCountryByCodeLegacy(
  code: string
): Promise<CountryRecord | null> {
  const response = await fetch(
    `${REST_COUNTRIES_BASE_URL}/alpha/${encodeURIComponent(code)}`
  )
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`REST Countries request failed with HTTP ${response.status}.`)
  }
  const body: unknown = await response.json()
  if (!Array.isArray(body) || body.length === 0) return null
  return normalizeRestCountry(body[0])
}

export async function searchCountriesLegacy(
  query: string
): Promise<CountryRecord[]> {
  return fetchRestCountries(`/name/${encodeURIComponent(query)}`)
}
