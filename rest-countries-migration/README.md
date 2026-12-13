# REST Countries Migration

Side-by-side TypeScript example that replaces REST Countries v3.1 requests and field mappings with [Onde Country API](https://onde.earth/features/countries).

- `before.ts` shows the legacy REST Countries v3.1 requests and normalizer.
- `after.ts` calls `/v1/countries`, `/v1/countries/{code}`, and `/v1/countries/search` and maps each GeoJSON feature into the same `CountryRecord` shape.
- `after.ts` filters the country list in memory by `continentCode` and `currencyCode`, and sends `If-None-Match` with the response `ETag` to receive status 304 when nothing changed.
- `migration.test.ts` checks field parity between the legacy normalizer and the Onde client.

## Route mapping

| Task | REST Countries v3.1 | Onde Country API |
| --- | --- | --- |
| List all countries | `GET /v3.1/all` | `GET /v1/countries` |
| Look up by ISO code | `GET /v3.1/alpha/DEU` | `GET /v1/countries/DEU` |
| Search by name or alias | `GET /v3.1/name/germany` | `GET /v1/countries/search?q=germany` |
| Filter by continent or currency | `GET /v3.1/region/europe`, `GET /v3.1/currency/eur` | Call `GET /v1/countries`, then filter in memory |

## Copy this example

```bash
npx degit alatuslabs/onde-examples/rest-countries-migration rest-countries-migration
cd rest-countries-migration
```

## Run locally

Zero runtime dependencies. Works with [Bun](https://bun.sh) or Node.js 22.18+.

1. Create a secret key on the [Onde dashboard](https://onde.earth/dashboard/keys) and export it:

   ```bash
   export ONDE_KEY="onde_sk_..."
   ```

2. Run the migrated script with Bun:

   ```bash
   bun run after.ts
   ```

   Or run it with Node.js 22.18+:

   ```bash
   node after.ts
   ```

3. Run type checking and unit tests:

   ```bash
   bun install
   bun run typecheck
   bun test
   ```

## Guides

- [Docs: Move from REST Countries to Country API](https://onde.earth/docs/rest-countries-migration)
- [Compare: Onde Country API as a REST Countries alternative](https://onde.earth/compare/rest-countries)
- [API reference: List countries](https://onde.earth/docs/api#listCountries)
