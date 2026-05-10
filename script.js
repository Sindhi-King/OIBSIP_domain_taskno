/**
 * ═══════════════════════════════════════════════════════════════════
 *  SKYCAST PRO  —  script.js
 *  Full-featured weather app with OpenWeatherMap API
 *  Features: Search, Geolocation, Forecast, Charts, Voice, AQI,
 *            History, Favorites, Dark/Light mode, Predictions
 * ═══════════════════════════════════════════════════════════════════
 */

"use strict";

// ── CONFIGURATION ──────────────────────────────────────────────────────────
const CONFIG = {
  // ★ IMPORTANT: Replace with your free key from openweathermap.org
  API_KEY: "e034951135bd1b5cb58ae8635f450763",
  BASE:    "https://api.openweathermap.org/data/2.5",
  GEO:     "https://api.openweathermap.org/geo/1.0",
  MAX_HISTORY:   10,
  MAX_FAVORITES: 8,
};

// ── STATE ───────────────────────────────────────────────────────────────────
const STATE = {
  unit:          "C",        // "C" or "F"
  theme:         "dark",
  currentData:   null,
  currentCity:   "",
  history:       [],
  favorites:     [],
  isLoading:     false,
  recognition:   null,       // SpeechRecognition instance
};

// ── ELEMENT CACHE ───────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

const EL = {
  body:            document.body,
  html:            document.documentElement,
  bgScene:         $("bgScene"),
  clockTime:       $("clockTime"),
  clockDate:       $("clockDate"),
  cityInput:       $("cityInput"),
  searchBar:       $("searchBar"),
  searchBtn:       $("searchBtn"),
  searchClear:     $("searchClear"),
  searchHistory:   $("searchHistory"),
  historyList:     $("historyList"),
  clearHistory:    $("clearHistory"),
  locationBtn:     $("locationBtn"),
  favoritesRow:    $("favoritesRow"),
  favChips:        $("favChips"),
  favToggleBtn:    $("favToggleBtn"),
  favBtnText:      $("favBtnText"),
  loadingOverlay:  $("loadingOverlay"),
  loadingText:     $("loadingText"),
  errorCard:       $("errorCard"),
  errorMsg:        $("errorMsg"),
  weatherDashboard:$("weatherDashboard"),
  welcomeState:    $("welcomeState"),
  themeToggle:     $("themeToggle"),
  unitToggle:      $("unitToggle"),
  voiceBtn:        $("voiceBtn"),
  starsCanvas:     $("starsCanvas"),
  // Hero
  heroCity:        $("heroCity"),
  heroCountry:     $("heroCountry"),
  heroTemp:        $("heroTemp"),
  heroUnit:        $("heroUnit"),
  heroHigh:        $("heroHigh"),
  heroLow:         $("heroLow"),
  heroDesc:        $("heroDesc"),
  heroFeels:       $("heroFeels"),
  heroIcon:        $("heroIcon"),
  iconGlow:        $("iconGlow"),
  sunriseTime:     $("sunriseTime"),
  sunsetTime:      $("sunsetTime"),
  sunDot:          $("sunDot"),
  // Stats
  statHumidity:    $("statHumidity"),
  statWind:        $("statWind"),
  statPressure:    $("statPressure"),
  statVisibility:  $("statVisibility"),
  statClouds:      $("statClouds"),
  statUV:          $("statUV"),
  statDew:         $("statDew"),
  statAQI:         $("statAQI"),
  barHumidity:     $("barHumidity"),
  barClouds:       $("barClouds"),
  compassNeedle:   $("compassNeedle"),
  pressureArc:     $("pressureArc"),
  uvFill:          $("uvFill"),
  uvLabel:         $("uvLabel"),
  aqiPointer:      $("aqiPointer"),
  // Lists
  hourlyTrack:     $("hourlyTrack"),
  forecastList:    $("forecastList"),
  predictionGrid:  $("predictionGrid"),
};

// ── WEATHER CONDITION MAP ───────────────────────────────────────────────────
const WEATHER_MAP = {
  // id ranges → { icon, class, glow }
  thunderstorm: { ids: [200,299], icon:"⛈️",  cls:"weather-storm",  glow:"rgba(139,92,246,.4)" },
  drizzle:      { ids: [300,399], icon:"🌦️",  cls:"weather-rain",   glow:"rgba(59,130,246,.3)" },
  rain:         { ids: [500,531], icon:"🌧️",  cls:"weather-rain",   glow:"rgba(59,130,246,.4)" },
  snow:         { ids: [600,622], icon:"❄️",   cls:"weather-snow",   glow:"rgba(125,211,252,.4)" },
  atmosphere:   { ids: [701,781], icon:"🌫️",  cls:"weather-fog",    glow:"rgba(100,116,139,.3)" },
  clearDay:     { ids: [800,800], icon:"☀️",   cls:"weather-clear",  glow:"rgba(251,191,36,.5)" },
  clearNight:   { ids: [800,800], icon:"🌙",   cls:"weather-clear",  glow:"rgba(167,139,250,.4)" },
  fewClouds:    { ids: [801,801], icon:"⛅",   cls:"weather-cloudy", glow:"rgba(100,116,139,.3)" },
  clouds:       { ids: [802,804], icon:"☁️",   cls:"weather-cloudy", glow:"rgba(100,116,139,.3)" },
};

