import pandas as pd

from reverse_batch import reverse_positions


def main():
    df = pd.read_csv("positions.csv")
    cities = reverse_positions(list(zip(df["latitude"], df["longitude"])))
    df["city"] = [city["name"] if city else None for city in cities]
    df["country"] = [city["country"]["code"] if city else None for city in cities]
    df["time_zone"] = [city["timeZone"] if city else None for city in cities]
    print(df)


if __name__ == "__main__":
    main()
