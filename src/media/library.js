import fs from 'node:fs/promises';
import path from 'node:path';
import { PATHS, readJson } from '../utils/storage.js';

const PHOTO_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const VIDEO_EXTS = new Set(['.mp4', '.mov', '.m4v', '.webm']);

// Inferimos etiquetas básicas por nombre de archivo si el usuario tira fotos nuevas sin catalog.json
function inferTagsFromFilename(filename) {
  const lower = filename.toLowerCase();
  const tags = [];
  const map = {
    hormigon: ['hormigon', 'obra'],
    fibra: ['fibra'],
    luces: ['iluminacion', 'nocturna'],
    nocturna: ['iluminacion', 'nocturna'],
    led: ['iluminacion', 'nocturna'],
    maquina: ['sala_maquinas', 'bomba', 'filtro'],
    bomba: ['sala_maquinas', 'bomba'],
    filtro: ['sala_maquinas', 'filtro'],
    tablero: ['sala_maquinas', 'electricidad'],
    pintura: ['pintura', 'remodelacion'],
    escalera: ['escalera', 'terminada'],
    hidraulica: ['prueba_hidraulica', 'filtraciones', 'hormigon'],
    perdida: ['filtraciones', 'reparacion'],
    retorno: ['detalle', 'remodelacion', 'filtraciones'],
    terminada: ['terminada', 'verano'],
    limpieza: ['limpieza'],
  };
  for (const [k, vals] of Object.entries(map)) {
    if (lower.includes(k)) tags.push(...vals);
  }
  return [...new Set(tags.length ? tags : ['hormigon', 'terminada', 'obra'])];
}

async function listLocalFiles(dir, allowedExts, type) {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && allowedExts.has(path.extname(e.name).toLowerCase()))
      .map((e) => ({
        file: e.name,
        filePath: path.join(dir, e.name),
        source: 'local',
        type,
      }));
  } catch {
    return [];
  }
}

