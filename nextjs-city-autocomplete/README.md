# Next.js City Autocomplete

A Next.js App Router city autocomplete built with [shadcn/ui](https://ui.shadcn.com) (Base UI Combobox) and [Onde City API](https://onde.earth).

- Searches cities as you type with 150 ms debouncing and `AbortController` request cancellation
- Shows each city with its region and country in the browser's `Accept-Language`
- Returns coordinates and IANA time zone directly on selection with no second request
- Includes a "Use my location" button powered by browser geolocation and `/v1/cities/reverse`

## Copy this example

```bash
npx degit alatuslabs/onde-examples/nextjs-city-autocomplete city-autocomplete
cd city-autocomplete
```

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a public key on the [Onde dashboard](https://onde.earth/dashboard/keys) and add `http://localhost:3000` to its allowed origins.

3. Copy `.env.example` to `.env.local` and set your key:

   ```bash
   cp .env.example .env.local
   ```

   ```bash
   NEXT_PUBLIC_ONDE_KEY=onde_pk_...
   ```

4. Start the dev server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Guides

- [Tutorial: Build a city autocomplete in Next.js with shadcn/ui](https://onde.earth/blog/nextjs-city-autocomplete)
- [Docs: City autocomplete](https://onde.earth/docs/city-autocomplete)
- [API reference: Autocomplete cities](https://onde.earth/docs/api#autocompleteCities)
