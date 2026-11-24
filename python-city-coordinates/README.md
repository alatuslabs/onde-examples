# Python City Coordinates

Geocode city names from a CSV file or pandas DataFrame to latitude, longitude, and IANA time zones using [Onde City API](https://onde.earth).

- Matches localized names, unaccented spellings, and old names via `/v1/cities/search`
- Filters out fuzzy typo guesses using the `match` field (`exact` and `alias` only)
- Deduplicates repeated cities with `functools.cache`, paces requests to your plan limit, and retries HTTP 429 using `Retry-After`

## Copy this example

```bash
npx degit alatuslabs/onde-examples/python-city-coordinates city-coordinates
cd city-coordinates
```

## Run locally

Requires Python 3.9 or later.

1. Install `requests`:

   ```bash
   pip install -r requirements.txt
   ```

   For the pandas example, install `pandas` as well (`pip install pandas`).

2. Create a secret key on the [Onde dashboard](https://onde.earth/dashboard/keys) and export it:

   ```bash
   export ONDE_KEY="onde_sk_..."
   ```

3. Run the CSV script against the included `cities.csv`:

   ```bash
   python city_coordinates.py
   ```

   This writes `cities_with_coordinates.csv` with `name`, `latitude`, `longitude`, and `time_zone` columns.

4. Or run the pandas example:

   ```bash
   python dataframe_example.py
   ```

## Guides

- [Tutorial: Get latitude and longitude from a city name in Python](https://onde.earth/blog/python-latitude-longitude-city-name)
- [Docs: How search finds cities and countries](https://onde.earth/docs/search)
- [API reference: Search cities](https://onde.earth/docs/api#searchCities)
