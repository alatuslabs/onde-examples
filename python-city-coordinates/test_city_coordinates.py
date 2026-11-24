import csv
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

os.environ.setdefault("ONDE_KEY", "onde_sk_test")

import city_coordinates


def make_response(body, status_code=200, headers=None):
    response = Mock()
    response.status_code = status_code
    response.headers = headers or {}
    response.json.return_value = body
    response.raise_for_status.return_value = None
    return response


KYOTO = {
    "id": "city_kyoto",
    "geometry": {"coordinates": [135.75385, 35.02107]},
    "properties": {
        "name": "Kyoto",
        "timeZone": "Asia/Tokyo",
        "match": "exact",
    },
}

EDINBURGH_FUZZY = {
    "id": "city_edinburgh",
    "geometry": {"coordinates": [-3.18827, 55.95325]},
    "properties": {
        "name": "Edinburgh",
        "timeZone": "Europe/London",
        "match": "fuzzy",
    },
}


class CityCoordinatesTests(unittest.TestCase):
    def setUp(self):
        city_coordinates.find_city.cache_clear()

    @patch.object(city_coordinates.time, "sleep")
    @patch.object(city_coordinates.session, "get")
    def test_find_city_accepts_exact_and_rejects_fuzzy(self, mock_get, _sleep):
        mock_get.side_effect = [
            make_response({"features": [KYOTO]}),
            make_response({"features": [EDINBURGH_FUZZY]}),
        ]

        self.assertEqual(city_coordinates.find_city("Kyoto", "JP"), KYOTO)
        self.assertIsNone(city_coordinates.find_city("Edinbrugh", "GB"))

    @patch.object(city_coordinates.time, "sleep")
    @patch.object(city_coordinates.session, "get")
    def test_find_city_caches_duplicate_rows(self, mock_get, _sleep):
        mock_get.return_value = make_response({"features": [KYOTO]})

        first = city_coordinates.find_city("Kyoto", "JP")
        second = city_coordinates.find_city("Kyoto", "JP")

        self.assertEqual(first, second)
        self.assertEqual(mock_get.call_count, 1)

    @patch.object(city_coordinates.time, "sleep")
    @patch.object(city_coordinates.session, "get")
    def test_search_retries_rate_limit_and_skips_invalid_request(
        self, mock_get, mock_sleep
    ):
        mock_get.side_effect = [
            make_response(
                {"code": "rate_limited"},
                status_code=429,
                headers={"Retry-After": "2"},
            ),
            make_response({"features": [KYOTO]}),
            make_response({"code": "invalid_request"}, status_code=400),
        ]

        self.assertEqual(city_coordinates.search_cities("Kyoto", "JP"), [KYOTO])
        mock_sleep.assert_any_call(2)
        self.assertEqual(city_coordinates.search_cities("", "Germany"), [])

    @patch.object(city_coordinates.time, "sleep")
    @patch.object(city_coordinates.session, "get")
    def test_add_coordinates_writes_enriched_csv(self, mock_get, _sleep):
        mock_get.side_effect = [
            make_response({"features": [KYOTO]}),
            make_response({"features": [EDINBURGH_FUZZY]}),
        ]

        with tempfile.TemporaryDirectory() as tmp:
            input_path = Path(tmp) / "input.csv"
            output_path = Path(tmp) / "output.csv"
            input_path.write_text(
                "city,country\nKyoto,JP\nEdinbrugh,GB\nKyoto,JP\n",
                encoding="utf-8",
            )

            city_coordinates.add_coordinates(input_path, output_path)

            with output_path.open(newline="", encoding="utf-8") as handle:
                rows = list(csv.DictReader(handle))

        self.assertEqual(len(rows), 3)
        self.assertEqual(rows[0]["name"], "Kyoto")
        self.assertEqual(rows[0]["latitude"], "35.02107")
        self.assertEqual(rows[0]["longitude"], "135.75385")
        self.assertEqual(rows[0]["time_zone"], "Asia/Tokyo")
        self.assertEqual(rows[1]["latitude"], "")
        self.assertEqual(rows[2]["name"], "Kyoto")
        self.assertEqual(mock_get.call_count, 2)


if __name__ == "__main__":
    unittest.main()
