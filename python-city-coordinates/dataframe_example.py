import pandas as pd

from city_coordinates import find_city


def main():
    df = pd.read_csv("cities.csv", keep_default_na=False)
    cities = [
        find_city(name, country)
        for name, country in zip(df["city"], df["country"])
    ]
    df["latitude"] = [
        city and city["geometry"]["coordinates"][1] for city in cities
    ]
    df["longitude"] = [
        city and city["geometry"]["coordinates"][0] for city in cities
    ]
    print(df)


if __name__ == "__main__":
    main()
