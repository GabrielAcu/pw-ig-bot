import { BRAND, SERVICES, getWhatsAppLink } from '../../config/brand.js';
import { PILLARS, WEEKLY_FUNNEL, buildHashtags } from './playbook.js';
import { selectMediaForBrief } from '../media/library.js';
import { generateJsonWithGemini } from '../utils/gemini.js';

// ==============================================================
// EL DIRECTOR DE MARKETING — DECIDE LA PUBLICACIÓN PERFECTA
// Combina: embudo semanal + investigación de nicho en Argentina +
// historial anti-repetición + métricas aprendidas + fotos reales.
// ==============================================================

function pickService({ pillarKey, history, insights, season }) {
  const recentServices = (history?.posts || []).slice(-4).map((p) => p.serviceId);
  const serviceScores = insights?.serviceScores || {};
  const seasonPriority = new Set(season?.priorityServices || []);
  const seasonDeprioritized = new Set(season?.deprioritizedServices || []);

  // Afinidad natural pilar <-> servicio
  const pillarAffinity = {
    DOLOR: ['mantenimiento', 'filtraciones', 'sala_maquinas', 'pintura'],
    AUTORIDAD: ['sala_maquinas', 'filtraciones', 'mantenimiento', 'remodelacion', 'hormigon'],
    PRUEBA_SOCIAL: ['remodelacion', 'pintura', 'iluminacion', 'mantenimiento', 'hormigon'],
    OBJECION: ['filtraciones', 'sala_maquinas', 'pintura', 'remodelacion', 'hormigon', 'fibra'],
    URGENCIA_ESTACIONAL: ['mantenimiento', 'filtraciones', 'sala_maquinas', 'pintura'],
    DESEO: ['iluminacion', 'remodelacion', 'pintura', 'mantenimiento', 'hormigon'],
    CIERRE: ['mantenimiento', 'filtraciones', 'sala_maquinas', 'pintura', 'remodelacion'],
  };

  // Si la estación excluye ciertos servicios (ej. excavar hormigón en pleno verano), los filtramos salvo que no queden opciones
  const eligible = SERVICES.filter((s) => !seasonDeprioritized.has(s.id));
  const pool = eligible.length ? eligible : SERVICES;

  const preferred = new Set(pillarAffinity[pillarKey] || []);
  const candidates = pool.map((svc) => {
    const affinityBonus = preferred.has(svc.id) ? 6 : 0;
    const seasonBonus = seasonPriority.has(svc.id) ? 10 : 0;
    const insightBonus = Number(serviceScores[svc.id] || 0) * 0.4;
    const repeatCount = recentServices.filter((s) => s === svc.id).length;
    const repeatPenalty = repeatCount * 8;
    const score = svc.priority + affinityBonus + seasonBonus + insightBonus - repeatPenalty + Math.random() * 1.5;
    return { svc, score };
  });

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].svc;
}

function chooseFormat({ pillarKey, library, insights, forcedFormat }) {
  if (forcedFormat && ['POST', 'CAROUSEL', 'REEL'].includes(forcedFormat)) {
    return forcedFormat;
  }

  // MODO CRECIMIENTO (por defecto activo mientras la cuenta esté creciendo):
  // En cuentas chicas (<500 seguidores), Reels es el único formato que Instagram distribuye a NO seguidores.
  if (process.env.GROWTH_MODE_REELS_ONLY !== 'false') {
    return 'REEL';
  }

  // Si ya hay suficientes datos de insights y un formato domina claramente, lo favorecemos
  const formatScores = insights?.formatScores || {};
  const bestFormat = Object.entries(formatScores).sort((a, b) => b[1] - a[1])[0];
  if ((insights?.sampleSize || 0) >= 8 && bestFormat && Math.random() < 0.35) {
    return bestFormat[0];
  }

  const base = PILLARS[pillarKey]?.defaultFormat || 'POST';
  // Si no hay fotos suficientes para carrusel, degradamos prolijo a POST
  if (base === 'CAROUSEL' && library.photos.length < 2) return 'POST';
  return base;
}

