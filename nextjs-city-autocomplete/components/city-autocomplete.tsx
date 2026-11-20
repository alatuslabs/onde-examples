"use client"

import { useEffect, useState } from "react"
import { LoaderCircle, LocateFixed } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

const API_URL = "https://api.onde.earth/v1/cities"
const MINIMUM_LENGTH = 2
const INPUT_DELAY_MS = 150

type City = {
  id: string
  geometry: { coordinates: [number, number] }
  properties: {
    name: string
    region: { name: string } | null
    country: { name: string }
    timeZone: string
  }
}

async function requestCities(
  path: string,
  params: Record<string, string>,
  signal?: AbortSignal
) {
  const url = new URL(`${API_URL}/${path}`)
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value)
  }
  url.searchParams.set("key", process.env.NEXT_PUBLIC_ONDE_KEY ?? "")
  const response = await fetch(url, { signal })
  const body = await response.json()
  if (!response.ok) {
    throw new Error(body.detail)
  }
  return body.features
}

function regionAndCountry(city: City) {
  const { region, country } = city.properties
  return [region?.name, country.name].filter(Boolean).join(", ")
}

function cityLabel(city: City) {
  return `${city.properties.name}, ${regionAndCountry(city)}`
}

export function CityAutocomplete() {
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<{ text: string; cities: City[] }>({
    text: "",
    cities: [],
  })
  const [city, setCity] = useState<City | null>(null)
  const [locating, setLocating] = useState(false)

  const text = query.trim()
  const searching = city === null && text.length >= MINIMUM_LENGTH
  const loading = searching && result.text !== text
  const cities = searching ? result.cities : []

  useEffect(() => {
    if (city !== null || text.length < MINIMUM_LENGTH) {
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const found = await requestCities(
          "autocomplete",
          { q: text },
          controller.signal
        )
        setResult({ text, cities: found })
      } catch {
        if (!controller.signal.aborted) {
          setResult({ text, cities: [] })
        }
      }
    }, INPUT_DELAY_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [city, text])

  function handleInputChange(next: string, details: { reason: string }) {
    setQuery(next)
    if (details.reason === "input-change") {
      setCity(null)
    }
  }

  function fillFromLocation() {
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const [found] = await requestCities("reverse", {
            latitude: String(coords.latitude),
            longitude: String(coords.longitude),
          })
          if (found !== undefined) {
            setCity(found)
            setQuery(cityLabel(found))
          }
        } catch {
        } finally {
          setLocating(false)
        }
      },
      () => setLocating(false)
    )
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <label htmlFor="city" className="text-sm font-medium">
        City
      </label>
      <div className="flex gap-2">
        <Combobox
          name="city"
          items={cities}
          filter={null}
          autoHighlight
          value={city}
          onValueChange={setCity}
          inputValue={query}
          onInputValueChange={handleInputChange}
          itemToStringLabel={cityLabel}
          itemToStringValue={(item) => item.id}
        >
          <ComboboxInput
            id="city"
            placeholder="Search for a city"
            showTrigger={false}
            showClear={city !== null}
            className="flex-1"
          />
          <ComboboxContent>
            <ComboboxEmpty>
              {!searching ? (
                "Type the name of a city."
              ) : loading ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                "No city found."
              )}
            </ComboboxEmpty>
            <ComboboxList>
              {(item: City) => (
                <ComboboxItem key={item.id} value={item}>
                  <div className="flex flex-col">
                    <span>{item.properties.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {regionAndCountry(item)}
                    </span>
                  </div>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Use my location"
          title="Use my location"
          disabled={locating}
          onClick={fillFromLocation}
        >
          {locating ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <LocateFixed />
          )}
        </Button>
      </div>
      {city && (
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border p-3 text-sm">
          <dt className="text-muted-foreground">Name</dt>
          <dd>{city.properties.name}</dd>
          <dt className="text-muted-foreground">Coordinates</dt>
          <dd className="tabular-nums">
            {city.geometry.coordinates[1]}, {city.geometry.coordinates[0]}
          </dd>
          <dt className="text-muted-foreground">Time zone</dt>
          <dd>{city.properties.timeZone}</dd>
        </dl>
      )}
    </div>
  )
}