const WEATHER_THEMES = {
  "weather-storm":  { orb1:"#4c1d95", orb2:"#1e1b4b", orb3:"#6d28d9" },
  "weather-rain":   { orb1:"#1e40af", orb2:"#1d4ed8", orb3:"#0284c7" },
  "weather-snow":   { orb1:"#0ea5e9", orb2:"#7dd3fc", orb3:"#bae6fd" },
  "weather-fog":    { orb1:"#64748b", orb2:"#475569", orb3:"#334155" },
  "weather-clear":  { orb1:"#b45309", orb2:"#d97706", orb3:"#1d4ed8" },
  "weather-cloudy": { orb1:"#334155", orb2:"#475569", orb3:"#1e293b" },
};

const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const AQI_LABELS = ["","Good","Fair","Moderate","Poor","Very Poor"];
const AQI_COLORS = ["","#10b981","#84cc16","#f59e0b","#f97316","#ef4444"];

// ═══════════════════════════════════════════════════════════════════════════
//  CLOCK
// ═══════════════════════════════════════════════════════════════════════════
function updateClock() {
  const now = new Date();
  const hh  = String(now.getHours()).padStart(2,"0");
  const mm  = String(now.getMinutes()).padStart(2,"0");
  const ss  = String(now.getSeconds()).padStart(2,"0");
  EL.clockTime.textContent = `${hh}:${mm}:${ss}`;
  EL.clockDate.textContent = `${DAYS[now.getDay()].slice(0,3)}, ${MONTHS[now.getMonth()]} ${now.getDate()} ${now.getFullYear()}`;
}
setInterval(updateClock, 1000);
updateClock();

