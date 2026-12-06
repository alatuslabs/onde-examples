import csv
import math
import os
import time

import requests

BATCH_URL = "https://api.onde.earth/v1/cities/reverse/batch"
MAX_BATCH_POSITIONS = 100
REQUESTS_PER_SECOND = 5
MAX_ATTEMPTS = 3
NEW_COLUMNS = ["city", "country", "time_zone"]

session = requests.Session()
session.headers["Authorization"] = f"Bearer {os.environ['ONDE_KEY']}"


def parse_position(latitude, longitude):
    try:
        lat = float(latitude)
        lon = float(longitude)
    except (TypeError, ValueError):
        return None
    if not (math.isfinite(lat) and math.isfinite(lon)):
        return None
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return None
    return {"latitude": lat, "longitude": lon}


def reverse_batch(positions):
    for _ in range(MAX_ATTEMPTS):
        response = session.post(
            BATCH_URL,
            json={"positions": positions},
            timeout=15,
        )
        time.sleep(1 / REQUESTS_PER_SECOND)
        if (
            response.status_code == 429
            and response.json().get("code") == "rate_limited"
        ):
            time.sleep(int(response.headers["Retry-After"]))
            continue
        break
    response.raise_for_status()
    return [
        result["features"][0]["properties"] if result["features"] else None
        for result in response.json()["batch"]
    ]


def reverse_positions(pairs):
    results = [None] * len(pairs)
    valid_indices = []
    valid_positions = []
    for index, (latitude, longitude) in enumerate(pairs):
        position = parse_position(latitude, longitude)
        if position is not None:
            valid_indices.append(index)
            valid_positions.append(position)

    for start in range(0, len(valid_positions), MAX_BATCH_POSITIONS):
        chunk = valid_positions[start : start + MAX_BATCH_POSITIONS]
        cities = reverse_batch(chunk)
        for offset, city in enumerate(cities):
            results[valid_indices[start + offset]] = city
    return results


def add_cities(input_path, output_path):
    with open(input_path, newline="", encoding="utf-8") as source:
        reader = csv.DictReader(source)
        columns = reader.fieldnames + NEW_COLUMNS
        rows = list(reader)

    pairs = [(row["latitude"], row["longitude"]) for row in rows]
    for row, city in zip(rows, reverse_positions(pairs)):
        if city is not None:
            row["city"] = city["name"]
            row["country"] = city["country"]["code"]
            row["time_zone"] = city["timeZone"]

    with open(output_path, "w", newline="", encoding="utf-8") as target:
        writer = csv.DictWriter(target, fieldnames=columns)
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    add_cities("positions.csv", "positions_with_cities.csv")
