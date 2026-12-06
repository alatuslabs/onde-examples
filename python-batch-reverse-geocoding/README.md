# Python Batch Reverse Geocoding

Turn latitude and longitude coordinates into city names, country codes, and IANA time zones using [Onde City API](https://onde.earth/features/reverse-geocoding), either one coordinate at a time or in batches of 100.

- Resolves boroughs, wards, and airports to their city via `/v1/cities/reverse` and `/v1/cities/reverse/batch`
- Returns `None` for ocean coordinates instead of guessing a distant settlement
- Validates coordinates before batching so out-of-range or `NaN` rows do not reject a batch
- Paces requests to your plan limit and retries HTTP 429 using `Retry-After`

## Copy this example

```bash
npx degit alatuslabs/onde-examples/python-batch-reverse-geocoding batch-reverse-geocoding
cd batch-reverse-geocoding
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

3. Run the single-coordinate script:

   ```bash
   python reverse_city.py
   ```

4. Or batch-process the included `positions.csv`:

   ```bash
   python reverse_batch.py
   ```

   This writes `positions_with_cities.csv` with `city`, `country`, and `time_zone` columns.

5. Or run the pandas example:

   ```bash
   python dataframe_example.py
   ```

## Guides

- [Tutorial: Get a city name from latitude and longitude in Python](https://onde.earth/blog/python-reverse-geocoding-city-name)
- [Docs: Batch reverse geocoding](https://onde.earth/docs/batch-geocoding)
- [Docs: Reverse geocoding](https://onde.earth/docs/reverse-geocoding)
- [API reference: Batch reverse lookup](https://onde.earth/docs/api#batchReverseCities)
