const codeText = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Dense drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy rain showers",
  95: "Thunderstorm",
};

const REGION_ABBREVIATIONS = {
  mp: "madhya pradesh",
  mh: "maharashtra",
  up: "uttar pradesh",
  rj: "rajasthan",
  gj: "gujarat",
  ka: "karnataka",
  tn: "tamil nadu",
  ap: "andhra pradesh",
  ts: "telangana",
  dl: "delhi",
  hr: "haryana",
  pb: "punjab",
  wb: "west bengal",
  br: "bihar",
  jh: "jharkhand",
  od: "odisha",
  or: "odisha",
  cg: "chhattisgarh",
  uk: "uttarakhand",
  hp: "himachal pradesh",
  ga: "goa",
  kl: "kerala",
  as: "assam",
};

const COUNTRY_ABBREVIATIONS = {
  in: "india",
  ind: "india",
  us: "united states",
  usa: "united states",
  uk: "united kingdom",
  gb: "united kingdom",
  uae: "united arab emirates",
  au: "australia",
  ca: "canada",
  sg: "singapore",
  de: "germany",
  fr: "france",
};

export function normalizeLocationToken(val) {
  return String(val || "")
    .toLowerCase()
    .replace(/\./g, " ")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeLocationKey(place) {
  return String(place || "")
    .split(",")
    .map((p) => normalizeLocationToken(p))
    .filter(Boolean)
    .join(", ");
}

export function parseLocationParts(place) {
  const raw = String(place || "").trim();
  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const city = parts[0] || "";
  const contextTokens = parts.slice(1).map((token) => {
    const norm = normalizeLocationToken(token);
    return REGION_ABBREVIATIONS[norm] || COUNTRY_ABBREVIATIONS[norm] || norm;
  });
  return {
    raw,
    city,
    cityNormalized: normalizeLocationToken(city),
    contextTokens: contextTokens.filter(Boolean),
    parts,
  };
}

function tokenMatchesField(token, fieldValue) {
  const normField = normalizeLocationToken(fieldValue);
  if (!token || !normField) return false;
  if (normField === token) return true;
  if (normField.includes(token) || (token.length >= 4 && token.includes(normField))) {
    return true;
  }
  return false;
}

export function scoreGeocodeCandidate(candidate, parsedLocation) {
  if (!candidate || !parsedLocation?.city) return { score: -1, matchedContextCount: 0 };

  const cityNorm = parsedLocation.cityNormalized;
  const candNameNorm = normalizeLocationToken(candidate.name);
  let score = 0;

  if (candNameNorm === cityNorm) {
    score += 50;
  } else if (candNameNorm.startsWith(cityNorm) || cityNorm.startsWith(candNameNorm)) {
    score += 30;
  } else if (candNameNorm.includes(cityNorm)) {
    score += 15;
  }

  const contextFields = [
    candidate.admin1,
    candidate.admin2,
    candidate.admin3,
    candidate.country,
    candidate.country_code,
  ].filter(Boolean);

  let matchedContextCount = 0;
  for (const token of parsedLocation.contextTokens) {
    const countryNorm = normalizeLocationToken(candidate.country);
    const codeNorm = normalizeLocationToken(candidate.country_code);
    const admin1Norm = normalizeLocationToken(candidate.admin1);
    const admin2Norm = normalizeLocationToken(candidate.admin2);
    const admin3Norm = normalizeLocationToken(candidate.admin3);

    if (tokenMatchesField(token, countryNorm) || (token.length === 2 && codeNorm === token)) {
      score += 40;
      matchedContextCount += 1;
    } else if (tokenMatchesField(token, admin1Norm)) {
      score += 45;
      matchedContextCount += 1;
    } else if (tokenMatchesField(token, admin2Norm) || tokenMatchesField(token, admin3Norm)) {
      score += 35;
      matchedContextCount += 1;
    } else if (contextFields.some((f) => tokenMatchesField(token, f))) {
      score += 20;
      matchedContextCount += 1;
    } else {
      // Penalty for explicit mismatch on supplied context token
      score -= 25;
    }
  }

  // Tie-break by population / prominence
  if (Number.isFinite(candidate.population) && candidate.population > 0) {
    score += Math.min(12, Math.log10(candidate.population + 1) * 1.8);
  }

  return { score, matchedContextCount };
}

export function pickBestGeocodeCandidate(results, parsedLocation) {
  if (!Array.isArray(results) || results.length === 0) return null;

  const scored = results
    .map((candidate) => ({
      candidate,
      ...scoreGeocodeCandidate(candidate, parsedLocation),
    }))
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best) return null;

  // When explicit district/state/country tokens are provided, require at least one token match
  if (parsedLocation.contextTokens.length > 0 && best.matchedContextCount === 0) {
    return null;
  }

  return best.candidate;
}

