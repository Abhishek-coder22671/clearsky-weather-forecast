Clearsky Weather App

A small, single-file Clearsky JavaScript weather app using OpenWeatherMap.

Features
- Enter and save your OpenWeatherMap API key (stored in localStorage)
- Search by city name or latitude,longitude
- Use browser geolocation
- Toggle between °C and °F
- Current weather + 5-day forecast (derived from 3-hour forecast)

How to use
1. Open `index.html` in your browser (or run a simple static server for better behavior):

   python -m http.server 8000

2. Enter your OpenWeatherMap API key in the field at the top and click "Save Key".
3. Search for a city (e.g., "London") or click "Use My Location".

Notes
- This uses OpenWeatherMap's free endpoints. Provide your own API key.
- Forecast is derived from the 3-hourly forecast and picks the entry closest to midday for each day.

License
MIT