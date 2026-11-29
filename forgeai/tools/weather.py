"""Current weather from open-meteo (free, no key). Only that host is ever called."""

import httpx

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
TIMEOUT = 8.0


def run(arguments: dict, context: dict) -> dict:
    place = str(arguments.get("location", "")).strip()[:80]
    if not place:
        raise ValueError("location is required")
    with httpx.Client(timeout=TIMEOUT) as client:
        found = client.get(GEOCODE_URL, params={"name": place, "count": 1}).json().get("results") or []
        if not found:
            raise ValueError(f"no place called '{place}'")
        spot = found[0]
        current = client.get(
            FORECAST_URL,
            params={
                "latitude": spot["latitude"],
                "longitude": spot["longitude"],
                "current": "temperature_2m,wind_speed_10m,precipitation,weather_code",
            },
        ).json()["current"]
    return {"location": f"{spot['name']}, {spot.get('country', '')}".strip(", "), **current}
