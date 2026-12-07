"use client"

import { useEffect, useState } from "react"

const API_URL = "https://api.onde.earth/v1"
const MINIMUM_QUERY_LENGTH = 2
const INPUT_DELAY_MS = 150

type Country = {
  code: string
  name: string
  flag: { svg: string }
  postalCode: { format: string; pattern: string } | null
}

type Region = {
  id: string
  isoCode: string | null
  name: string
}

type City = {
  name: string
  region: { id: string; name: string } | null
  country: { code: string; name: string }
  timeZone: string
}

type Feature<T> = {
  id: string
  geometry: { coordinates: [number, number] } | null
  properties: T
}

async function requestOnde<T>(
  path: string,
  params: Record<string, string> = {},
  signal?: AbortSignal
): Promise<Feature<T>[]> {
  const url = new URL(`${API_URL}/${path}`)
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value)
  }
  url.searchParams.set("key", process.env.NEXT_PUBLIC_ONDE_KEY ?? "")
  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  const body = (await response.json()) as { features: Feature<T>[] }
  return body.features
}

function isPostalCodeValid(
  value: string,
  postalCode: { pattern: string }
): boolean {
  return new RegExp(postalCode.pattern, "i").test(value.trim())
}

export function LocationFields() {
  const [countries, setCountries] = useState<Country[]>([])
  const [countryCode, setCountryCode] = useState("")
  const [regionState, setRegionState] = useState<{
    countryCode: string
    items: Region[]
  }>({ countryCode: "", items: [] })
  const [regionId, setRegionId] = useState("")
  const [cityQuery, setCityQuery] = useState("")
  const [selectedCity, setSelectedCity] = useState<Feature<City> | null>(null)
  const [cityResult, setCityResult] = useState<{
    key: string
    items: Feature<City>[]
  }>({ key: "", items: [] })
  const [postalCode, setPostalCode] = useState("")

  const selectedCountry =
    countries.find((country) => country.code === countryCode) ?? null
  const regions =
    regionState.countryCode === countryCode ? regionState.items : []
  const loadingRegions =
    countryCode !== "" && regionState.countryCode !== countryCode

  const trimmedCity = cityQuery.trim()
  const searchingCities =
    selectedCity === null && trimmedCity.length >= MINIMUM_QUERY_LENGTH
  const cityKey = `${countryCode}|${regionId}|${trimmedCity}`
  const citySuggestions =
    searchingCities && cityResult.key === cityKey ? cityResult.items : []
  const loadingCities = searchingCities && cityResult.key !== cityKey

  const showPostalCode =
    selectedCountry !== null && selectedCountry.postalCode !== null
  const postalCodeInvalid =
    showPostalCode &&
    postalCode.trim().length > 0 &&
    selectedCountry.postalCode !== null &&
    !isPostalCodeValid(postalCode, selectedCountry.postalCode)

  useEffect(() => {
    const controller = new AbortController()
    requestOnde<Country>("countries", {}, controller.signal)
      .then((found) => {
        const collator = new Intl.Collator(navigator.language)
        setCountries(
          found
            .map((feature) => feature.properties)
            .toSorted((first, second) =>
              collator.compare(first.name, second.name)
            )
        )
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!countryCode) {
      return
    }
    const controller = new AbortController()
    requestOnde<Region>(
      `countries/${countryCode}/regions`,
      {},
      controller.signal
    )
      .then((found) =>
        setRegionState({
          countryCode,
          items: found.map((feature) => feature.properties),
        })
      )
      .catch(() => {
        if (!controller.signal.aborted) {
          setRegionState({ countryCode, items: [] })
        }
      })
    return () => controller.abort()
  }, [countryCode])

  useEffect(() => {
    if (selectedCity !== null || trimmedCity.length < MINIMUM_QUERY_LENGTH) {
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      const params: Record<string, string> = { q: trimmedCity }
      if (countryCode) {
        params.country = countryCode
      }
      if (regionId) {
        params.region = regionId
      }
      try {
        const items = await requestOnde<City>(
          "cities/autocomplete",
          params,
          controller.signal
        )
        setCityResult({ key: cityKey, items })
      } catch {
        if (!controller.signal.aborted) {
          setCityResult({ key: cityKey, items: [] })
        }
      }
    }, INPUT_DELAY_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [cityKey, countryCode, regionId, selectedCity, trimmedCity])

  function handleCountryChange(nextCode: string) {
    setCountryCode(nextCode)
    setRegionId("")
    setSelectedCity(null)
    setCityQuery("")
    setPostalCode("")
  }

  function handleRegionChange(nextRegionId: string) {
    setRegionId(nextRegionId)
    setSelectedCity(null)
    setCityQuery("")
  }

  function handleCityInputChange(next: string) {
    setCityQuery(next)
    setSelectedCity(null)
  }

  function handleSelectCity(city: Feature<City>) {
    setSelectedCity(city)
    setCityQuery(city.properties.name)
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="country" className="text-sm font-medium">
          Country
        </label>
        <div className="flex items-center gap-2">
          {selectedCountry && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selectedCountry.flag.svg}
              alt=""
              width={24}
              height={18}
              className="shrink-0 rounded-[2px] border border-neutral-200"
            />
          )}
          <select
            id="country"
            name="country"
            value={countryCode}
            onChange={(event) => handleCountryChange(event.target.value)}
            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Select a country</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="region" className="text-sm font-medium">
          State or region
        </label>
        <select
          id="region"
          name="region"
          value={regionId}
          disabled={!countryCode || loadingRegions || regions.length === 0}
          onChange={(event) => handleRegionChange(event.target.value)}
          className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
        >
          <option value="">
            {loadingRegions
              ? "Loading regions..."
              : countryCode && regions.length === 0
                ? "No regions for this country"
                : "All states or regions"}
          </option>
          {regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.name}
            </option>
          ))}
        </select>
      </div>

      <div className="relative flex flex-col gap-1.5">
        <label htmlFor="city" className="text-sm font-medium">
          City
        </label>
        <input
          id="city"
          type="text"
          autoComplete="off"
          placeholder="Type a city name"
          value={cityQuery}
          onChange={(event) => handleCityInputChange(event.target.value)}
          className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm"
        />
        <input type="hidden" name="cityId" value={selectedCity?.id ?? ""} />
        {searchingCities && (
          <div className="rounded-md border border-neutral-200 bg-white shadow-sm">
            {loadingCities ? (
              <p className="px-3 py-2 text-sm text-neutral-500">Searching...</p>
            ) : citySuggestions.length === 0 ? (
              <p className="px-3 py-2 text-sm text-neutral-500">
                No city found.
              </p>
            ) : (
              <div
                role="listbox"
                aria-label="City suggestions"
                className="divide-y divide-neutral-100"
              >
                {citySuggestions.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => handleSelectCity(city)}
                    className="flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-neutral-50"
                  >
                    <span>{city.properties.name}</span>
                    <span className="text-xs text-neutral-500">
                      {[
                        city.properties.region?.name,
                        city.properties.country.name,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showPostalCode && selectedCountry.postalCode && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="postalCode" className="text-sm font-medium">
            Postal code
          </label>
          <input
            id="postalCode"
            name="postalCode"
            type="text"
            value={postalCode}
            placeholder={selectedCountry.postalCode.format}
            aria-invalid={postalCodeInvalid}
            onChange={(event) => setPostalCode(event.target.value)}
            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm"
          />
          {postalCodeInvalid && (
            <p className="text-xs text-red-600">
              Expected format: {selectedCountry.postalCode.format}
            </p>
          )}
        </div>
      )}

      {selectedCity && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md border border-neutral-200 p-3 text-sm">
          <dt className="text-neutral-500">City ID</dt>
          <dd className="font-mono text-xs">{selectedCity.id}</dd>
          <dt className="text-neutral-500">Coordinates</dt>
          <dd className="tabular-nums">
            {selectedCity.geometry?.coordinates[1]},{" "}
            {selectedCity.geometry?.coordinates[0]}
          </dd>
          <dt className="text-neutral-500">Time zone</dt>
          <dd>{selectedCity.properties.timeZone}</dd>
        </dl>
      )}
    </div>
  )
}
