const searchForm = document.getElementById("search-form");
const destinationInput = document.getElementById("destination");
const searchError = document.getElementById("search-error");
const searchBtn = document.getElementById("search-btn");
const searchBtnLabel = searchBtn.querySelector(".search__btn-label");
const searchSpinner = searchBtn.querySelector(".search__spinner");
const weatherContent = document.getElementById("weather-content");
const attractionsContent = document.getElementById("attractions-content");
const budgetContent = document.getElementById("budget-content");
const favoritesContent = document.getElementById("favorites-content");
const themeToggle = document.getElementById("theme-toggle");
const navbarToggle = document.getElementById("navbar-toggle");
const navbarNav = document.getElementById("navbar-nav");

const STORAGE_KEYS = {
  FAVORITES: "travel-planner-favorites",
  THEME: "travel-planner-theme",
};

const RAIN_WEATHER_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]);
const SNOW_WEATHER_CODES = new Set([71, 73, 75, 77, 85, 86]);

const GEOCODING_API_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_API_URL = "https://api.open-meteo.com/v1/forecast";
const WIKIPEDIA_API_URL = "https://en.wikipedia.org/w/api.php";
const EXCHANGE_API_URL = "https://api.frankfurter.app/latest";
const EXCHANGE_FALLBACK_API_URL = "https://open.er-api.com/v6/latest";

const BASE_CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF"];

const EUROZONE = new Set([
  "AT", "BE", "HR", "CY", "EE", "FI", "FR", "DE", "GR", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES",
]);

const COUNTRY_CURRENCY = {
  US: "USD", GB: "GBP", JP: "JPY", IN: "INR", AU: "AUD", CA: "CAD",
  CH: "CHF", CN: "CNY", MX: "MXN", BR: "BRL", KR: "KRW", NZ: "NZD",
  SG: "SGD", TH: "THB", AE: "AED", TR: "TRY", PL: "PLN", SE: "SEK",
  NO: "NOK", DK: "DKK", CZ: "CZK", HU: "HUF", RU: "RUB", ZA: "ZAR",
  EG: "EGP", AR: "ARS", CL: "CLP", CO: "COP", PH: "PHP", MY: "MYR",
  ID: "IDR", VN: "VND", HK: "HKD", TW: "TWD", IL: "ILS", SA: "SAR",
  QA: "QAR", KW: "KWD", BH: "BHD", OM: "OMR", JO: "JOD", MA: "MAD",
  PT: "EUR", IS: "ISK", RO: "RON", BG: "BGN", UA: "UAH", PK: "PKR",
  BD: "BDT", LK: "LKR", NP: "NPR", KE: "KES", NG: "NGN", PE: "PEN",
};

const WEATHER_CODES = {
  0: { description: "Clear sky", emoji: "☀️" },
  1: { description: "Mainly clear", emoji: "🌤️" },
  2: { description: "Partly cloudy", emoji: "⛅" },
  3: { description: "Overcast", emoji: "☁️" },
  45: { description: "Fog", emoji: "🌫️" },
  48: { description: "Depositing rime fog", emoji: "🌫️" },
  51: { description: "Light drizzle", emoji: "🌦️" },
  53: { description: "Moderate drizzle", emoji: "🌦️" },
  55: { description: "Dense drizzle", emoji: "🌧️" },
  56: { description: "Light freezing drizzle", emoji: "🌧️" },
  57: { description: "Dense freezing drizzle", emoji: "🌧️" },
  61: { description: "Slight rain", emoji: "🌧️" },
  63: { description: "Moderate rain", emoji: "🌧️" },
  65: { description: "Heavy rain", emoji: "🌧️" },
  66: { description: "Light freezing rain", emoji: "🌧️" },
  67: { description: "Heavy freezing rain", emoji: "🌧️" },
  71: { description: "Slight snow", emoji: "🌨️" },
  73: { description: "Moderate snow", emoji: "🌨️" },
  75: { description: "Heavy snow", emoji: "❄️" },
  77: { description: "Snow grains", emoji: "❄️" },
  80: { description: "Slight rain showers", emoji: "🌦️" },
  81: { description: "Moderate rain showers", emoji: "🌧️" },
  82: { description: "Violent rain showers", emoji: "🌧️" },
  85: { description: "Slight snow showers", emoji: "🌨️" },
  86: { description: "Heavy snow showers", emoji: "❄️" },
  95: { description: "Thunderstorm", emoji: "⛈️" },
  96: { description: "Thunderstorm with slight hail", emoji: "⛈️" },
  99: { description: "Thunderstorm with heavy hail", emoji: "⛈️" },
};

