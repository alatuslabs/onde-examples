import csv
import math
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

os.environ.setdefault("ONDE_KEY", "onde_sk_test")

import reverse_batch
import reverse_city


def make_response(body, status_code=200, headers=None):
    response = Mock()
    response.status_code = status_code
    response.headers = headers or {}
    response.json.return_value = body
    response.raise_for_status.return_value = None
    return response


NYC = {
    "name": "New York City",
    "country": {"code": "US"},
    "timeZone": "America/New_York",
    "distanceKm": 6.6,
}

TOKYO = {
    "name": "Tokyo",
    "country": {"code": "JP"},
    "timeZone": "Asia/Tokyo",
    "distanceKm": 3.4,
}


class ReverseGeocodingTests(unittest.TestCase):
    def test_parse_position_validates_bounds_and_finiteness(self):
        self.assertEqual(
            reverse_batch.parse_position("40.6782", "-73.9442"),
            {"latitude": 40.6782, "longitude": -73.9442},
        )
        self.assertIsNone(reverse_batch.parse_position("99.5", "12.0"))
        self.assertIsNone(reverse_batch.parse_position("0", "181"))
        self.assertIsNone(reverse_batch.parse_position(math.nan, 0))
        self.assertIsNone(reverse_batch.parse_position(math.inf, 0))
        self.assertIsNone(reverse_batch.parse_position("bad", "12.0"))

    @patch.object(reverse_city.requests, "get")
    def test_reverse_city_handles_city_and_ocean(self, mock_get):
        mock_get.side_effect = [
            make_response({"features": [{"properties": TOKYO}]}),
            make_response({"features": []}),
        ]

        self.assertEqual(reverse_city.reverse_city(35.6595, 139.7004), TOKYO)
        self.assertIsNone(reverse_city.reverse_city(30.0, -40.0))

    @patch.object(reverse_batch.time, "sleep")
    @patch.object(reverse_batch.session, "post")
    def test_reverse_batch_retries_rate_limit(self, mock_post, mock_sleep):
        mock_post.side_effect = [
            make_response(
                {"code": "rate_limited"},
                status_code=429,
                headers={"Retry-After": "3"},
            ),
            make_response(
                {
                    "batch": [
                        {"features": [{"properties": NYC}]},
                        {"features": []},
                    ]
                }
            ),
        ]

        results = reverse_batch.reverse_batch(
            [
                {"latitude": 40.6782, "longitude": -73.9442},
                {"latitude": 30.0, "longitude": -40.0},
            ]
        )

        self.assertEqual(results, [NYC, None])
        mock_sleep.assert_any_call(3)

    @patch.object(reverse_batch, "reverse_batch")
    def test_reverse_positions_chunks_and_preserves_invalid_slots(
        self, mock_batch
    ):
        mock_batch.side_effect = lambda chunk: [TOKYO] * len(chunk)

        pairs = [(35.6595, 139.7004)] * 105
        pairs[10] = (99.5, 12.0)

        results = reverse_batch.reverse_positions(pairs)

        self.assertEqual(len(results), 105)
        self.assertIsNone(results[10])
        self.assertEqual(results[0], TOKYO)
        self.assertEqual(results[104], TOKYO)
        self.assertEqual([len(call.args[0]) for call in mock_batch.call_args_list], [100, 4])

    @patch.object(reverse_batch.time, "sleep")
    @patch.object(reverse_batch.session, "post")
    def test_add_cities_writes_enriched_csv(self, mock_post, _sleep):
        mock_post.return_value = make_response(
            {
                "batch": [
                    {"features": [{"properties": NYC}]},
                    {"features": []},
                ]
            }
        )

        with tempfile.TemporaryDirectory() as tmp:
            input_path = Path(tmp) / "positions.csv"
            output_path = Path(tmp) / "positions_with_cities.csv"
            input_path.write_text(
                "id,latitude,longitude\n1,40.6782,-73.9442\n2,30.0,-40.0\n3,99.5,12.0\n",
                encoding="utf-8",
            )

            reverse_batch.add_cities(input_path, output_path)

            with output_path.open(newline="", encoding="utf-8") as handle:
                rows = list(csv.DictReader(handle))

        self.assertEqual(len(rows), 3)
        self.assertEqual(rows[0]["city"], "New York City")
        self.assertEqual(rows[0]["country"], "US")
        self.assertEqual(rows[0]["time_zone"], "America/New_York")
        self.assertEqual(rows[1]["city"], "")
        self.assertEqual(rows[2]["city"], "")


if __name__ == "__main__":
    unittest.main()