export async function resolveProjectLocation(place, options = {}) {
  const { signal } = options;
  const parsed = parseLocationParts(place);
  if (!parsed.city || parsed.cityNormalized.length < 2) {
    throw new Error("Invalid site location");
  }

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    parsed.city
  )}&count=15&language=en&format=json`;
  const geo = await fetch(geoUrl, { signal });
  if (geo.status === 429) {
    throw new Error("Geocoding rate limit reached; retry shortly");
  }
  if (!geo.ok) {
    throw new Error(`Location lookup failed (HTTP ${geo.status})`);
  }

  const geoData = await geo.json();
  let candidates = Array.isArray(geoData?.results) ? geoData.results : [];

  // If city name alone did not return enough candidates and query has multiple comma parts,
  // try full query text or second token as fallback lookup.
  if (candidates.length === 0 && parsed.parts.length > 1) {
    const altUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      parsed.parts[1]
    )}&count=15&language=en&format=json`;
    const altRes = await fetch(altUrl, { signal });
    if (altRes.ok) {
      const altData = await altRes.json();
      candidates = Array.isArray(altData?.results) ? altData.results : [];
    }
  }

  if (!candidates.length) {
    throw new Error(`Location "${parsed.raw}" not found`);
  }

  const chosen = pickBestGeocodeCandidate(candidates, parsed);
  if (!chosen) {
    throw new Error(
      `Location "${parsed.raw}" could not be verified against specified state/country`
    );
  }

  return {
    name: chosen.name,
    admin1: chosen.admin1 || "",
    admin2: chosen.admin2 || "",
    country: chosen.country || "",
    countryCode: chosen.country_code || "",
    latitude: chosen.latitude,
    longitude: chosen.longitude,
    timezone: chosen.timezone || "auto",
    requestedLocation: parsed.raw,
  };
}

export async function fetchWeather(place, options = {}) {
  const { signal, resolvedLocation = null } = options;
  const query = String(place || "").trim();
  if (!query) {
    throw new Error("Invalid site location");
  }

  const loc = resolvedLocation || (await resolveProjectLocation(query, { signal }));

  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    loc.latitude
  )}&longitude=${encodeURIComponent(
    loc.longitude
  )}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=4&timezone=auto`;

  const res = await fetch(forecastUrl, { signal });
  if (res.status === 429) {
    throw new Error("Weather API rate limit reached; please retry in a moment");
  }
  if (!res.ok) {
    throw new Error(`Weather service unavailable (HTTP ${res.status})`);
  }
  const data = await res.json();

  if (!data?.current) {
    throw new Error("Incomplete weather telemetry received");
  }

  const temp = data.current.temperature_2m;
  const humidity = data.current.relative_humidity_2m;
  const precip = data.current.precipitation ?? 0;
  const code = data.current.weather_code;
  const windSpeed = Math.round(data.current.wind_speed_10m ?? 0);

  const forecast = [];
  if (Array.isArray(data.daily?.time)) {
    // Skip index 0 (today) if more than 1 day returned, take next 3 days
    const startIdx = data.daily.time.length > 1 ? 1 : 0;
    for (let i = startIdx; i < Math.min(data.daily.time.length, startIdx + 3); i += 1) {
      const maxT = data.daily.temperature_2m_max?.[i];
      const minT = data.daily.temperature_2m_min?.[i];
      const dCode = data.daily.weather_code?.[i];
      const dRain = data.daily.precipitation_sum?.[i] ?? 0;
      forecast.push({
        date: data.daily.time[i],
        tempMax: Number.isFinite(maxT) ? Math.round(maxT) : null,
        tempMin: Number.isFinite(minT) ? Math.round(minT) : null,
        avgTemp:
          Number.isFinite(maxT) && Number.isFinite(minT)
            ? Math.round((maxT + minT) / 2)
            : null,
        condition: codeText[dCode] || "Variable",
        weatherCode: dCode,
        precipitation: dRain,
      });
    }
  }

  const regionParts = [loc.admin1, loc.country].filter(Boolean);
  return {
    place: `${loc.name}${loc.admin1 ? ", " + loc.admin1 : ""}${loc.country ? ", " + loc.country : ""}`,
    city: loc.name,
    region: regionParts.join(", "),
    admin1: loc.admin1 || "",
    admin2: loc.admin2 || "",
    country: loc.country || "",
    countryCode: loc.countryCode || "",
    latitude: loc.latitude,
    longitude: loc.longitude,
    requestedLocation: query,
    temperature: temp,
    humidity,
    precipitation: precip,
    windSpeed,
    weatherCode: code,
    condition: codeText[code] || "Variable conditions",
    demo: false,
    forecast,
    fetchedAt: new Date().toISOString(),
    precautions: getPrecautions(temp, precip, code, humidity, windSpeed),
  };
}

export function getPrecautions(temp, rain, code, humidity = null, windSpeed = null) {
  const notes = [];
  if (temp >= 35) {
    notes.push(
      "Advisory (Hot conditions): Monitor moisture loss closely and maintain approved measures to prevent rapid surface drying."
    );
  }
  if (rain > 0 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95].includes(code)) {
    notes.push(
      "Advisory (Rain indicated): Protect fresh concrete from excessive rainfall and surface damage according to the approved site method statement."
    );
  }
  if (temp <= 5) {
    notes.push(
      "Advisory (Cold conditions): Follow project-specified temperature protection and thermal monitoring measures."
    );
  }
  if (
    (Number.isFinite(humidity) && humidity <= 35 && temp >= 28) ||
    (Number.isFinite(windSpeed) && windSpeed >= 25)
  ) {
    notes.push(
      "Advisory (Evaporation risk): Low humidity or elevated wind speed may accelerate moisture loss; inspect wet coverings or ponding depth more frequently."
    );
  }
  if (!notes.length) {
    notes.push(
      "Advisory: Weather parameters within typical operating range. Continue the approved curing procedure and verify site conditions using engineering judgment."
    );
  }
  return notes;
}

export const demoWeather = {
  place: "Demo site (sample data)",
  temperature: 29,
  humidity: 58,
  precipitation: 0,
  windSpeed: 12,
  condition: "Partly cloudy",
  demo: true,
  forecast: [],
  precautions: [
    "Sample weather only: verify current site conditions before acting. Advisory notes do not substitute for engineering judgment.",
    "Continue the approved curing procedure and monitor surface moisture condition.",
  ],
};
