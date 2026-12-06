import os

import requests

REVERSE_URL = "https://api.onde.earth/v1/cities/reverse"
HEADERS = {"Authorization": f"Bearer {os.environ['ONDE_KEY']}"}


def reverse_city(latitude, longitude):
    response = requests.get(
        REVERSE_URL,
        params={"latitude": latitude, "longitude": longitude},
        headers=HEADERS,
        timeout=10,
    )
    response.raise_for_status()
    features = response.json()["features"]
    return features[0]["properties"] if features else None


def main():
    points = [
        ("Kyoto", 35.02107, 135.75385),
        ("Brooklyn", 40.6782, -73.9442),
        ("Shibuya", 35.6595, 139.7004),
        ("Heathrow Airport", 51.47, -0.4543),
        ("Atlantic Ocean", 30.0, -40.0),
    ]

    for label, latitude, longitude in points:
        city = reverse_city(latitude, longitude)
        if city is None:
            print(f"{label} -> None")
        else:
            print(
                f"{label} -> {city['name']}, {city['country']['code']} "
                f"({city['distanceKm']:.1f} km, {city['timeZone']})"
            )


if __name__ == "__main__":
    main()