let currentLocation = null;
let destinationCurrency = null;
let currentExchangeRate = null;

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  handleSearch();
});

destinationInput.addEventListener("input", function () {
  if (destinationInput.value.trim() !== "") {
    destinationInput.classList.remove("is-invalid");
    searchError.hidden = true;
  }
});

themeToggle.addEventListener("click", toggleTheme);

initTheme();
initMobileNav();
renderFavoritesList();

async function handleSearch() {
  const cityName = destinationInput.value.trim();

  if (cityName === "") {
    destinationInput.classList.add("is-invalid");
    searchError.hidden = false;
    destinationInput.focus();
    return;
  }

  destinationInput.classList.remove("is-invalid");
  searchError.hidden = true;

  closeMobileNav();
  await searchDestination(cityName);
}

function initMobileNav() {
  navbarToggle.addEventListener("click", toggleMobileNav);

  navbarNav.querySelectorAll(".navbar__link").forEach(function (link) {
    link.addEventListener("click", closeMobileNav);
  });

  document.addEventListener("click", function (event) {
    if (
      navbarNav.classList.contains("is-open") &&
      !navbarNav.contains(event.target) &&
      !navbarToggle.contains(event.target)
    ) {
      closeMobileNav();
    }
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 768) {
      closeMobileNav();
    }
  });
}

function toggleMobileNav() {
  const isOpen = navbarNav.classList.toggle("is-open");
  navbarToggle.classList.toggle("is-open", isOpen);
  navbarToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  navbarToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
}

function closeMobileNav() {
  navbarNav.classList.remove("is-open");
  navbarToggle.classList.remove("is-open");
  navbarToggle.setAttribute("aria-expanded", "false");
  navbarToggle.setAttribute("aria-label", "Open navigation menu");
}

async function searchDestination(cityName) {
  setLoading(true);

  try {
    if (!navigator.onLine) {
      const message = "You appear to be offline. Check your internet connection and try again.";
      showWeatherError(message);
      showAttractionsError(message);
      showBudgetError(message);
      return;
    }

    const location = await geocodeCity(cityName);

    if (!location) {
      const message = `"${cityName}" was not found. Check the spelling and try again.`;
      showWeatherError(message);
      showAttractionsError(message);
      resetBudgetPanel(message);
      return;
    }

    currentLocation = location;
    destinationCurrency = getCurrencyForCountry(location.countryCode);

    const baseCurrency = getSelectedBaseCurrency();

    const [weatherResult, attractionsResult, exchangeResult] = await Promise.allSettled([
      fetchWeatherByCoords(location.latitude, location.longitude),
      fetchAttractions(location.latitude, location.longitude),
      destinationCurrency
        ? fetchExchangeRate(destinationCurrency, baseCurrency)
        : Promise.resolve(null),
    ]);

    handleWeatherResult(weatherResult, location);
    handleAttractionsResult(attractionsResult);
    renderBudgetPanel(exchangeResult, baseCurrency);
  } catch {
    const message = "Unable to reach the travel services. Check your connection and try again.";
    showWeatherError(message);
    showAttractionsError(message);
    showBudgetError(message);
  } finally {
    setLoading(false);
  }
}

function handleWeatherResult(result, location) {
  if (result.status === "rejected" || !result.value) {
    showWeatherError("No weather data was returned for this city. Please try another search.");
    return;
  }

  renderWeather(location, result.value);
}

