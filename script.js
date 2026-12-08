
const form = document.querySelector("#searchForm");
const input = document.querySelector("#cityInput");

const statusEl = document.querySelector("#status");
const currentEl = document.querySelector("#current");
const forecastEl = document.querySelector("#forecast");
const daysEl = document.querySelector("#days");

// Weather conditions and corresponding icons
const weather = {
    0: ["Clear sky", "☀️"],
    1: ["Mainly clear", "🌤️"],
    2: ["Partly cloudy", "⛅"],
    3: ["Overcast", "☁️"],
    45: ["Fog", "🌫️"],
    48: ["Rime fog", "🌫️"],
    51: ["Light drizzle", "🌦️"],
    53: ["Drizzle", "🌦️"],
    55: ["Dense drizzle", "🌧️"],
    61: ["Slight rain", "🌦️"],
    63: ["Rain", "🌧️"],
    65: ["Heavy rain", "🌧️"],
    71: ["Slight snow", "🌨️"],
    73: ["Snow", "❄️"],
    75: ["Heavy snow", "❄️"],
    80: ["Rain showers", "🌦️"],
    81: ["Rain showers", "🌧️"],
    82: ["Heavy showers", "⛈️"],
    95: ["Thunderstorm", "⛈️"]
};

function getCondition(code) {
    return weather[code] || ["Variable conditions", "🌤️"];
}

// Main function to fetch weather
async function loadWeather(city) {

    statusEl.textContent = "Finding your city...";
    statusEl.className = "";

    currentEl.classList.add("hidden");
    forecastEl.classList.add("hidden");

    try {

        // 1. Get city coordinates
        const geoResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
        );

        if (!geoResponse.ok) {
            throw new Error("Location service is unavailable.");
        }

        const geoData = await geoResponse.json();

        const place = geoData.results?.[0];

        if (!place) {
            throw new Error("City not found. Check the spelling.");
        }

        statusEl.textContent = "Loading weather...";

        // 2. Get weather using latitude and longitude
        const url = new URL(
            "https://api.open-meteo.com/v1/forecast"
        );

        url.search = new URLSearchParams({
            latitude: place.latitude,
            longitude: place.longitude,
            current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
            daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
            timezone: "auto",
            forecast_days: "6"
        });

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Weather data could not be loaded.");
        }

        const data = await response.json();

        // 3. Display current weather
        const now = data.current;

        const [description, emoji] =
            getCondition(now.weather_code);

        currentEl.innerHTML = `
            <div>
                <p class="place">
                    ${place.name}, ${place.country}
                </p>

                <div class="temperature">
                    ${Math.round(now.temperature_2m)}°C
                </div>

                <p class="condition">
                    ${description} · Feels like
                    ${Math.round(now.apparent_temperature)}°C
                </p>

                <div class="metrics">
                    <span>
                        Humidity
                        <b>${now.relative_humidity_2m}%</b>
                    </span>

                    <span>
                        Wind
                        <b>${Math.round(now.wind_speed_10m)} km/h</b>
                    </span>
                </div>
            </div>

            <div class="weather-icon">${emoji}</div>
        `;

        // 4. Display five-day forecast
        daysEl.innerHTML = "";

        data.daily.time.slice(1, 6).forEach((date, index) => {

            const i = index + 1;

            const [description, icon] =
                getCondition(data.daily.weather_code[i]);

            const day = new Date(date + "T12:00:00")
                .toLocaleDateString("en", {
                    weekday: "short"
                });

            const card = document.createElement("article");

            card.className = "day";

            card.innerHTML = `
                <p>${day}</p>

                <div class="icon">${icon}</div>

                <span>${description}</span>

                <b>
                    ${Math.round(data.daily.temperature_2m_max[i])}°
                    /
                    ${Math.round(data.daily.temperature_2m_min[i])}°
                </b>

                <p>
                    Rain ${data.daily.precipitation_probability_max[i] ?? 0}%
                </p>
            `;

            daysEl.appendChild(card);
        });

        currentEl.classList.remove("hidden");
        forecastEl.classList.remove("hidden");

        statusEl.textContent = "";

    } catch (error) {

        statusEl.textContent = error.message;
        statusEl.className = "error";

    }
}

// Handle search form submission
form.addEventListener("submit", function (event) {

    event.preventDefault();

    const city = input.value.trim();

    if (city) {
        loadWeather(city);
    }

});

// Load default city when page opens
loadWeather("Mumbai");
