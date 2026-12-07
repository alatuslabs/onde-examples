# Onde Examples

Runnable starter projects for [Onde](https://onde.earth) geographic APIs, like City API and Country API.

Each folder is self-contained with its own dependencies and setup instructions.

| Starter | Stack | Endpoints | Guides |
| --- | --- | --- | --- |
| [`nextjs-city-autocomplete`](nextjs-city-autocomplete) | Next.js, shadcn/ui, TypeScript | `/v1/cities/autocomplete`, `/v1/cities/reverse` | [Tutorial](https://onde.earth/blog/nextjs-city-autocomplete), [Docs](https://onde.earth/docs/city-autocomplete) |
| [`nextjs-country-picker`](nextjs-country-picker) | Next.js, shadcn/ui, TypeScript | `/v1/countries`, `/v1/countries/autocomplete` | [Tutorial](https://onde.earth/blog/nextjs-country-picker), [Docs](https://onde.earth/docs/country-autocomplete) |
| [`nextjs-country-state-city`](nextjs-country-state-city) | Next.js, Tailwind CSS, TypeScript | `/v1/countries`, `/v1/countries/{code}/regions`, `/v1/cities/autocomplete` | [Tutorial](https://onde.earth/blog/nextjs-country-state-city-dropdown), [Docs](https://onde.earth/docs/country-state-city-dropdowns) |
| [`python-city-coordinates`](python-city-coordinates) | Python, requests, pandas | `/v1/cities/search` | [Tutorial](https://onde.earth/blog/python-latitude-longitude-city-name), [Docs](https://onde.earth/docs/search) |
| [`python-batch-reverse-geocoding`](python-batch-reverse-geocoding) | Python, requests, pandas | `/v1/cities/reverse`, `/v1/cities/reverse/batch` | [Tutorial](https://onde.earth/blog/python-reverse-geocoding-city-name), [Docs](https://onde.earth/docs/batch-geocoding) |

## Copy a single example

Copy any folder without cloning the whole repository:

```bash
npx degit alatuslabs/onde-examples/<example-folder> my-app
cd my-app
```

## API keys

Create a key on the [Onde dashboard](https://onde.earth/dashboard/keys):

- Public key (`onde_pk_...`) for browser examples (`NEXT_PUBLIC_ONDE_KEY`). Add allowed origins such as `http://localhost:3000` in the dashboard.
- Secret key (`onde_sk_...`) for server and Python scripts (`ONDE_KEY`). Keep it out of client bundles and git repositories.

See the [keys and origins guide](https://onde.earth/docs/keys) for details.

## Resources

- [Documentation](https://onde.earth/docs)
- [API reference](https://onde.earth/docs/api)
- [Pricing](https://onde.earth/pricing)
- [llms.txt](https://onde.earth/llms.txt) for coding agents

## About Onde

[Onde](https://onde.earth) is a group of geographic APIs for cities and countries, made by [Alatus Labs](https://alatus.dev). We build and hand-correct our own dataset instead of passing through raw open data, and you can store every result in your own database permanently. The API runs on EU servers and does not log or store queries or coordinates.

## License

[MIT](LICENSE)
