import csv
import os
import time
from functools import cache

import requests

SEARCH_URL = "https://api.onde.earth/v1/cities/search"
REQUESTS_PER_SECOND = 5
MAX_ATTEMPTS = 3
SURE_MATCHES = {"exact", "alias"}
NEW_COLUMNS = ["name", "latitude", "longitude", "time_zone"]

session = requests.Session()
session.headers["Authorization"] = f"Bearer {os.environ['ONDE_KEY']}"


def search_cities(name, country=None):
    params = {"q": name}
    if country:
        params["country"] = country
    for _ in range(MAX_ATTEMPTS):
        response = session.get(SEARCH_URL, params=params, timeout=10)
        time.sleep(1 / REQUESTS_PER_SECOND)
        body = response.json()
        if body.get("code") != "rate_limited":
            break
        time.sleep(int(response.headers["Retry-After"]))
    if body.get("code") == "invalid_request":
        return []
    response.raise_for_status()
    return body["features"]


@cache
def find_city(name, country=None):
    cities = search_cities(name, country)
    if cities and cities[0]["properties"]["match"] in SURE_MATCHES:
        return cities[0]
    return None


def add_coordinates(input_path, output_path):
    with open(input_path, newline="", encoding="utf-8") as source:
        reader = csv.DictReader(source)
        columns = reader.fieldnames + NEW_COLUMNS
        rows = list(reader)
    for row in rows:
        city = find_city(row["city"], row["country"])
        if city:
            row["name"] = city["properties"]["name"]
            row["longitude"], row["latitude"] = city["geometry"]["coordinates"]
            row["time_zone"] = city["properties"]["timeZone"]
    with open(output_path, "w", newline="", encoding="utf-8") as target:
        writer = csv.DictWriter(target, fieldnames=columns)
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    add_coordinates("cities.csv", "cities_with_coordinates.csv")
