import { PATHS, readJson, writeJson } from '../utils/storage.js';
import { isMetaConfigured } from './publisher.js';

function getGraphBase() {
  const version = process.env.META_GRAPH_VERSION?.trim() || 'v23.0';
  return `https://graph.facebook.com/${version}`;
}

async function fetchMediaInsights(igMediaId) {
  const token = process.env.META_ACCESS_TOKEN?.trim();
  const metrics = 'reach,saved,shares,comments,likes,total_interactions';
  const url = `${getGraphBase()}/${encodeURIComponent(igMediaId)}/insights?metric=${metrics}&access_token=${encodeURIComponent(token)}`;

  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok || data.error) return null;

  const out = {};
  for (const item of data.data || []) {
    out[item.name] = Number(item.values?.[0]?.value ?? 0);
  }
  return out;
}

// Ponderación pensada para VENTAS (no solo likes vacíos):
// - Comentarios = intención alta (ej. comentaron palabra clave) -> peso 5
// - Compartidos = recomendación boca a boca / viralidad local -> peso 4
// - Guardados = interés de compra / referencia futura -> peso 3
// - Likes = validación liviana -> peso 0.5
function calcSalesScore(m) {
  const raw = (m.comments || 0) * 5 + (m.shares || 0) * 4 + (m.saved || 0) * 3 + (m.likes || 0) * 0.5;
  const reach = Math.max(m.reach || 1, 1);
  // Combinamos volumen absoluto y tasa sobre alcance
  return Number((raw + (raw / reach) * 100).toFixed(2));
}

function avgScores(groups) {
  const result = {};
  for (const [key, vals] of Object.entries(groups)) {
    if (!vals.length) continue;
    result[key] = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
  }
  return result;
}

export async function refreshInsights() {
  if (!isMetaConfigured()) {
    console.log('[insights] Meta API todavía no está configurada. No hay métricas para bajar aún.');
    return null;
  }

  const history = await readJson(PATHS.history, { posts: [] });
  const publishedPosts = (history.posts || []).filter((p) => p.igMediaId);
  if (!publishedPosts.length) {
    console.log('[insights] Todavía no hay publicaciones reales con igMediaId en data/history.json.');
    return null;
  }

  const pillarBuckets = {};
  const formatBuckets = {};
  const serviceBuckets = {};
  const scoredPosts = [];

  for (const post of publishedPosts.slice(-40)) {
    const metrics = await fetchMediaInsights(post.igMediaId);
    if (!metrics) continue;

    const score = calcSalesScore(metrics);
    post.metrics = metrics;
    post.salesScore = score;

    (pillarBuckets[post.pillar] ||= []).push(score);
    (formatBuckets[post.format] ||= []).push(score);
    (serviceBuckets[post.serviceId] ||= []).push(score);
    scoredPosts.push({
      date: post.date,
      campaignCode: post.campaignCode,
      pillar: post.pillar,
      format: post.format,
      serviceId: post.serviceId,
      headline: post.headline,
      permalink: post.permalink,
      metrics,
      salesScore: score,
    });
  }

  scoredPosts.sort((a, b) => b.salesScore - a.salesScore);

  const pillarScores = avgScores(pillarBuckets);
  const formatScores = avgScores(formatBuckets);
  const serviceScores = avgScores(serviceBuckets);

  const learnings = [];
  const bestPillar = Object.entries(pillarScores).sort((a, b) => b[1] - a[1])[0];
  const bestFormat = Object.entries(formatScores).sort((a, b) => b[1] - a[1])[0];
  const bestService = Object.entries(serviceScores).sort((a, b) => b[1] - a[1])[0];

  if (bestPillar) learnings.push(`El pilar que más intención genera es ${bestPillar[0]} (score ${bestPillar[1]}).`);
  if (bestFormat) learnings.push(`El formato con mejor respuesta comercial es ${bestFormat[0]} (score ${bestFormat[1]}).`);
  if (bestService) learnings.push(`El servicio que más mueve consultas es ${bestService[0]} (score ${bestService[1]}).`);

  const insights = {
    updatedAt: new Date().toISOString(),
    sampleSize: scoredPosts.length,
    pillarScores,
    formatScores,
    serviceScores,
    topPosts: scoredPosts.slice(0, 5),
    learnings,
  };

  await writeJson(PATHS.history, history);
  await writeJson(PATHS.insights, insights);
  console.log(`[insights] Actualizado con ${scoredPosts.length} publicaciones analizadas.`);
  return insights;
}
