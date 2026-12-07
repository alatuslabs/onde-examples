# Next.js Country, State, and City Dropdowns

Cascading country, state/region, and city autocomplete fields in Next.js App Router using [Onde Country API](https://onde.earth/features/countries) and [City API](https://onde.earth/features/city-autocomplete), without bundling static geo JSON.

- Loads countries once sorted in the browser's locale with `Intl.Collator`
- Fetches regions on demand via `/v1/countries/{code}/regions` and disables the dropdown for countries with no regions
- Scopes `/v1/cities/autocomplete` to the selected country and region, cancelling stale requests with `AbortController`
- Shows and validates postal codes using each country's `postalCode` rule

## Copy this example

```bash
npx degit alatuslabs/onde-examples/nextjs-country-state-city country-state-city
cd country-state-city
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

- [Tutorial: Country, state, and city dropdowns in Next.js](https://onde.earth/blog/nextjs-country-state-city-dropdown)
- [Docs: Country, state, and city dropdowns](https://onde.earth/docs/country-state-city-dropdowns)
- [API reference: List regions](https://onde.earth/docs/api#listRegions)