function buildCampaignCode(dateParts, pillarKey, service) {
  const shortDate = `${dateParts.isoDate.slice(2).replace(/-/g, '')}`;
  return `PW-${shortDate}-${pillarKey.slice(0, 3)}-${service.keyword.slice(0, 4)}`;
}

// Motor local de alta conversión (funciona perfecto sin API key)
function buildLocalCreative({ pillar, service, format, assets, research, campaignCode, dateParts }) {
  const primary = assets[0];
  const zone = primary?.location || BRAND.coverageAreas[dateParts.weekdayIndex % BRAND.coverageAreas.length];
  const season = research.season;
  const pain = service.pains[dateParts.day % service.pains.length];
  const proofs = service.proof;

  const hookByPillar = {
    DOLOR: {
      headline: service.id === 'filtraciones'
        ? '¿Tu pileta baja sola todos los días?'
        : service.id === 'sala_maquinas'
          ? '¿Le tirás cloro y sigue verde?'
          : service.id === 'pintura'
            ? '¿La pintaste y ya se descascara?'
            : 'El error que hace gastar plata al pedo',
      subheadline: 'Dejá de poner parches. Resolvé la causa real.',
    },
    AUTORIDAD: {
      headline: service.id === 'hormigon'
        ? '3 cosas que definen una pileta de hormigón'
        : service.id === 'sala_maquinas'
          ? 'Así se arma una sala de máquinas prolija'
          : service.id === 'mantenimiento'
            ? '3 motivos por los que tu agua se pone verde'
            : service.id === 'pintura'
              ? 'El secreto para que la pintura no se ampolle'
              : 'Por qué una prueba hidráulica te ahorra fortunas',
      subheadline: 'Lo que no se ve es lo que te ahorra dolores de cabeza.',
    },
    PRUEBA_SOCIAL: {
      headline: `Obra real terminada en ${zone}`,
      subheadline: primary?.title || service.name,
    },
    OBJECION: {
      headline: service.id === 'fibra' || service.id === 'hormigon'
        ? '¿Hormigón armado o fibra? La verdad corta'
        : 'Por qué lo barato sale el doble en piletas',
      subheadline: 'Elegí bien antes de empezar la obra.',
    },
    URGENCIA_ESTACIONAL: {
      headline: season.key === 'verano'
        ? 'No pierdas otro finde por la pileta'
        : season.key === 'invierno'
          ? 'El que construye hoy estrena primero'
          : 'La agenda de temporada se llena rápido',
      subheadline: season.label,
    },
    DESEO: {
      headline: 'Tu patio puede ser el lugar favorito de la casa',
      subheadline: `Así cambia un espacio en ${zone}.`,
    },
    CIERRE: {
      headline: '¿Querés saber cuánto sale en tu patio?',
      subheadline: 'Presupuesto orientativo sin cargo por WhatsApp.',
    },
  };

  const heroCopy = hookByPillar[pillar.key] || hookByPillar.CIERRE;
  const keyword = service.keyword;
  const waMessage = `Hola Piscinas Wilde! Vi su publicación (${campaignCode}) sobre ${service.shortName} en IG y quiero pedir presupuesto.`;

  const captionLines = [
    `${heroCopy.headline}`,
    '',
    pillar.key === 'DOLOR'
      ? `Si ${pain}, el problema casi nunca se arregla con un parche rápido.`
      : pillar.key === 'PRUEBA_SOCIAL'
        ? `${primary?.description || service.promise}`
        : service.promise,
    '',
    'En cada trabajo en ' + zone + ' y Zona Sur hacemos:',
    ...proofs.map((p) => `• ${p}`),
    '',
    season.key === 'verano'
      ? 'En pleno verano cada día cuenta: mejor diagnosticarlo bien una sola vez.'
      : season.seasonalCta,
    '',
    `Comentá "${keyword}" y te escribimos por privado, o mandanos directo por WhatsApp al ${BRAND.whatsappDisplay} con las medidas o una foto de tu patio.`,
    '',
    `Presupuesto orientativo sin cargo por WhatsApp · Visitas técnicas según distancia (100% descontable si se realiza el trabajo).`,
    `Ref: ${campaignCode}`,
  ];

  const hashtags = buildHashtags(service.id, zone);

  // Slides para carrusel (4 slides estructurados para guardar y convertir)
  const slides = format === 'CAROUSEL'
    ? [
        {
          kind: 'cover',
          badge: `${pillar.badge} · ${zone.toUpperCase()}`,
          headline: heroCopy.headline,
          subheadline: `${heroCopy.subheadline} Deslizá para verlo claro →`,
          bullets: [],
        },
        {
          kind: 'value',
          badge: 'EL ERROR MÁS COMÚN',
          headline: 'Lo que suele fallar cuando se improvisa',
          subheadline: pillar.key === 'DOLOR'
            ? `Si ${pain}, casi siempre hay una causa técnica atrás.`
            : `Antes de construir o reparar, evitá estos 3 errores que después cuestan el doble.`,
          bullets: service.id === 'hormigon'
            ? [
                'Improvisar la excavación o el hierro sin evaluar el terreno',
                'Ahorrar en cañerías, retornos o prueba hidráulica previa',
                'No dejar tablero eléctrico con protecciones reglamentarias',
              ]
            : [
                'No revisar estanqueidad ni uniones antes de cerrar',
                'Subdimensionar bomba, filtro o sección de cañería',
                'Usar parches temporales que duran una sola temporada',
              ],
        },
        {
          kind: 'value',
          badge: 'CÓMO LO HACEMOS BIEN',
          headline: service.shortName,
          subheadline: 'Trabajo de oficio real, sin atajos ni sorpresas.',
          bullets: proofs,
        },
        {
          kind: 'cta',
          badge: 'PEDÍ TU PRESUPUESTO',
          headline: `¿Lo vemos para tu casa en ${zone}?`,
          subheadline: `Comentá "${keyword}" o escribinos con una foto/medidas de tu patio y te asesoramos sin compromiso.`,
          ctaLabel: `WHATSAPP ${BRAND.whatsappDisplay}`,
          keyword,
        },
      ]
    : [
        {
          kind: 'cover',
          badge: `${pillar.badge} · ${zone.toUpperCase()}`,
          headline: heroCopy.headline,
          subheadline: heroCopy.subheadline,
          bullets: [],
        },
      ];

  // Guion/escenas para Reel vertical (9:16)
  const reelScenes = [
    {
      durationSec: 3.0,
      badge: `${pillar.badge}`,
      headline: heroCopy.headline,
      subheadline: zone === 'Zona Sur' || zone === 'Buenos Aires'
        ? 'Atención en Buenos Aires y AMBA'
        : `Atención en ${zone} y alrededores`,
    },
    {
      durationSec: 3.5,
      badge: 'LO QUE PASA',
      headline: proofs[0],
      subheadline: 'Criterio real de obra.',
    },
    {
      durationSec: 3.5,
      badge: 'RESULTADO',
      headline: proofs[1],
      subheadline: proofs[2],
    },
    {
      durationSec: 3.5,
      badge: 'PEDÍ TU PRESUPUESTO',
      headline: `Comentá "${keyword}"`,
      subheadline: `O WhatsApp ${BRAND.whatsappDisplay}`,
    },
  ];

  return {
    sourceEngine: 'local-playbook',
    zone,
    headline: heroCopy.headline,
    subheadline: heroCopy.subheadline,
    caption: `${captionLines.join('\n')}\n\n${hashtags.join(' ')}`,
    hashtags,
    ctaKeyword: keyword,
    ctaWhatsAppUrl: getWhatsAppLink(waMessage),
    slides,
    reelScenes,
    marketingRationale: `Pilar ${pillar.key} (${pillar.framework}) orientado a ${pillar.goal} Servicio priorizado: ${service.name}. Estación: ${season.label}.`,
  };
}