// ═══════════════════════════════════════════════════════════════════════════
//  STAR FIELD
// ═══════════════════════════════════════════════════════════════════════════
function initStars() {
  const canvas = EL.starsCanvas;
  const ctx    = canvas.getContext("2d");
  let stars    = [];
  let W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function createStars() {
    stars = [];
    const count = Math.floor((W * H) / 5000);
    for (let i = 0; i < count; i++) {
      stars.push({
        x:     Math.random() * W,
        y:     Math.random() * H,
        r:     Math.random() * 1.5 + 0.3,
        speed: Math.random() * 0.15 + 0.05,
        phase: Math.random() * Math.PI * 2,
        opacity: Math.random() * 0.6 + 0.2,
      });
    }
  }

  let frame = 0;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    frame++;
    for (const s of stars) {
      const twinkle = s.opacity * (0.5 + 0.5 * Math.sin(frame * s.speed + s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,220,255,${twinkle})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener("resize", () => { resize(); createStars(); });
  resize();
  createStars();
  draw();
}

// ═══════════════════════════════════════════════════════════════════════════
//  THEME
// ═══════════════════════════════════════════════════════════════════════════
function applyTheme(theme) {
  STATE.theme = theme;
  EL.html.setAttribute("data-theme", theme);
  localStorage.setItem("skycast-theme", theme);
}

function toggleTheme() {
  applyTheme(STATE.theme === "dark" ? "light" : "dark");
}

function applyWeatherClass(cls) {
  const weatherClasses = Object.values(WEATHER_MAP).map(m => m.cls).filter(Boolean);
  EL.body.classList.remove(...[...new Set(weatherClasses)]);
  if (cls) EL.body.classList.add(cls);

  // Animate orbs
  const theme = WEATHER_THEMES[cls];
  if (theme) {
    EL.bgScene.style.setProperty("--orb1", theme.orb1);
    EL.bgScene.style.setProperty("--orb2", theme.orb2);
    EL.bgScene.style.setProperty("--orb3", theme.orb3);
    // Apply via CSS vars dynamically
    document.documentElement.style.setProperty("--orb1", theme.orb1);
    document.documentElement.style.setProperty("--orb2", theme.orb2);
    document.documentElement.style.setProperty("--orb3", theme.orb3);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  UNIT CONVERSION
// ═══════════════════════════════════════════════════════════════════════════
function toDisplay(tempC) {
  if (STATE.unit === "F") return Math.round(tempC * 9/5 + 32);
  return Math.round(tempC);
}
function unitSuffix() { return STATE.unit === "F" ? "°F" : "°C"; }

// ═══════════════════════════════════════════════════════════════════════════
//  WEATHER ICON LOOKUP
// ═══════════════════════════════════════════════════════════════════════════
function getWeatherInfo(id, isNight) {
  if (id >= 200 && id <= 299) return WEATHER_MAP.thunderstorm;
  if (id >= 300 && id <= 399) return WEATHER_MAP.drizzle;
  if (id >= 500 && id <= 531) return WEATHER_MAP.rain;
  if (id >= 600 && id <= 622) return WEATHER_MAP.snow;
  if (id >= 701 && id <= 781) return WEATHER_MAP.atmosphere;
  if (id === 800) return isNight ? WEATHER_MAP.clearNight : WEATHER_MAP.clearDay;
  if (id === 801) return WEATHER_MAP.fewClouds;
  return WEATHER_MAP.clouds;
}

function isNightTime(dt, sunrise, sunset) {
  return dt < sunrise || dt > sunset;
}

// ═══════════════════════════════════════════════════════════════════════════
//  FETCH HELPERS
// ═══════════════════════════════════════════════════════════════════════════
async function apiFetch(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

async function fetchByCity(city) {
  // Geocode
  const geo = await apiFetch(
    `${CONFIG.GEO}/direct?q=${encodeURIComponent(city)}&limit=1&appid=${CONFIG.API_KEY}`
  );
  if (!geo.length) throw new Error(`City "${city}" not found. Please check the spelling.`);
  return fetchByCoords(geo[0].lat, geo[0].lon, geo[0].name, geo[0].country);
}

async function fetchByCoords(lat, lon, cityName, country) {
  const [current, forecast, air] = await Promise.all([
    apiFetch(`${CONFIG.BASE}/weather?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}&units=metric`),
    apiFetch(`${CONFIG.BASE}/forecast?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}&units=metric`),
    apiFetch(`${CONFIG.BASE}/air_pollution?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}`),
  ]);
  return { current, forecast, air, cityName: cityName || current.name, country: country || current.sys?.country || "" };
}

// ═══════════════════════════════════════════════════════════════════════════
//  LOADING STATE
// ═══════════════════════════════════════════════════════════════════════════
function showLoading(msg = "Fetching weather data…") {
  STATE.isLoading = true;
  EL.loadingText.textContent = msg;
  EL.loadingOverlay.classList.add("active");
  EL.weatherDashboard.classList.remove("show");
  EL.welcomeState.style.display = "none";
  EL.errorCard.classList.remove("show");
}

function hideLoading() {
  STATE.isLoading = false;
  EL.loadingOverlay.classList.remove("active");
}

function showError(msg) {
  EL.errorMsg.textContent = msg;
  EL.errorCard.classList.add("show");
  EL.welcomeState.style.display = "none";
}

function hideError() {
  EL.errorCard.classList.remove("show");
}

// ═══════════════════════════════════════════════════════════════════════════
//  SEARCH HISTORY
// ═══════════════════════════════════════════════════════════════════════════
function loadHistory() {
  STATE.history = JSON.parse(localStorage.getItem("skycast-history") || "[]");
  renderHistory();
}

function saveHistory(city) {
  STATE.history = [city, ...STATE.history.filter(c => c.toLowerCase() !== city.toLowerCase())]
    .slice(0, CONFIG.MAX_HISTORY);
  localStorage.setItem("skycast-history", JSON.stringify(STATE.history));
  renderHistory();
}

function renderHistory() {
  EL.historyList.innerHTML = "";
  if (!STATE.history.length) {
    EL.searchHistory.classList.remove("open");
    return;
  }
  STATE.history.forEach(city => {
    const li = document.createElement("li");
    li.textContent = city;
    li.addEventListener("click", () => {
      EL.cityInput.value = city;
      EL.searchHistory.classList.remove("open");
      doSearch(city);
    });
    EL.historyList.appendChild(li);
  });
}

function clearHistory() {
  STATE.history = [];
  localStorage.removeItem("skycast-history");
  EL.historyList.innerHTML = "";
  EL.searchHistory.classList.remove("open");
}

// ═══════════════════════════════════════════════════════════════════════════
//  FAVORITES
// ═══════════════════════════════════════════════════════════════════════════
function loadFavorites() {
  STATE.favorites = JSON.parse(localStorage.getItem("skycast-favorites") || "[]");
  renderFavorites();
}

function toggleFavorite() {
  const city = STATE.currentCity;
  if (!city) return;
  const idx = STATE.favorites.findIndex(f => f.toLowerCase() === city.toLowerCase());
  if (idx === -1) {
    if (STATE.favorites.length >= CONFIG.MAX_FAVORITES) {
      STATE.favorites.pop();
    }
    STATE.favorites.unshift(city);
    EL.favBtnText.textContent = "Saved ✓";
    EL.favToggleBtn.classList.add("saved");
  } else {
    STATE.favorites.splice(idx, 1);
    EL.favBtnText.textContent = "Save City";
    EL.favToggleBtn.classList.remove("saved");
  }
  localStorage.setItem("skycast-favorites", JSON.stringify(STATE.favorites));
  renderFavorites();
}

function renderFavorites() {
  EL.favChips.innerHTML = "";
  EL.favoritesRow.style.display = STATE.favorites.length ? "flex" : "none";
  STATE.favorites.forEach(city => {
    const chip = document.createElement("div");
    chip.className = "fav-chip";
    chip.innerHTML = `<span>${city}</span><span class="fav-chip-del" data-city="${city}">✕</span>`;
    chip.querySelector("span:first-child").addEventListener("click", () => doSearch(city));
    chip.querySelector(".fav-chip-del").addEventListener("click", e => {
      e.stopPropagation();
      STATE.favorites = STATE.favorites.filter(f => f.toLowerCase() !== city.toLowerCase());
      localStorage.setItem("skycast-favorites", JSON.stringify(STATE.favorites));
      if (STATE.currentCity.toLowerCase() === city.toLowerCase()) {
        EL.favBtnText.textContent = "Save City";
        EL.favToggleBtn.classList.remove("saved");
      }
      renderFavorites();
    });
    EL.favChips.appendChild(chip);
  });
  // Update save button state
  if (STATE.currentCity) {
    const isSaved = STATE.favorites.some(f => f.toLowerCase() === STATE.currentCity.toLowerCase());
    EL.favBtnText.textContent = isSaved ? "Saved ✓" : "Save City";
    EL.favToggleBtn.classList.toggle("saved", isSaved);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  RENDER WEATHER
// ═══════════════════════════════════════════════════════════════════════════
function renderWeather(data) {
  const { current, forecast, air, cityName, country } = data;
  STATE.currentData = data;
  STATE.currentCity = cityName;

  const cur    = current;
  const isNight = isNightTime(cur.dt, cur.sys.sunrise, cur.sys.sunset);
  const winfo   = getWeatherInfo(cur.weather[0].id, isNight);

  // ── Apply weather theme
  applyWeatherClass(winfo.cls);

  // ── Hero
  EL.heroCity.textContent    = cityName;
  EL.heroCountry.textContent = country;
  EL.heroTemp.textContent    = toDisplay(cur.main.temp);
  EL.heroUnit.textContent    = unitSuffix();
  EL.heroHigh.textContent    = toDisplay(cur.main.temp_max) + unitSuffix();
  EL.heroLow.textContent     = toDisplay(cur.main.temp_min) + unitSuffix();
  EL.heroDesc.textContent    = cur.weather[0].description;
  EL.heroFeels.textContent   = toDisplay(cur.main.feels_like) + unitSuffix();
  EL.heroIcon.textContent    = winfo.icon;
  EL.iconGlow.style.background = `radial-gradient(circle, ${winfo.glow} 0%, transparent 70%)`;

  // Animate icon
  EL.heroIcon.style.animation = "none";
  requestAnimationFrame(() => {
    EL.heroIcon.style.animation = "";
  });

  // Sunrise / Sunset
  const srDate = new Date(cur.sys.sunrise * 1000);
  const ssDate = new Date(cur.sys.sunset  * 1000);
  EL.sunriseTime.textContent = fmtTime(srDate);
  EL.sunsetTime.textContent  = fmtTime(ssDate);
  animateSunArc(cur.dt, cur.sys.sunrise, cur.sys.sunset);

  // ── Stats
  EL.statHumidity.textContent  = cur.main.humidity + "%";
  EL.statWind.textContent      = Math.round(cur.wind.speed * 3.6) + " km/h";
  EL.statPressure.textContent  = cur.main.pressure + " hPa";
  EL.statVisibility.textContent = cur.visibility
    ? (cur.visibility / 1000).toFixed(1) + " km"
    : "N/A";
  EL.statClouds.textContent    = cur.clouds.all + "%";
  EL.statDew.textContent       = toDisplay(calcDewPoint(cur.main.temp, cur.main.humidity)) + unitSuffix();

  // Humidity bar
  setTimeout(() => {
    EL.barHumidity.style.width = cur.main.humidity + "%";
    EL.barClouds.style.width   = cur.clouds.all + "%";
  }, 300);

  // Wind compass
  setTimeout(() => {
    EL.compassNeedle.style.transform = `translate(-50%, -100%) rotate(${cur.wind.deg || 0}deg)`;
  }, 400);

  // Pressure arc (range 950–1050 hPa)
  const pressRatio = Math.min(1, Math.max(0, (cur.main.pressure - 950) / 100));
  setTimeout(() => {
    const total = 150.8;
    EL.pressureArc.style.strokeDashoffset = total - (total * pressRatio);
  }, 400);

  // UV Index (simulated from time + clouds since free tier doesn't include UV)
  const uvEst = estimateUV(new Date(cur.dt * 1000), cur.clouds.all);
  renderUV(uvEst);

  // AQI
  if (air && air.list && air.list[0]) {
    renderAQI(air.list[0].main.aqi);
  }

  // ── Hourly
  renderHourly(forecast.list);

  // ── 7-Day forecast
  renderForecast(forecast.list);

  // ── Predictions
  renderPredictions(cur, uvEst);

  // ── Favorites sync
  renderFavorites();

  // Show dashboard
  EL.weatherDashboard.classList.add("show");
  EL.welcomeState.style.display = "none";
}

// ── Time formatting ─────────────────────────────────────────────────────────
function fmtTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ── Dew point (Magnus formula) ──────────────────────────────────────────────
function calcDewPoint(tempC, humidity) {
  const a = 17.27, b = 237.7;
  const alpha = ((a * tempC) / (b + tempC)) + Math.log(humidity / 100);
  return (b * alpha) / (a - alpha);
}

// ── UV estimate ─────────────────────────────────────────────────────────────
function estimateUV(date, cloudPct) {
  const h = date.getHours() + date.getMinutes() / 60;
  const base = Math.max(0, 10 * Math.sin(Math.PI * (h - 6) / 12));
  return +(base * (1 - cloudPct / 150)).toFixed(1);
}

function renderUV(uv) {
  EL.statUV.textContent = uv.toFixed(1);
  const pct = Math.min(1, uv / 11);
  setTimeout(() => {
    EL.uvFill.style.left = (pct * 100) + "%";
  }, 400);

  let label, color;
  if (uv < 3)  { label = "Low";       color = "#10b981"; }
  else if (uv < 6)  { label = "Moderate"; color = "#f59e0b"; }
  else if (uv < 8)  { label = "High";     color = "#f97316"; }
  else if (uv < 11) { label = "Very High";color = "#ef4444"; }
  else              { label = "Extreme";  color = "#a855f7"; }
  EL.uvLabel.textContent = label;
  EL.statUV.style.color  = color;
}

function renderAQI(aqi) {
  const label = AQI_LABELS[aqi] || "Unknown";
  const color = AQI_COLORS[aqi] || "#94a3b8";
  EL.statAQI.textContent   = `${label}`;
  EL.statAQI.style.background = color + "25";
  EL.statAQI.style.border  = `1px solid ${color}50`;
  EL.statAQI.style.color   = color;
  // Move pointer (5 segments, each 20%)
  setTimeout(() => {
    EL.aqiPointer.style.left = ((aqi - 1) * 20 + 10) + "%";
  }, 400);
}

// ── Sun arc animation ────────────────────────────────────────────────────────
function animateSunArc(nowTs, sunriseTs, sunsetTs) {
  const now  = Math.max(sunriseTs, Math.min(sunsetTs, nowTs));
  const t    = (now - sunriseTs) / (sunsetTs - sunriseTs);
  // Parabola: x from 10→110, y from 58 following arc
  const x  = 10 + t * 100;
  const yA = 58 - 53 * Math.sin(Math.PI * t); // arc peak at y=5
  const dot = EL.sunDot;
  dot.setAttribute("cx", x.toFixed(1));
  dot.setAttribute("cy", yA.toFixed(1));
}

// ═══════════════════════════════════════════════════════════════════════════
//  HOURLY FORECAST
// ═══════════════════════════════════════════════════════════════════════════
function renderHourly(list) {
  EL.hourlyTrack.innerHTML = "";
  const now  = Math.floor(Date.now() / 1000);
  let shown  = 0;

  for (const item of list) {
    if (shown >= 9) break;
    const dt   = item.dt;
    const date = new Date(dt * 1000);
    const isNow  = shown === 0;
    const winfo  = getWeatherInfo(item.weather[0].id, false);
    const pop    = Math.round((item.pop || 0) * 100);
    const temp   = toDisplay(item.main.temp);

    const card = document.createElement("div");
    card.className = `hourly-card glass-panel${isNow ? " now" : ""}`;
    card.innerHTML = `
      <span class="hourly-time">${isNow ? "Now" : fmtTime(date)}</span>
      <span class="hourly-icon">${winfo.icon}</span>
      <span class="hourly-temp">${temp}${unitSuffix()}</span>
      ${pop > 0 ? `<span class="hourly-pop">💧${pop}%</span>` : ""}
    `;
    EL.hourlyTrack.appendChild(card);
    shown++;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  7-DAY FORECAST
// ═══════════════════════════════════════════════════════════════════════════
function renderForecast(list) {
  // Group by day
  const days = {};
  for (const item of list) {
    const d = new Date(item.dt * 1000);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (!days[key]) days[key] = [];
    days[key].push(item);
  }

  const dayKeys = Object.keys(days).slice(0, 7);
  const today   = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;

  EL.forecastList.innerHTML = "";

  dayKeys.forEach((key, i) => {
    const items   = days[key];
    const midItem = items[Math.floor(items.length / 2)];
    const d       = new Date(midItem.dt * 1000);
    const isToday = key === todayKey;

    const hi  = Math.max(...items.map(x => x.main.temp_max));
    const lo  = Math.min(...items.map(x => x.main.temp_min));
    const pop = Math.round(Math.max(...items.map(x => (x.pop || 0))) * 100);
    const winfo = getWeatherInfo(midItem.weather[0].id, false);

    // Temp bar: normalize across the week
    const range = hi - lo;
    const barW  = range > 2 ? 60 : 30;

    const row = document.createElement("div");
    row.className = "forecast-row glass-panel";
    row.innerHTML = `
      <span class="fc-day ${isToday ? "today" : ""}">${isToday ? "Today" : DAYS[d.getDay()].slice(0,3)}</span>
      <span class="fc-icon">${winfo.icon}</span>
      <span class="fc-desc">${midItem.weather[0].description}</span>
      ${pop > 0 ? `<span class="fc-pop">💧 ${pop}%</span>` : `<span class="fc-pop"></span>`}
      <span class="fc-lo">${toDisplay(lo)}${unitSuffix()}</span>
      <div class="fc-bar-wrap"><div class="fc-bar" style="width:${barW}%"></div></div>
      <span class="fc-hi">${toDisplay(hi)}${unitSuffix()}</span>
    `;
    EL.forecastList.appendChild(row);
  });
}

// ═══════════════════════════════════════════════════════════════════════════
//  PREDICTIONS
// ═══════════════════════════════════════════════════════════════════════════
function renderPredictions(cur, uv) {
  const temp     = cur.main.temp;
  const humidity = cur.main.humidity;
  const wind     = cur.wind.speed * 3.6;  // m/s → km/h
  const clouds   = cur.clouds.all;
  const pressure = cur.main.pressure;
  const desc     = cur.weather[0].description.toLowerCase();

  // Rain probability
  let rainScore = 0;
  if (humidity > 85)      rainScore += 30;
  else if (humidity > 70) rainScore += 15;
  if (clouds > 80)        rainScore += 25;
  else if (clouds > 60)   rainScore += 10;
  if (pressure < 1005)    rainScore += 20;
  if (desc.includes("rain") || desc.includes("drizzle")) rainScore += 40;
  if (desc.includes("thunder")) rainScore += 50;
  rainScore = Math.min(95, rainScore);

  // Temperature comfort
  let tempLabel, tempDetail, tempColor;
  if (temp > 38)      { tempLabel="🔥 Extreme Heat";  tempDetail="Dangerous — stay cool & hydrated"; tempColor="#ef4444"; }
  else if (temp > 32) { tempLabel="☀️ Hot Day";       tempDetail="Stay in shade & drink water";       tempColor="#f97316"; }
  else if (temp > 25) { tempLabel="🌤️ Warm & Pleasant"; tempDetail="Great weather for outdoor activities"; tempColor="#f59e0b"; }
  else if (temp > 18) { tempLabel="😊 Comfortable";   tempDetail="Ideal conditions all day";          tempColor="#10b981"; }
  else if (temp > 10) { tempLabel="🧥 Cool";          tempDetail="Carry a light jacket";              tempColor="#06b6d4"; }
  else if (temp > 0)  { tempLabel="❄️ Cold Day";      tempDetail="Dress warmly — it's chilly";        tempColor="#3b82f6"; }
  else               { tempLabel="🥶 Freezing";        tempDetail="Extreme cold — limit outdoor time"; tempColor="#8b5cf6"; }

  // Wind
  let windLabel, windDetail, windColor, windPct;
  if (wind > 75)      { windLabel="🌪️ Storm Force";   windDetail="Dangerous — stay indoors!";         windColor="#ef4444"; windPct=100; }
  else if (wind > 50) { windLabel="🌀 Very Windy";    windDetail="Difficult walking conditions";       windColor="#f97316"; windPct=80; }
  else if (wind > 30) { windLabel="💨 Windy Day";     windDetail="Hold onto your hat!";               windColor="#f59e0b"; windPct=60; }
  else if (wind > 15) { windLabel="🍃 Breezy";        windDetail="Refreshing light breeze";           windColor="#10b981"; windPct=35; }
  else               { windLabel="😌 Calm";            windDetail="Minimal wind conditions";           windColor="#06b6d4"; windPct=10; }

  // Outdoor score
  let outScore = 100;
  if (rainScore > 60) outScore -= 40;
  if (temp > 38)      outScore -= 30;
  if (temp < 0)       outScore -= 30;
  if (wind > 50)      outScore -= 25;
  if (humidity > 85)  outScore -= 15;
  if (uv > 8)         outScore -= 10;
  outScore = Math.max(0, Math.min(100, outScore));
  let outLabel, outColor;
  if (outScore >= 80) { outLabel="🎉 Perfect for Outdoors"; outColor="#10b981"; }
  else if (outScore >= 60) { outLabel="👍 Good Conditions"; outColor="#f59e0b"; }
  else if (outScore >= 40) { outLabel="⚠️ Fair — Be Cautious"; outColor="#f97316"; }
  else { outLabel="🏠 Stay Indoors"; outColor="#ef4444"; }

  const predictions = [
    {
      icon:"🌧️", label:"Rain Possibility",
      value: `${rainScore}%`,
      detail: rainScore > 70 ? "Very likely — carry an umbrella!" : rainScore > 40 ? "Possible showers" : "Unlikely today",
      color: rainScore > 40 ? "#3b82f6" : "#10b981",
      pct: rainScore,
    },
    {
      icon:"🌡️", label:"Temperature Feel",
      value: tempLabel,
      detail: tempDetail,
      color: tempColor,
      pct: Math.min(100, Math.max(0, (temp + 10) / 50 * 100)),
    },
    {
      icon:"💨", label:"Wind Conditions",
      value: windLabel,
      detail: windDetail + ` (${wind.toFixed(0)} km/h)`,
      color: windColor,
      pct: windPct,
    },
    {
      icon:"💧", label:"Humidity Comfort",
      value: humidity > 75 ? "Muggy" : humidity > 55 ? "Humid" : humidity > 35 ? "Comfortable" : "Dry",
      detail: humidity > 75 ? "High humidity — may feel warmer" : humidity < 30 ? "Low humidity — stay hydrated" : "Comfortable humidity levels",
      color: humidity > 75 ? "#f97316" : "#10b981",
      pct: humidity,
    },
    {
      icon:"🌿", label:"Outdoor Score",
      value: `${outScore}/100`,
      detail: outLabel,
      color: outColor,
      pct: outScore,
    },
    {
      icon:"☀️", label:"UV Risk",
      value: uv < 3 ? "Low" : uv < 6 ? "Moderate" : uv < 8 ? "High" : "Very High",
      detail: uv >= 6 ? "Apply SPF 50+ sunscreen" : uv >= 3 ? "Consider sunscreen" : "No special precautions needed",
      color: uv >= 8 ? "#ef4444" : uv >= 6 ? "#f97316" : uv >= 3 ? "#f59e0b" : "#10b981",
      pct: Math.min(100, uv / 11 * 100),
    },
  ];

  EL.predictionGrid.innerHTML = "";
  predictions.forEach((p, i) => {
    const card = document.createElement("div");
    card.className = "pred-card glass-panel";
    card.style.setProperty("--pred-color", p.color);
    card.innerHTML = `
      <div class="pred-header">
        <span class="pred-icon">${p.icon}</span>
        <span class="pred-label">${p.label}</span>
      </div>
      <div class="pred-value">${p.value}</div>
      <div class="pred-detail">${p.detail}</div>
      <div class="pred-bar-wrap"><div class="pred-bar" data-pct="${p.pct}"></div></div>
    `;
    EL.predictionGrid.appendChild(card);
    // Animate bar with delay
    setTimeout(() => {
      card.querySelector(".pred-bar").style.width = p.pct + "%";
    }, 400 + i * 100);
  });
}

// ═══════════════════════════════════════════════════════════════════════════
//  MAIN SEARCH FLOW
// ═══════════════════════════════════════════════════════════════════════════
async function doSearch(city) {
  if (STATE.isLoading) return;
  const q = (city || EL.cityInput.value).trim();
  if (!q) return;

  EL.cityInput.value = q;
  EL.searchHistory.classList.remove("open");
  hideError();
  showLoading(`Fetching weather for "${q}"…`);

  try {
    const data = await fetchByCity(q);
    hideLoading();
    renderWeather(data);
    saveHistory(q);
  } catch (err) {
    hideLoading();
    showError(err.message || "Something went wrong. Please try again.");
    console.error("Search error:", err);
  }
}

async function doGeoSearch() {
  if (STATE.isLoading) return;
  if (!navigator.geolocation) {
    showError("Geolocation is not supported by your browser.");
    return;
  }
  showLoading("Detecting your location…");
  navigator.geolocation.getCurrentPosition(
    async ({ coords: { latitude, longitude } }) => {
      try {
        const data = await fetchByCoords(latitude, longitude);
        hideLoading();
        renderWeather(data);
        saveHistory(data.cityName);
        EL.cityInput.value = data.cityName;
      } catch (err) {
        hideLoading();
        showError(err.message || "Failed to fetch weather for your location.");
      }
    },
    err => {
      hideLoading();
      showError("Location access denied. Please search manually.");
    }
  );
}

function quickSearch(city) {
  EL.cityInput.value = city;
  doSearch(city);
}

// ═══════════════════════════════════════════════════════════════════════════
//  VOICE SEARCH
// ═══════════════════════════════════════════════════════════════════════════
function initVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    EL.voiceBtn.title = "Voice search not supported in this browser";
    EL.voiceBtn.style.opacity = ".4";
    return;
  }

  const rec = new SpeechRecognition();
  rec.lang  = "en-US";
  rec.interimResults = false;
  STATE.recognition = rec;

  rec.onresult = e => {
    const transcript = e.results[0][0].transcript;
    EL.cityInput.value = transcript;
    EL.voiceBtn.classList.remove("listening");
    doSearch(transcript);
  };

  rec.onerror = () => {
    EL.voiceBtn.classList.remove("listening");
  };

  rec.onend = () => {
    EL.voiceBtn.classList.remove("listening");
  };

  EL.voiceBtn.addEventListener("click", () => {
    if (EL.voiceBtn.classList.contains("listening")) {
      rec.stop();
      EL.voiceBtn.classList.remove("listening");
    } else {
      rec.start();
      EL.voiceBtn.classList.add("listening");
    }
  });
}

// ═══════════════════════════════════════════════════════════════════════════
//  UNIT TOGGLE
// ═══════════════════════════════════════════════════════════════════════════
function setUnit(unit) {
  STATE.unit = unit;
  localStorage.setItem("skycast-unit", unit);
  $$(".unit-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.unit === unit);
  });
  // Re-render if data exists
  if (STATE.currentData) renderWeather(STATE.currentData);
}

// ═══════════════════════════════════════════════════════════════════════════
//  EVENT LISTENERS
// ═══════════════════════════════════════════════════════════════════════════
function bindEvents() {
  // Search
  EL.searchBtn.addEventListener("click", () => doSearch());
  EL.cityInput.addEventListener("keydown", e => {
    if (e.key === "Enter") doSearch();
  });

  // Clear button
  EL.cityInput.addEventListener("input", () => {
    const hasVal = EL.cityInput.value.length > 0;
    EL.searchClear.classList.toggle("visible", hasVal);

    // Show history when typing
    if (hasVal && STATE.history.length) {
      const q = EL.cityInput.value.toLowerCase();
      EL.historyList.querySelectorAll("li").forEach(li => {
        li.style.display = li.textContent.toLowerCase().includes(q) ? "" : "none";
      });
      EL.searchHistory.classList.add("open");
    } else {
      EL.searchHistory.classList.remove("open");
    }
  });

  EL.searchClear.addEventListener("click", () => {
    EL.cityInput.value = "";
    EL.searchClear.classList.remove("visible");
    EL.searchHistory.classList.remove("open");
    EL.cityInput.focus();
  });

  // Show history on focus
  EL.cityInput.addEventListener("focus", () => {
    if (STATE.history.length && !EL.cityInput.value) {
      EL.historyList.querySelectorAll("li").forEach(li => li.style.display = "");
      EL.searchHistory.classList.add("open");
    }
  });

  // Close history on outside click
  document.addEventListener("click", e => {
    if (!EL.searchBar.contains(e.target) && !EL.searchHistory.contains(e.target)) {
      EL.searchHistory.classList.remove("open");
    }
  });

  // Clear history
  EL.clearHistory.addEventListener("click", clearHistory);

  // Location
  EL.locationBtn.addEventListener("click", doGeoSearch);

  // Theme
  EL.themeToggle.addEventListener("click", toggleTheme);

  // Unit toggle
  EL.unitToggle.querySelectorAll(".unit-btn").forEach(btn => {
    btn.addEventListener("click", () => setUnit(btn.dataset.unit));
  });

  // Favorites
  EL.favToggleBtn.addEventListener("click", toggleFavorite);
}

// ═══════════════════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════════════════
function init() {
  // Restore preferences
  const savedTheme = localStorage.getItem("skycast-theme") || "dark";
  const savedUnit  = localStorage.getItem("skycast-unit")  || "C";
  applyTheme(savedTheme);
  setUnit(savedUnit);

  loadHistory();
  loadFavorites();
  initStars();
  initVoice();
  bindEvents();

  // Show welcome state
  EL.weatherDashboard.classList.remove("show");
  EL.welcomeState.style.display = "flex";
  EL.favoritesRow.style.display = STATE.favorites.length ? "flex" : "none";
}

// ─ Kick off ──────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", init);
