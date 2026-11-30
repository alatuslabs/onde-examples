"use client"

import { useEffect, useState } from "react"
import { LoaderCircle } from "lucide-react"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { InputGroupAddon } from "@/components/ui/input-group"

const API_URL = "https://api.onde.earth/v1/countries"
const MINIMUM_LENGTH = 2
const INPUT_DELAY_MS = 150

type Country = {
  code: string
  name: string
  flag: { svg: string }
  callingCode: string | null
  currencyCode: string | null
  postalCode: { format: string; pattern: string } | null
}

async function requestCountries(
  path: string,
  params: Record<string, string> = {},
  signal?: AbortSignal
): Promise<Country[]> {
  const url = new URL(path ? `${API_URL}/${path}` : API_URL)
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value)
  }
  url.searchParams.set("key", process.env.NEXT_PUBLIC_ONDE_KEY ?? "")
  const response = await fetch(url, { signal })
  const body = await response.json()
  if (!response.ok) {
    throw new Error(body.detail)
  }
  return body.features.map(
    (feature: { properties: Country }) => feature.properties
  )
}

export function CountryPicker() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [allCountries, setAllCountries] = useState<Country[] | null>(null)
  const [result, setResult] = useState<{ text: string; countries: Country[] }>({
    text: "",
    countries: [],
  })
  const [country, setCountry] = useState<Country | null>(null)

  const text = query.trim()
  const searching = country === null && text.length >= MINIMUM_LENGTH
  const loadingList = open && allCountries === null
  const loadingSearch = searching && result.text !== text
  const countries = searching
    ? result.countries
    : country !== null || text.length === 0
      ? (allCountries ?? [])
      : []

  useEffect(() => {
    if (!open || allCountries !== null) {
      return
    }
    const controller = new AbortController()
    requestCountries("", {}, controller.signal)
      .then((found) => {
        const collator = new Intl.Collator(navigator.language)
        setAllCountries(
          found.toSorted((first, second) =>
            collator.compare(first.name, second.name)
          )
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setAllCountries([])
        }
      })
    return () => controller.abort()
  }, [open, allCountries])

  useEffect(() => {
    if (country !== null || text.length < MINIMUM_LENGTH) {
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const found = await requestCountries(
          "autocomplete",
          { q: text },
          controller.signal
        )
        setResult({ text, countries: found })
      } catch {
        if (!controller.signal.aborted) {
          setResult({ text, countries: [] })
        }
      }
    }, INPUT_DELAY_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [country, text])

  function handleInputChange(next: string, details: { reason: string }) {
    setQuery(next)
    if (details.reason === "input-change") {
      setCountry(null)
    }
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <label htmlFor="country" className="text-sm font-medium">
        Country
      </label>
      <Combobox
        name="country"
        items={countries}
        filter={null}
        autoHighlight
        value={country}
        onValueChange={setCountry}
        inputValue={query}
        onInputValueChange={handleInputChange}
        onOpenChange={setOpen}
        itemToStringLabel={(item) => item.name}
        itemToStringValue={(item) => item.code}
        isItemEqualToValue={(a, b) => a.code === b.code}
      >
        <ComboboxInput
          id="country"
          placeholder="Search for a country"
          showClear={country !== null}
          className="w-full"
        >
          {country && (
            <InputGroupAddon align="inline-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={country.flag.svg}
                alt=""
                width={20}
                height={15}
                className="shrink-0 rounded-[2px] ring-1 ring-foreground/10"
              />
            </InputGroupAddon>
          )}
        </ComboboxInput>
        <ComboboxContent>
          <ComboboxEmpty>
            {loadingList || loadingSearch ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : !searching && text.length > 0 ? (
              "Type at least two characters."
            ) : (
              "No country found."
            )}
          </ComboboxEmpty>
          <ComboboxList>
            {(item: Country) => (
              <ComboboxItem key={item.code} value={item}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.flag.svg}
                  alt=""
                  width={20}
                  height={15}
                  loading="lazy"
                  className="shrink-0 rounded-[2px] ring-1 ring-foreground/10"
                />
                <span className="truncate">{item.name}</span>
                {item.callingCode && (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {item.callingCode}
                  </span>
                )}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {country && (
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border p-3 text-sm">
          <dt className="text-muted-foreground">Code</dt>
          <dd>{country.code}</dd>
          <dt className="text-muted-foreground">Calling code</dt>
          <dd className="tabular-nums">{country.callingCode ?? "None"}</dd>
          <dt className="text-muted-foreground">Currency</dt>
          <dd>{country.currencyCode ?? "None"}</dd>
          <dt className="text-muted-foreground">Postal code</dt>
          <dd>{country.postalCode?.format ?? "None"}</dd>
        </dl>
      )}
    </div>
  )
}
