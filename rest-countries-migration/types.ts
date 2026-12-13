export type PostalCodeRule = {
  readonly format: string
  readonly pattern: string
}

export type CountryRecord = {
  readonly code: string
  readonly alpha3Code: string
  readonly numericCode: string | null
  readonly name: string
  readonly continentCode: string | null
  readonly flagEmoji: string
  readonly flagSvg: string
  readonly flagPng: string
  readonly callingCode: string | null
  readonly currencyCode: string | null
  readonly capital: string | null
  readonly timeZones: readonly string[]
  readonly postalCode: PostalCodeRule | null
}