function handleAttractionsResult(result) {
  if (result.status === "rejected") {
    showAttractionsError("Unable to load attractions. Check your connection and try again.");
    return;
  }

  const attractions = result.value;

  if (!attractions || attractions.length === 0) {
    showAttractionsError("No attractions were found near this destination.");
    return;
  }

  renderAttractions(attractions);
}

async function geocodeCity(cityName) {
  const url = `${GEOCODING_API_URL}?name=${encodeURIComponent(cityName)}&count=1`;
  const data = await fetchJSON(url);

  if (!data.results || data.results.length === 0) {
    return null;
  }

  const result = data.results[0];

  return {
    name: result.name,
    country: result.country || "",
    countryCode: result.country_code || "",
    latitude: result.latitude,
    longitude: result.longitude,
  };
}

async function fetchWeatherByCoords(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,apparent_temperature",
    wind_speed_unit: "ms",
  });

  const url = `${FORECAST_API_URL}?${params}`;
  const data = await fetchJSON(url);

  if (!isValidWeatherData(data)) {
    return null;
  }

  return data.current;
}

async function fetchAttractions(latitude, longitude) {
  const params = new URLSearchParams({
    action: "query",
    generator: "geosearch",
    ggscoord: `${latitude}|${longitude}`,
    ggsradius: "10000",
    ggslimit: "6",
    prop: "pageimages|extracts|info",
    inprop: "url",
    piprop: "thumbnail",
    pithumbsize: "400",
    exintro: "1",
    explaintext: "1",
    exsentences: "3",
    format: "json",
    origin: "*",
  });

  const url = `${WIKIPEDIA_API_URL}?${params}`;
  const data = await fetchJSON(url);

  if (data.error) {
    return [];
  }

  const pages = data?.query?.pages;

  if (!pages) {
    return [];
  }

  return Object.values(pages)
    .filter(function (page) {
      return page.pageid && !page.missing && page.index >= 0;
    })
    .sort(function (a, b) {
      return a.index - b.index;
    })
    .map(function (page) {
      return {
        name: page.title,
        description: truncateText(page.extract || "No description available.", 200),
        image: page.thumbnail?.source || null,
        link: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`,
        rating: null,
      };
    });
}

async function fetchExchangeRate(fromCurrency, toCurrency) {
  if (fromCurrency === toCurrency) {
    return {
      base: fromCurrency,
      target: toCurrency,
      rate: 1,
      date: new Date().toISOString().split("T")[0],
    };
  }

  const frankfurterRate = await fetchFrankfurterRate(fromCurrency, toCurrency);

  if (frankfurterRate) {
    return frankfurterRate;
  }

  return fetchFallbackExchangeRate(fromCurrency, toCurrency);
}

async function fetchFrankfurterRate(fromCurrency, toCurrency) {
  try {
    const url = `${EXCHANGE_API_URL}?from=${fromCurrency}&to=${toCurrency}`;
    const data = await fetchJSON(url);

    if (!data?.rates?.[toCurrency]) {
      return null;
    }

    return {
      base: fromCurrency,
      target: toCurrency,
      rate: data.rates[toCurrency],
      date: data.date,
    };
  } catch {
    return null;
  }
}

async function fetchFallbackExchangeRate(fromCurrency, toCurrency) {
  try {
    const url = `${EXCHANGE_FALLBACK_API_URL}/${fromCurrency}`;
    const data = await fetchJSON(url);

    if (data?.result !== "success" || !data?.rates?.[toCurrency]) {
      return null;
    }

    const date = data.time_last_update_utc
      ? data.time_last_update_utc.split(" ").slice(0, 4).join(" ")
      : new Date().toISOString().split("T")[0];

    return {
      base: fromCurrency,
      target: toCurrency,
      rate: data.rates[toCurrency],
      date: date,
    };
  } catch {
    return null;
  }
}

async function fetchJSON(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  try {
    return await response.json();
  } catch {
    throw new Error("Invalid response format");
  }
}

function getCurrencyForCountry(countryCode) {
  if (!countryCode) {
    return null;
  }

  const code = countryCode.toUpperCase();

  if (EUROZONE.has(code)) {
    return "EUR";
  }

  return COUNTRY_CURRENCY[code] || null;
}

function getSelectedBaseCurrency() {
  const select = document.getElementById("base-currency");
  return select ? select.value : "USD";
}

function isValidWeatherData(data) {
  const current = data?.current;

  return (
    current &&
    typeof current.temperature_2m === "number" &&
    typeof current.relative_humidity_2m === "number" &&
    typeof current.wind_speed_10m === "number" &&
    typeof current.weather_code === "number"
  );
}

function getWeatherInfo(code) {
  return WEATHER_CODES[code] || { description: "Unknown conditions", emoji: "🌡️" };
}

function formatCityName(location) {
  if (location.country) {
    return `${location.name}, ${location.country}`;
  }

  return location.name;
}

function formatCurrency(amount, currency) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function truncateText(text, maxLength) {
  if (text.length <= maxLength) {
    return text;
  }

  return text.slice(0, maxLength).trim() + "…";
}

function escapeHTML(text) {
  const element = document.createElement("span");
  element.textContent = text;
  return element.innerHTML;
}

function loadFromStorage(key, defaultValue) {
  const stored = localStorage.getItem(key);

  if (stored === null) {
    return defaultValue;
  }

  try {
    return JSON.parse(stored);
  } catch {
    return defaultValue;
  }
}

function saveToStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getFavoriteId(location) {
  return `${location.name}-${location.countryCode}-${location.latitude}`;
}

function loadFavorites() {
  return loadFromStorage(STORAGE_KEYS.FAVORITES, []);
}

function isFavorite(location) {
  const id = getFavoriteId(location);
  return loadFavorites().some(function (favorite) {
    return favorite.id === id;
  });
}

function saveFavorite(location) {
  const favorites = loadFavorites();
  const id = getFavoriteId(location);

  if (favorites.some(function (favorite) {
    return favorite.id === id;
  })) {
    return;
  }

  favorites.push({
    id: id,
    name: location.name,
    country: location.country,
    countryCode: location.countryCode,
    latitude: location.latitude,
    longitude: location.longitude,
    savedAt: new Date().toISOString(),
  });

  saveToStorage(STORAGE_KEYS.FAVORITES, favorites);
  renderFavoritesList();
  updateFavoriteButton(location);
}

function removeFavorite(favoriteId) {
  const favorites = loadFavorites().filter(function (favorite) {
    return favorite.id !== favoriteId;
  });

  saveToStorage(STORAGE_KEYS.FAVORITES, favorites);
  renderFavoritesList();

  if (currentLocation && getFavoriteId(currentLocation) === favoriteId) {
    updateFavoriteButton(currentLocation);
  }
}

function toggleFavorite(location) {
  if (isFavorite(location)) {
    removeFavorite(getFavoriteId(location));
  } else {
    saveFavorite(location);
  }
}

function renderFavoritesList() {
  const favorites = loadFavorites();

  if (favorites.length === 0) {
    favoritesContent.innerHTML = `<p class="favorites-panel__empty">Save destinations from the weather section to see them here.</p>`;
    return;
  }

  const items = favorites.map(function (favorite) {
    const displayName = favorite.country
      ? `${favorite.name}, ${favorite.country}`
      : favorite.name;

    return `
      <article class="favorite-item">
        <div class="favorite-item__info">
          <span class="favorite-item__name">${escapeHTML(displayName)}</span>
          <span class="favorite-item__country">Saved destination</span>
        </div>
        <div class="favorite-item__actions">
          <button type="button" class="favorite-item__btn favorite-item__btn--load" data-favorite-load="${escapeHTML(favorite.name)}">
            Search
          </button>
          <button type="button" class="favorite-item__btn favorite-item__btn--remove" data-favorite-remove="${escapeHTML(favorite.id)}">
            Remove
          </button>
        </div>
      </article>
    `;
  }).join("");

  favoritesContent.innerHTML = `<div class="favorites-list">${items}</div>`;

  favoritesContent.querySelectorAll("[data-favorite-load]").forEach(function (button) {
    button.addEventListener("click", function () {
      destinationInput.value = button.getAttribute("data-favorite-load");
      handleSearch();
    });
  });

  favoritesContent.querySelectorAll("[data-favorite-remove]").forEach(function (button) {
    button.addEventListener("click", function () {
      removeFavorite(button.getAttribute("data-favorite-remove"));
    });
  });
}

function initTheme() {
  const theme = localStorage.getItem(STORAGE_KEYS.THEME) || "light";
  applyTheme(theme);
}

function toggleTheme() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const newTheme = isDark ? "light" : "dark";
  applyTheme(newTheme);
  localStorage.setItem(STORAGE_KEYS.THEME, newTheme);
}

function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    themeToggle.setAttribute("aria-label", "Switch to light mode");
  } else {
    document.documentElement.removeAttribute("data-theme");
    themeToggle.setAttribute("aria-label", "Switch to dark mode");
  }
}

function isRainyWeather(weatherCode) {
  return RAIN_WEATHER_CODES.has(weatherCode);
}

function isSnowyWeather(weatherCode) {
  return SNOW_WEATHER_CODES.has(weatherCode);
}

function isColdTemperature(celsius) {
  return celsius < 10;
}

function isHotTemperature(celsius) {
  return celsius > 28;
}

function isWindy(windSpeed) {
  return windSpeed > 8;
}

function getPackingSuggestions(current) {
  const suggestions = [];
  const temperature = current.temperature_2m;
  const weatherCode = current.weather_code;
  const windSpeed = current.wind_speed_10m;

  if (isRainyWeather(weatherCode)) {
    suggestions.push({ item: "Umbrella", icon: "☂️" });
    suggestions.push({ item: "Rain jacket", icon: "🧥" });
  }

  if (isSnowyWeather(weatherCode)) {
    suggestions.push({ item: "Warm boots", icon: "🥾" });
    suggestions.push({ item: "Gloves", icon: "🧤" });
    suggestions.push({ item: "Scarf", icon: "🧣" });
  }

  if (isColdTemperature(temperature)) {
    suggestions.push({ item: "Jacket", icon: "🧥" });
    suggestions.push({ item: "Warm layers", icon: "👕" });
  }

  if (isHotTemperature(temperature)) {
    suggestions.push({ item: "Sunscreen", icon: "🧴" });
    suggestions.push({ item: "Sunglasses", icon: "🕶️" });
    suggestions.push({ item: "Hat", icon: "🧢" });
  }

  if (isWindy(windSpeed)) {
    suggestions.push({ item: "Windbreaker", icon: "🌬️" });
  }

  if (weatherCode === 0 || weatherCode === 1) {
    if (!isHotTemperature(temperature)) {
      suggestions.push({ item: "Sunglasses", icon: "🕶️" });
    }
  }

  return dedupeSuggestions(suggestions);
}

function dedupeSuggestions(suggestions) {
  const seen = new Set();

  return suggestions.filter(function (suggestion) {
    if (seen.has(suggestion.item)) {
      return false;
    }

    seen.add(suggestion.item);
    return true;
  });
}

function buildPackingListHTML(suggestions) {
  if (suggestions.length === 0) {
    return `
      <div class="packing-list">
        <h4 class="packing-list__title">What to pack</h4>
        <p class="packing-list__item">You're all set — no special items needed.</p>
      </div>
    `;
  }

  const items = suggestions.map(function (suggestion) {
    return `<span class="packing-list__item">${suggestion.icon} ${escapeHTML(suggestion.item)}</span>`;
  }).join("");

  return `
    <div class="packing-list">
      <h4 class="packing-list__title">What to pack</h4>
      <div class="packing-list__items">${items}</div>
    </div>
  `;
}

function updateFavoriteButton(location) {
  const button = document.getElementById("favorite-btn");

  if (!button) {
    return;
  }

  const saved = isFavorite(location);
  button.textContent = saved ? "★ Saved" : "☆ Save destination";
  button.classList.toggle("is-saved", saved);
  button.setAttribute("aria-pressed", saved ? "true" : "false");
}

function renderWeather(location, current) {
  const { description, emoji } = getWeatherInfo(current.weather_code);
  const city = formatCityName(location);
  const temperature = Math.round(current.temperature_2m);
  const feelsLike = Math.round(current.apparent_temperature);
  const humidity = current.relative_humidity_2m;
  const windSpeed = current.wind_speed_10m;
  const feelsLikeText =
    typeof current.apparent_temperature === "number"
      ? ` · Feels like ${feelsLike}°C`
      : "";

  const packingSuggestions = getPackingSuggestions(current);
  const packingHTML = buildPackingListHTML(packingSuggestions);
  const saved = isFavorite(location);
  const favoriteLabel = saved ? "★ Saved" : "☆ Save destination";

  weatherContent.className = "weather-panel";
  weatherContent.innerHTML = `
    <article class="weather-card">
      <header class="weather-card__header">
        <h3 class="weather-card__city">${escapeHTML(city)}</h3>
        <p class="weather-card__description">${escapeHTML(description)}${feelsLikeText}</p>
      </header>
      <div class="weather-card__main">
        <span
          class="weather-card__icon"
          role="img"
          aria-label="${escapeHTML(description)}"
          style="font-size:5rem;line-height:100px;display:block;text-align:center;width:100px;height:100px"
        >${emoji}</span>
        <p class="weather-card__temp">${temperature}<span>°C</span></p>
      </div>
      <dl class="weather-card__stats">
        <div class="weather-card__stat">
          <dt>Humidity</dt>
          <dd>${humidity}%</dd>
        </div>
        <div class="weather-card__stat">
          <dt>Wind Speed</dt>
          <dd>${windSpeed} m/s</dd>
        </div>
      </dl>
      <div class="weather-card__actions">
        <button
          type="button"
          class="btn btn--secondary${saved ? " is-saved" : ""}"
          id="favorite-btn"
          aria-pressed="${saved ? "true" : "false"}"
        >${favoriteLabel}</button>
      </div>
      ${packingHTML}
    </article>
  `;

  document.getElementById("favorite-btn").addEventListener("click", function () {
    toggleFavorite(location);
  });
}

function renderAttractions(attractions) {
  const cards = attractions.map(function (attraction) {
    const imageHTML = attraction.image
      ? `<img class="attraction-card__image" src="${escapeHTML(attraction.image)}" alt="${escapeHTML(attraction.name)}" loading="lazy">`
      : `<div class="attraction-card__image attraction-card__image--placeholder" aria-hidden="true">📍</div>`;

    const ratingHTML = attraction.rating != null
      ? `<p class="attraction-card__rating">★ ${escapeHTML(String(attraction.rating))}</p>`
      : "";

    return `
      <article class="attraction-card">
        ${imageHTML}
        <div class="attraction-card__body">
          <h3 class="attraction-card__name">${escapeHTML(attraction.name)}</h3>
          <p class="attraction-card__description">${escapeHTML(attraction.description)}</p>
          ${ratingHTML}
          <a class="attraction-card__link" href="${escapeHTML(attraction.link)}" target="_blank" rel="noopener noreferrer">Learn more →</a>
        </div>
      </article>
    `;
  }).join("");

  attractionsContent.className = "attractions-panel";
  attractionsContent.innerHTML = `<div class="attractions-grid">${cards}</div>`;
}

function renderBudgetPanel(exchangeResult, baseCurrency) {
  let exchangeHTML;
  currentExchangeRate = null;

  if (!destinationCurrency) {
    exchangeHTML = `
      <div class="budget-exchange">
        <p class="budget-exchange__title">Exchange Rate</p>
        <p class="budget-exchange__rate">Currency not available for this destination.</p>
      </div>
    `;
  } else if (exchangeResult.status === "rejected" || !exchangeResult.value) {
    exchangeHTML = `
      <div class="budget-exchange">
        <p class="budget-exchange__title">Exchange Rate</p>
        <p class="budget-exchange__rate">Unable to load exchange rate right now.</p>
      </div>
    `;
  } else {
    const { base, target, rate, date } = exchangeResult.value;
    currentExchangeRate = exchangeResult.value;
    const formattedRate = rate < 0.01 ? rate.toFixed(6) : rate.toFixed(4);

    exchangeHTML = `
      <div class="budget-exchange">
        <p class="budget-exchange__title">Exchange Rate</p>
        <p class="budget-exchange__rate">1 ${escapeHTML(base)} = ${formattedRate} ${escapeHTML(target)}</p>
        <p class="budget-exchange__date">Rates updated: ${escapeHTML(date)}</p>
      </div>
    `;
  }

  const currencyOptions = BASE_CURRENCIES.map(function (code) {
    const selected = code === baseCurrency ? " selected" : "";
    return `<option value="${code}"${selected}>${code}</option>`;
  }).join("");

  budgetContent.className = "budget-panel";
  budgetContent.innerHTML = `
    <div class="budget-card">
      ${exchangeHTML}
      <form class="budget-form" id="budget-form" novalidate>
        <div class="budget-field budget-field--full">
          <label for="base-currency">Your base currency</label>
          <select id="base-currency" name="base-currency">
            ${currencyOptions}
          </select>
        </div>
        <div class="budget-field">
          <label for="trip-days">Number of days</label>
          <input type="number" id="trip-days" name="trip-days" min="1" step="1" value="7" required>
        </div>
        <div class="budget-field">
          <label for="hotel-budget">Hotel budget per day</label>
          <input type="number" id="hotel-budget" name="hotel-budget" min="0" step="0.01" value="80" required>
        </div>
        <div class="budget-field">
          <label for="food-budget">Food budget per day</label>
          <input type="number" id="food-budget" name="food-budget" min="0" step="0.01" value="40" required>
        </div>
        <div class="budget-field">
          <label for="transport-budget">Transport budget per day</label>
          <input type="number" id="transport-budget" name="transport-budget" min="0" step="0.01" value="20" required>
        </div>
        <p class="budget-form__error" id="budget-error" role="alert" hidden></p>
        <button type="submit" class="btn btn--primary budget-form__submit">Calculate total</button>
      </form>
      <div id="budget-result" hidden></div>
    </div>
  `;

  document.getElementById("budget-form").addEventListener("submit", handleBudgetSubmit);

  document.getElementById("base-currency").addEventListener("change", async function () {
    if (!destinationCurrency) {
      return;
    }

    const newBase = getSelectedBaseCurrency();

    try {
      const rate = await fetchExchangeRate(destinationCurrency, newBase);

      if (!rate) {
        currentExchangeRate = null;
        updateExchangeDisplay(null, newBase);
        return;
      }

      currentExchangeRate = rate;
      updateExchangeDisplay(rate, newBase);
    } catch {
      currentExchangeRate = null;
      updateExchangeDisplay(null, newBase);
    }
  });
}

function updateExchangeDisplay(rateData, baseCurrency) {
  const exchangeEl = budgetContent.querySelector(".budget-exchange");

  if (!exchangeEl || !destinationCurrency) {
    return;
  }

  if (!rateData) {
    exchangeEl.innerHTML = `
      <p class="budget-exchange__title">Exchange Rate</p>
      <p class="budget-exchange__rate">Unable to load exchange rate right now.</p>
    `;
    return;
  }

  const formattedRate = rateData.rate < 0.01 ? rateData.rate.toFixed(6) : rateData.rate.toFixed(4);

  exchangeEl.innerHTML = `
    <p class="budget-exchange__title">Exchange Rate</p>
    <p class="budget-exchange__rate">1 ${escapeHTML(rateData.base)} = ${formattedRate} ${escapeHTML(baseCurrency)}</p>
    <p class="budget-exchange__date">Rates updated: ${escapeHTML(rateData.date)}</p>
  `;
}

function handleBudgetSubmit(event) {
  event.preventDefault();

  const budgetError = document.getElementById("budget-error");
  const budgetResult = document.getElementById("budget-result");
  const baseCurrency = getSelectedBaseCurrency();

  const days = parseInt(document.getElementById("trip-days").value, 10);
  const hotelPerDay = parseFloat(document.getElementById("hotel-budget").value);
  const foodPerDay = parseFloat(document.getElementById("food-budget").value);
  const transportPerDay = parseFloat(document.getElementById("transport-budget").value);

  if (!Number.isFinite(days) || days < 1) {
    budgetError.textContent = "Please enter at least 1 day.";
    budgetError.hidden = false;
    budgetResult.hidden = true;
    return;
  }

  if (
    !Number.isFinite(hotelPerDay) || hotelPerDay < 0 ||
    !Number.isFinite(foodPerDay) || foodPerDay < 0 ||
    !Number.isFinite(transportPerDay) || transportPerDay < 0
  ) {
    budgetError.textContent = "Budget amounts must be zero or positive numbers.";
    budgetError.hidden = false;
    budgetResult.hidden = true;
    return;
  }

  budgetError.hidden = true;

  const dailyTotal = hotelPerDay + foodPerDay + transportPerDay;
  const tripTotal = dailyTotal * days;

  let convertedHTML = "";

  if (
    destinationCurrency &&
    baseCurrency !== destinationCurrency &&
    currentExchangeRate &&
    currentExchangeRate.target === baseCurrency
  ) {
    const totalInDestination = tripTotal / currentExchangeRate.rate;
    convertedHTML = `
      <div class="budget-result__row budget-result__row--converted">
        <span>Equivalent in ${escapeHTML(destinationCurrency)}</span>
        <span class="budget-result__value">${formatCurrency(totalInDestination, destinationCurrency)}</span>
      </div>
    `;
  }

  budgetResult.hidden = false;
  budgetResult.className = "budget-result";
  budgetResult.innerHTML = `
    <h3 class="budget-result__title">Estimated trip cost</h3>
    <div class="budget-result__rows">
      <div class="budget-result__row">
        <span>Hotel (${days} days)</span>
        <span class="budget-result__value">${formatCurrency(hotelPerDay * days, baseCurrency)}</span>
      </div>
      <div class="budget-result__row">
        <span>Food (${days} days)</span>
        <span class="budget-result__value">${formatCurrency(foodPerDay * days, baseCurrency)}</span>
      </div>
      <div class="budget-result__row">
        <span>Transport (${days} days)</span>
        <span class="budget-result__value">${formatCurrency(transportPerDay * days, baseCurrency)}</span>
      </div>
      <div class="budget-result__row">
        <span>Daily average</span>
        <span class="budget-result__value">${formatCurrency(dailyTotal, baseCurrency)}</span>
      </div>
      <div class="budget-result__row budget-result__row--total">
        <span>Total estimate</span>
        <span class="budget-result__value">${formatCurrency(tripTotal, baseCurrency)}</span>
      </div>
      ${convertedHTML}
    </div>
  `;
}

function showWeatherError(message) {
  weatherContent.className = "weather-panel weather-panel--error";
  weatherContent.innerHTML = `<p class="weather-panel__message" role="alert">${escapeHTML(message)}</p>`;
}

function showAttractionsError(message) {
  attractionsContent.className = "attractions-panel attractions-panel--error";
  attractionsContent.innerHTML = `<p class="attractions-panel__message" role="alert">${escapeHTML(message)}</p>`;
}

function showBudgetError(message) {
  budgetContent.className = "budget-panel budget-panel--error";
  budgetContent.innerHTML = `<p class="budget-panel__message" role="alert">${escapeHTML(message)}</p>`;
}

function resetBudgetPanel(message) {
  currentLocation = null;
  destinationCurrency = null;
  currentExchangeRate = null;
  budgetContent.className = "budget-panel budget-panel--error";
  budgetContent.innerHTML = `<p class="budget-panel__message" role="alert">${escapeHTML(message)}</p>`;
}

function setLoading(isLoading) {
  searchBtn.disabled = isLoading;
  searchBtn.classList.toggle("is-loading", isLoading);
  searchSpinner.hidden = !isLoading;
  searchBtnLabel.textContent = isLoading ? "Searching..." : "Search";
}