// Lee recursos opcionales de Cloudinary si el usuario habilita CLOUDINARY_SOURCE_ENABLED=true
async function listCloudinaryAssets() {
  if (process.env.CLOUDINARY_SOURCE_ENABLED !== 'true') return [];
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const folder = process.env.CLOUDINARY_SOURCE_FOLDER?.trim() || 'piscinas-wilde';
  if (!cloudName || !apiKey || !apiSecret) return [];

  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
  const results = [];

  for (const resourceType of ['image', 'video']) {
    try {
      const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/${resourceType}?prefix=${encodeURIComponent(folder)}/&max_results=50&type=upload`;
      const res = await fetch(url, { headers: { Authorization: `Basic ${auth}` } });
      if (!res.ok) continue;
      const data = await res.json();
      for (const r of data.resources || []) {
        results.push({
          file: path.basename(r.public_id),
          remoteUrl: r.secure_url,
          publicId: r.public_id,
          source: 'cloudinary',
          type: resourceType === 'video' ? 'video' : 'photo',
          title: path.basename(r.public_id).replace(/[-_]+/g, ' '),
          location: 'Zona Sur',
          tags: inferTagsFromFilename(r.public_id),
          description: `Material real subido por Piscinas Wilde (${r.public_id}).`,
        });
      }
    } catch {
      // Silencioso: si falla Cloudinary seguimos con archivos locales
    }
  }
  return results;
}

export async function loadMediaLibrary() {
  const catalog = await readJson(PATHS.catalog, { assets: [] });
  const catalogByFile = new Map((catalog.assets || []).map((a) => [a.file, a]));

  const [localPhotos, localVideos, cloudAssets] = await Promise.all([
    listLocalFiles(PATHS.assetsPhotos, PHOTO_EXTS, 'photo'),
    listLocalFiles(PATHS.assetsVideos, VIDEO_EXTS, 'video'),
    listCloudinaryAssets(),
  ]);

  const enrichedLocal = [...localPhotos, ...localVideos].map((item) => {
    const meta = catalogByFile.get(item.file) || {};
    return {
      ...item,
      title: meta.title || item.file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
      location: meta.location || 'Wilde',
      tags: meta.tags?.length ? meta.tags : inferTagsFromFilename(item.file),
      description: meta.description || 'Obra real realizada por Piscinas Wilde en Zona Sur.',
    };
  });

  const all = [...enrichedLocal, ...cloudAssets];
  return {
    all,
    photos: all.filter((a) => a.type === 'photo'),
    videos: all.filter((a) => a.type === 'video'),
  };
}

// Secuencias reales Antes → Proceso → Después para Carruseles de alta conversión
const BEFORE_AFTER_SEQUENCES = [
  {
    id: 'puesta-punto-verde',
    serviceId: 'mantenimiento',
    files: [
      'puesta-punto-01-antes-agua-verde.jpg',
      'puesta-punto-04-proceso-hidrolavado.jpg',
      'puesta-punto-09-avance-pintura-azul.jpg',
      'puesta-punto-12-terminada-completa.jpg',
    ],
  },
  {
    id: 'puesta-punto-pintura',
    serviceId: 'pintura',
    files: [
      'puesta-punto-03-antes-vereda-sucia.jpg',
      'puesta-punto-05-proceso-limpieza-vaso.jpg',
      'puesta-punto-07-pintura-paredes.jpg',
      'puesta-punto-11-terminada-pintura-azul.jpg',
    ],
  },
  {
    id: 'obra-elevada-completa',
    serviceId: 'remodelacion',
    files: [
      'obra01-01-proceso-ladrillo.jpg',
      'obra01-02-revoque-skimmer.jpg',
      'obra01-03-terminada-venecitas-borde.jpg',
      'obra01-04-terminada-agua-cristalina.jpg',
    ],
  },
  {
    id: 'obra-solarium-turquesa',
    serviceId: 'remodelacion',
    files: [
      'obra03-01-estructura-obra.jpg',
      'obra03-02-colocacion-losetas.jpg',
      'obra03-03-terminada-solarium-turquesa.jpg',
      'obra03-04-terminada-llena-turquesa.jpg',
    ],
  },
];

// Selecciona los mejores medios evitando repetir los usados recientemente (en posts E historias)
export function selectMediaForBrief({ library, service, format, history, count = 1, isStory = false }) {
  const recentFiles = new Map();
  const posts = history?.posts || [];
  const stories = history?.stories || [];

  // Penalizamos archivos usados recientemente en posts
  posts.slice(-14).forEach((p, idx) => {
    const used = Array.isArray(p.assetsUsed) ? p.assetsUsed : [];
    for (const f of used) recentFiles.set(f, Math.max(recentFiles.get(f) || 0, idx + 1));
  });

  // Penalizamos archivos usados recientemente en historias (con mayor peso si estamos generando otra historia)
  stories.slice(-20).forEach((s, idx) => {
    if (!s?.asset) return;
    const weight = isStory ? (idx + 1) * 2.2 : (idx + 1) * 0.6;
    recentFiles.set(s.asset, Math.max(recentFiles.get(s.asset) || 0, weight));
  });

  // Para CARRUSEL priorizamos secuencias reales Antes -> Proceso -> Después
  if (format === 'CAROUSEL' && !isStory) {
    const photoByFile = new Map(library.photos.map((p) => [p.file, p]));
    const validSeqs = BEFORE_AFTER_SEQUENCES
      .map((seq) => {
        const resolved = seq.files.map((f) => photoByFile.get(f)).filter(Boolean);
        if (resolved.length < 4) return null;
        const recency = resolved.reduce((acc, a) => acc + (recentFiles.get(a.file) || 0), 0);
        const serviceMatch = seq.serviceId === service?.id ? 6 : 0;
        return { resolved, score: serviceMatch - recency * 2 + Math.random() * 0.8 };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);

    if (validSeqs.length) {
      return validSeqs[0].resolved;
    }
  }

  // Si el formato es REEL y hay videos reales en assets/videos (o Cloudinary), priorizamos un video real
  const useRealVideo = format === 'REEL' && library.videos.length > 0;
  const pool = useRealVideo ? library.videos : library.photos;
  const targetCount = useRealVideo ? 1 : count;

  const targetTags = new Set(service?.tags || []);

  const scored = pool.map((asset) => {
    const tagMatches = (asset.tags || []).reduce((acc, t) => acc + (targetTags.has(t) ? 4 : 0), 0);
    const recencyPenalty = recentFiles.get(asset.file) || 0;
    // Le damos un mínimo de frescura aleatoria controlada para variar
    const score = tagMatches - recencyPenalty * 2.5 + Math.random() * 0.8;
    return { asset, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.min(targetCount, scored.length)).map((s) => s.asset);
}

// Si un asset viene de Cloudinary, lo bajamos a un buffer temporal para procesarlo con Sharp/FFmpeg
export async function resolveAssetToLocalFile(asset, tempDir) {
  if (asset.source === 'local' && asset.filePath) {
    return asset.filePath;
  }
  if (!asset.remoteUrl) throw new Error(`Asset sin ruta ni URL: ${asset.file}`);
  await fs.mkdir(tempDir, { recursive: true });
  const ext = path.extname(new URL(asset.remoteUrl).pathname) || (asset.type === 'video' ? '.mp4' : '.jpg');
  const dest = path.join(tempDir, `dl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`);
  const res = await fetch(asset.remoteUrl);
  if (!res.ok) throw new Error(`No se pudo descargar ${asset.remoteUrl}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(dest, buf);
  return dest;
}