// Motor potenciado con Gemini AI (si el usuario agregó GEMINI_API_KEY)
async function buildAiCreative({ pillar, service, format, assets, research, history, campaignCode, dateParts }) {
  const recentHooks = (history?.posts || []).slice(-8).map((p) => p.headline).filter(Boolean);
  const primary = assets[0];

  const prompt = `
Sos el Director de Marketing Directo y Copywriter Senior de **${BRAND.name}** (${BRAND.instagramHandle}), empresa de ${BRAND.baseLocation} que construye, remodela, repara y mantiene piscinas en ${BRAND.coverageAreas.join(', ')}.

TU ÚNICO OBJETIVO: que esta publicación **GENERE CONSULTAS REALES Y VENTAS** (mensajes por DM / comentarios con palabra clave / WhatsApp ${BRAND.whatsappDisplay}), NO likes vacíos.

CONTEXTO DEL DÍA:
- Fecha: ${dateParts.weekdayName} ${dateParts.isoDate}
- Estación en Argentina: ${research.season.label}
- Mentalidad del comprador hoy: ${research.season.buyerMindset}
- Búsquedas reales detectadas en Google Argentina: ${JSON.stringify(research.liveQuestions)}
- Aprendizajes de métricas propias de IG: ${JSON.stringify(research.performanceSummary)}

ESTRATEGIA ASIGNADA:
- Pilar del embudo: ${pillar.key} — ${pillar.label}
- Framework obligatorio: ${pillar.framework}
- Objetivo de conversión: ${pillar.goal}
- Formato: ${format} (${format === 'CAROUSEL' ? '4 slides 4:5' : format === 'REEL' ? 'Reel vertical 9:16 de ~13s con 4 escenas' : 'Placa única 4:5'})
- Servicio foco: ${service.name} (${service.promise})
- Dolores reales: ${JSON.stringify(service.pains)}
- Pruebas técnicas reales: ${JSON.stringify(service.proof)}
- Palabra clave CTA: "${service.keyword}"
- Código de campaña: ${campaignCode}

FOTO/VIDEO REAL SELECCIONADO:
- Título: ${primary?.title}
- Ubicación: ${primary?.location || 'Wilde'}
- Descripción real: ${primary?.description}

NO REPETIR ESTOS GANCHOS RECIENTES:
${JSON.stringify(recentHooks)}

REGLAS ESTRICTAS:
${BRAND.truthRules.map((r) => `- ${r}`).join('\n')}
- El gancho visual (headline) debe ser corto, brutal y frenar el scroll (máximo 9 palabras).
- Primera línea del caption: gancho potente antes del "...más".
- Incluí palabras clave SEO naturales dentro del texto del caption (ej. "limpieza de piscinas en Wilde", "reparación de bombas en Avellaneda", "puesta a punto en Quilmes/Lanús/Berazategui").
- Usá entre 10 y 12 hashtags bien segmentados: mitad barrios de Zona Sur (#PiscinasWilde #Wilde #Avellaneda #Quilmes #Lanus #Berazategui #ZonaSur) y mitad del problema/servicio puntual (sin llegar a 30 hashtags spam).
- Incluí al final del caption: "Ref: ${campaignCode}".

Devolvé ÚNICAMENTE JSON válido con esta estructura exacta:
{
  "zone": "Wilde|Avellaneda|Quilmes|Lanús|Berazategui|Zona Sur",
  "headline": "máximo 9 palabras",
  "subheadline": "máximo 14 palabras",
  "caption": "texto completo con saltos de línea y sin hashtags",
  "hashtags": ["#PiscinasWilde", "..."],
  "ctaKeyword": "${service.keyword}",
  "slides": [
    { "kind": "cover", "badge": "TEXTO CORTO", "headline": "...", "subheadline": "...", "bullets": [] },
    { "kind": "value", "badge": "TEXTO CORTO", "headline": "...", "subheadline": "...", "bullets": ["...", "...", "..."] },
    { "kind": "value", "badge": "TEXTO CORTO", "headline": "...", "subheadline": "...", "bullets": ["...", "...", "..."] },
    { "kind": "cta", "badge": "PEDÍ TU PRESUPUESTO", "headline": "...", "subheadline": "...", "ctaLabel": "WHATSAPP ${BRAND.whatsappDisplay}", "keyword": "${service.keyword}" }
  ],
  "reelScenes": [
    { "durationSec": 3.0, "badge": "...", "headline": "...", "subheadline": "..." },
    { "durationSec": 3.5, "badge": "...", "headline": "...", "subheadline": "..." },
    { "durationSec": 3.5, "badge": "...", "headline": "...", "subheadline": "..." },
    { "durationSec": 3.5, "badge": "PEDÍ TU PRESUPUESTO", "headline": "...", "subheadline": "..." }
  ],
  "marketingRationale": "2-3 oraciones explicando por qué esta pieza vende hoy"
}`.trim();

  const ai = await generateJsonWithGemini(prompt);
  if (!ai || !ai.headline || !ai.caption) return null;

  const hashtags = Array.isArray(ai.hashtags) && ai.hashtags.length
    ? [...new Set([...ai.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`)), ...buildHashtags(service.id, ai.zone || primary?.location)])].slice(0, 12)
    : buildHashtags(service.id, ai.zone || primary?.location);

  const waMessage = `Hola Piscinas Wilde! Vi su publicación (${campaignCode}) sobre ${service.shortName} en IG y quiero pedir presupuesto.`;

  return {
    sourceEngine: 'gemini-ai',
    zone: ai.zone || primary?.location || 'Zona Sur',
    headline: ai.headline,
    subheadline: ai.subheadline || service.promise,
    caption: `${ai.caption.trim()}\n\n${hashtags.join(' ')}`,
    hashtags,
    ctaKeyword: ai.ctaKeyword || service.keyword,
    ctaWhatsAppUrl: getWhatsAppLink(waMessage),
    slides: Array.isArray(ai.slides) && ai.slides.length >= (format === 'CAROUSEL' ? 3 : 1)
      ? ai.slides
      : [{ kind: 'cover', badge: pillar.badge, headline: ai.headline, subheadline: ai.subheadline || '', bullets: [] }],
    reelScenes: Array.isArray(ai.reelScenes) && ai.reelScenes.length >= 3
      ? ai.reelScenes
      : [
          { durationSec: 3, badge: pillar.badge, headline: ai.headline, subheadline: ai.subheadline || '' },
          { durationSec: 4, badge: 'OBRA REAL', headline: service.proof[0], subheadline: service.proof[1] },
          { durationSec: 3.5, badge: 'PEDÍ TU PRESUPUESTO', headline: `Comentá "${service.keyword}"`, subheadline: `WhatsApp ${BRAND.whatsappDisplay}` },
        ],
    marketingRationale: ai.marketingRationale || `Generado con IA bajo pilar ${pillar.key} (${pillar.framework}).`,
  };
}

export async function createDailyBrief({ dateParts, library, history, insights, research, forcedFormat, forcedPillar, allowAi = true }) {
  const pillarKey = forcedPillar && PILLARS[forcedPillar]
    ? forcedPillar
    : WEEKLY_FUNNEL[dateParts.weekdayIndex] || 'CIERRE';
  const pillar = PILLARS[pillarKey];

  const service = pickService({ pillarKey, history, insights, season: research.season });
  const format = chooseFormat({ pillarKey, library, insights, forcedFormat });
  const neededAssets = format === 'CAROUSEL' ? 4 : format === 'REEL' ? 3 : 1;
  const assets = selectMediaForBrief({ library, service, format, history, count: neededAssets });

  if (!assets.length) {
    throw new Error('No hay fotos ni videos disponibles en assets/photos o assets/videos (ni en Cloudinary).');
  }

  const campaignCode = buildCampaignCode(dateParts, pillarKey, service);

  const creative = (allowAi
    ? await buildAiCreative({ pillar, service, format, assets, research, history, campaignCode, dateParts })
    : null)
    || buildLocalCreative({ pillar, service, format, assets, research, campaignCode, dateParts });

  return {
    date: dateParts.isoDate,
    weekday: dateParts.weekdayName,
    campaignCode,
    pillar: pillar.key,
    pillarLabel: pillar.label,
    framework: pillar.framework,
    kpiFocus: pillar.kpiFocus,
    format,
    serviceId: service.id,
    serviceName: service.name,
    assetsUsed: assets.map((a) => a.file),
    assets,
    season: research.season.label,
    liveQuestions: research.liveQuestions,
    ...creative,
  };
}
