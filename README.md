# Onde Examples

Self-contained starter projects for [Onde](https://onde.earth) geographic APIs, like City API and Country API.

| Example | Stack | Guides |
| --- | --- | --- |
| [`nextjs-city-autocomplete`](nextjs-city-autocomplete) | Next.js, shadcn/ui | [Tutorial](https://onde.earth/blog/nextjs-city-autocomplete), [Docs](https://onde.earth/docs/city-autocomplete) |
| [`nextjs-country-picker`](nextjs-country-picker) | Next.js, shadcn/ui | [Tutorial](https://onde.earth/blog/nextjs-country-picker), [Docs](https://onde.earth/docs/country-autocomplete) |
| [`nextjs-country-state-city`](nextjs-country-state-city) | Next.js, Tailwind CSS | [Tutorial](https://onde.earth/blog/nextjs-country-state-city-dropdown), [Docs](https://onde.earth/docs/country-state-city-dropdowns) |
| [`python-city-coordinates`](python-city-coordinates) | Python, requests, pandas | [Tutorial](https://onde.earth/blog/python-latitude-longitude-city-name), [Docs](https://onde.earth/docs/search) |
| [`python-batch-reverse-geocoding`](python-batch-reverse-geocoding) | Python, requests, pandas | [Tutorial](https://onde.earth/blog/python-reverse-geocoding-city-name), [Docs](https://onde.earth/docs/batch-geocoding) |
| [`rest-countries-migration`](rest-countries-migration) | TypeScript, Bun / Node.js | [Migration guide](https://onde.earth/docs/rest-countries-migration), [Compare](https://onde.earth/compare/rest-countries) |

## Getting started

Copy any folder without cloning the whole repository:

```bash
npx degit alatuslabs/onde-examples/<example-folder> my-app
cd my-app
```

Create an API key on the [dashboard](https://onde.earth/dashboard/keys) and follow the folder's `README.md`. Browser examples use a public key (`onde_pk_...`) with allowed origins such as `http://localhost:3000`; scripts use a secret key (`onde_sk_...`). See the [keys guide](https://onde.earth/docs/keys).

## Resources

- [Documentation](https://onde.earth/docs)
- [API reference](https://onde.earth/docs/api)
- [Pricing](https://onde.earth/pricing)
- [llms.txt](https://onde.earth/llms.txt) for coding agents

## About Onde

[Onde](https://onde.earth) is a group of geographic APIs for cities and countries, made by [Alatus Labs](https://alatus.dev). It covers cities, regions, and countries, not street addresses or points of interest. We build and hand-correct our own dataset, and you can store every result in your own database permanently. The Free plan includes 10,000 lookups a month, and paid plans start at $29 a month. The API runs on EU servers and does not log or store queries or coordinates.

## License

[MIT](LICENSE)
