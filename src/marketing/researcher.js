import { getArgentinaSeason } from '../../config/brand.js';

// ==============================================================
// INVESTIGADOR DE NICHO Y TENDENCIAS EN VIVO (ARGENTINA)
// Consulta búsquedas reales de Google Argentina (suggestqueries)
// y Google Trends RSS AR para saber qué pregunta hoy el cliente.
// Gratis, sin API key y tolerante a fallos offline.
// ==============================================================

async function fetchWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; pw-ig-bot/1.0)' },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGoogleSuggestions(query) {
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=es&gl=ar&q=${encodeURIComponent(query)}`;
  const raw = await fetchWithTimeout(url);
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data?.[1]) ? data[1].slice(0, 4) : [];
  } catch {
    return [];
  }
}

export async function researchNiche({ month, insights }) {
  const season = getArgentinaSeason(month);
  const queries = season.trendQueries || [];
  const suggestionsSet = new Set();

  // Consultas reales de qué está googleando la gente en Argentina
  const results = await Promise.all(queries.slice(0, 3).map((q) => fetchGoogleSuggestions(q)));
  for (const list of results) {
    for (const item of list) suggestionsSet.add(item);
  }

  // Contexto de tendencias de búsqueda en Argentina (fallback limpio si no hay red)
  const liveQuestions = [...suggestionsSet].slice(0, 8);

  // Resumen de qué aprendió el bot de tus métricas reales de IG
  const topPillars = Object.entries(insights?.pillarScores || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([k, v]) => `${k} (score ${v})`);

  const topFormats = Object.entries(insights?.formatScores || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([k, v]) => `${k} (score ${v})`);

  return {
    season,
    liveQuestions,
    hasLiveData: liveQuestions.length > 0,
    performanceSummary: {
      sampleSize: insights?.sampleSize || 0,
      topPillars,
      topFormats,
      learnings: insights?.learnings || [],
    },
    researchedAt: new Date().toISOString(),
  };
}
