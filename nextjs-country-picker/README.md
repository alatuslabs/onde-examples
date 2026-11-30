# Next.js Country Picker

A Next.js App Router country picker built with [shadcn/ui](https://ui.shadcn.com) (Base UI Combobox) and [Onde Country API](https://onde.earth/features/countries).

- Loads the full country list on open and sorts it with `Intl.Collator` in the browser's language
- Searches by names, aliases, other scripts, and typos via `/v1/countries/autocomplete`
- Shows hosted 4:3 SVG flags from `flags.onde.earth` with lazy loading
- Returns ISO code, calling code, currency, and postal code format in the same response

## Copy this example

```bash
npx degit alatuslabs/onde-examples/nextjs-country-picker country-picker
cd country-picker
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

- [Tutorial: Build a country picker in Next.js with shadcn/ui](https://onde.earth/blog/nextjs-country-picker)
- [Docs: Country autocomplete](https://onde.earth/docs/country-autocomplete)
- [Docs: Country dropdown with flags](https://onde.earth/docs/country-dropdown)
- [API reference: Autocomplete countries](https://onde.earth/docs/api#autocompleteCountries)
