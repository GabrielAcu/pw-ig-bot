import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { BRAND } from '../config/brand.js';
import { PATHS, ensureCleanDir, getLocalDateParts, readJson, writeJson } from './utils/storage.js';
import { isGeminiEnabled } from './utils/gemini.js';
import { loadMediaLibrary } from './media/library.js';
import { researchNiche } from './marketing/researcher.js';
import { createDailyBrief } from './marketing/strategist.js';
import { renderPostImages, renderStoryImage } from './creative/imageRenderer.js';
import { renderReelVideo, resolveFfmpegPath } from './creative/videoRenderer.js';
import { isCloudinaryConfigured } from './instagram/cloudinary.js';
import { isMetaConfigured, publishStoryToInstagram, publishToInstagram } from './instagram/publisher.js';
import { refreshInsights } from './instagram/insights.js';
import { isTikTokConfigured, uploadReelToTikTokDrafts } from './tiktok/publisher.js';

function getArg(name, fallback = null) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

async function runCheck() {
  const library = await loadMediaLibrary();
  const ffmpeg = await resolveFfmpegPath();
  console.log('\n=== ESTADO DE PW-IG-BOT (PISCINAS WILDE) ===');
  console.log(`Marca:              ${BRAND.name} (${BRAND.instagramHandle}) · WA ${BRAND.whatsappDisplay}`);
  console.log(`Fotos disponibles:  ${library.photos.length} (${library.photos.filter((p) => p.source === 'cloudinary').length} de Cloudinary)`);
  console.log(`Videos disponibles: ${library.videos.length} (${library.videos.filter((v) => v.source === 'cloudinary').length} de Cloudinary)`);
  console.log(`FFmpeg (Reels):     ${ffmpeg}`);
  console.log(`Gemini AI:          ${isGeminiEnabled() ? 'ACTIVO' : 'Opcional (usando motor local de alta conversión)'}`);
  console.log(`Cloudinary:         ${isCloudinaryConfigured() ? 'CONFIGURADO' : 'Pendiente (necesario para publicar)'}`);
  console.log(`Meta / IG API:      ${isMetaConfigured() ? 'CONFIGURADO' : 'Pendiente (ver docs/SETUP_META_IG.md)'}`);
  console.log(`DRY_RUN:            ${process.env.DRY_RUN !== 'false' ? 'true (seguro, no publica)' : 'false (publica real)'}\n`);
}

async function runWeeklyPlan() {
  const timeZone = process.env.TIMEZONE || 'America/Argentina/Buenos_Aires';
  const library = await loadMediaLibrary();
  const history = await readJson(PATHS.history, { posts: [] });
  const insights = await readJson(PATHS.insights, { sampleSize: 0 });
  const simulatedHistory = { posts: [...(history.posts || [])] };

  const lines = [
    `# Plan Comercial Semanal — ${BRAND.name}`,
    '',
    `Generado: ${new Date().toLocaleString('es-AR', { timeZone })}`,
    '',
    '| Día | Pilar | Formato | Servicio | Gancho | Palabra clave | Código |',
    '|---|---|---|---|---|---|---|',
  ];

  const detailBlocks = [];

  for (let offset = 0; offset < 7; offset += 1) {
    const d = new Date(Date.now() + offset * 86400000);
    const dateParts = getLocalDateParts(timeZone, d);
    const research = await researchNiche({ month: dateParts.month, insights });
    const brief = await createDailyBrief({
      dateParts,
      library,
      history: simulatedHistory,
      insights,
      research,
      allowAi: false,
    });

    simulatedHistory.posts.push({
      date: brief.date,
      serviceId: brief.serviceId,
      assetsUsed: brief.assetsUsed,
      headline: brief.headline,
    });

    lines.push(
      `| ${brief.weekday} ${brief.date} | ${brief.pillar} | ${brief.format} | ${brief.serviceName} | ${brief.headline} | \`${brief.ctaKeyword}\` | \`${brief.campaignCode}\` |`
    );

    detailBlocks.push(
      `### ${brief.weekday} ${brief.date} — ${brief.pillarLabel} (${brief.format})`,
      `- **Servicio:** ${brief.serviceName}`,
      `- **Gancho:** ${brief.headline}`,
      `- **Por qué vende:** ${brief.marketingRationale}`,
      `- **Archivos:** ${brief.assetsUsed.join(', ')}`,
      `- **WhatsApp pre-armado:** ${brief.ctaWhatsAppUrl}`,
      ''
    );
  }

  lines.push('', '## Detalle estratégico por día', '', ...detailBlocks);
  await fs.mkdir(path.dirname(PATHS.outputWeeklyPlan), { recursive: true });
  await fs.writeFile(PATHS.outputWeeklyPlan, `${lines.join('\n')}\n`, 'utf8');
  console.log(`\n[plan] Plan semanal guardado en: ${PATHS.outputWeeklyPlan}\n`);
}

async function runDaily({ publishMode }) {
  const timeZone = process.env.TIMEZONE || 'America/Argentina/Buenos_Aires';
  const dateParts = getLocalDateParts(timeZone);
  const dryRun = !publishMode || process.env.DRY_RUN !== 'false';
  const forcedFormat = (getArg('format') || process.env.FORCE_FORMAT || '').toUpperCase() || null;
  const forcedPillar = (getArg('pillar') || process.env.FORCE_PILLAR || '').toUpperCase() || null;

  console.log(`\n=== ${BRAND.name.toUpperCase()} — ROBOT DE MARKETING (${dateParts.weekdayName} ${dateParts.isoDate}) ===`);
  console.log(`Modo: ${dryRun ? 'PREVIEW / DRY-RUN (no publica en IG)' : 'PUBLICACIÓN REAL EN INSTAGRAM'}`);

  const [library, history, insights] = await Promise.all([
    loadMediaLibrary(),
    readJson(PATHS.history, { posts: [], stories: [] }),
    readJson(PATHS.insights, { sampleSize: 0 }),
  ]);

  if (!dryRun && process.env.ALLOW_DUPLICATE_DAY !== 'true') {
    const alreadyPublishedToday = (history.posts || []).find(
      (p) => p.date === dateParts.isoDate && Boolean(p.igMediaId)
    );
    if (alreadyPublishedToday) {
      console.log(
        `[skip] Ya se publicó hoy (${dateParts.isoDate}, ig_media_id=${alreadyPublishedToday.igMediaId}). Saliendo sin duplicar.\n`
      );
      return;
    }
  }

  console.log(`[1/4] Investigando nicho y estación (${dateParts.isoDate})...`);
  const research = await researchNiche({ month: dateParts.month, insights });
  console.log(`      Estación: ${research.season.label} · Tendencias vivas: ${research.liveQuestions.length}`);

  console.log('[2/4] Definiendo estrategia comercial del día...');
  const brief = await createDailyBrief({
    dateParts,
    library,
    history,
    insights,
    research,
    forcedFormat,
    forcedPillar,
    allowAi: true,
  });

  console.log(`      Pilar:    ${brief.pillar} (${brief.framework})`);
  console.log(`      Formato:  ${brief.format}`);
  console.log(`      Servicio: ${brief.serviceName}`);
  console.log(`      Motor:    ${brief.sourceEngine}`);
  console.log(`      Gancho:   "${brief.headline}"`);
  console.log(`      CTA:      "${brief.ctaKeyword}" · Código ${brief.campaignCode}`);

  console.log('[3/4] Renderizando pieza visual de alta conversión...');
  await ensureCleanDir(PATHS.outputLatest);
  const tempDir = path.join(PATHS.outputLatest, '_tmp');
  await fs.mkdir(tempDir, { recursive: true });

  let generatedFiles = [];
  if (brief.format === 'REEL') {
    const mp4 = await renderReelVideo({ brief, outputDir: PATHS.outputLatest, tempDir });
    generatedFiles = [mp4];
  } else {
    generatedFiles = await renderPostImages({ brief, outputDir: PATHS.outputLatest, tempDir });
  }

  await fs.rm(tempDir, { recursive: true, force: true });
  await fs.writeFile(path.join(PATHS.outputLatest, 'caption.txt'), brief.caption, 'utf8');
  await writeJson(path.join(PATHS.outputLatest, 'strategy.json'), {
    ...brief,
    generatedFiles: generatedFiles.map((f) => path.basename(f)),
  });

  console.log(`      Archivos listos en: ${PATHS.outputLatest}`);
  generatedFiles.forEach((f) => console.log(`      - ${path.basename(f)}`));

  if (dryRun) {
    console.log('[4/4] DRY-RUN activo: revisá output/latest/ para aprobar la pieza antes de publicar.\n');
    return;
  }

  console.log('[4/4] Publicando en Instagram vía Meta Graph API...');
  const pub = await publishToInstagram({ brief, files: generatedFiles });
  console.log(`      PUBLICADO! ig_media_id=${pub.igMediaId}${pub.permalink ? ` · ${pub.permalink}` : ''}`);

  let tiktokPublishId = null;
  if (brief.format === 'REEL' && generatedFiles[0] && isTikTokConfigured()) {
    try {
      console.log('      Enviando Reel a Borradores de TikTok (@piscinas.wilde)...');
      const tt = await uploadReelToTikTokDrafts(generatedFiles[0]);
      if (!tt.skipped) {
        tiktokPublishId = tt.publishId;
        console.log(`      TIKTOK BORRADOR LISTO! publish_id=${tt.publishId} (revisá la notificación en tu app de TikTok)`);
      }
    } catch (ttErr) {
      console.warn(`      [aviso] No se pudo enviar a TikTok Borradores (IG quedó OK): ${ttErr.message}`);
    }
  }

  history.posts ||= [];
  history.posts.push({
    date: brief.date,
    campaignCode: brief.campaignCode,
    pillar: brief.pillar,
    format: brief.format,
    serviceId: brief.serviceId,
    headline: brief.headline,
    ctaKeyword: brief.ctaKeyword,
    assetsUsed: brief.assetsUsed,
    sourceEngine: brief.sourceEngine,
    igMediaId: pub.igMediaId,
    permalink: pub.permalink,
    tiktokPublishId,
    publishedAt: pub.publishedAt,
  });
  await writeJson(PATHS.history, history);
  console.log('      Historial actualizado en data/history.json\n');
}

async function runStory({ publishMode }) {
  const timeZone = process.env.TIMEZONE || 'America/Argentina/Buenos_Aires';
  const dateParts = getLocalDateParts(timeZone);
  const dryRun = !publishMode || process.env.DRY_RUN === 'true';

  console.log(`\n=== ${BRAND.name.toUpperCase()} — HISTORIA DIARIA (${dateParts.weekdayName} ${dateParts.isoDate}) ===`);
  console.log(`Modo: ${dryRun ? 'PREVIEW / DRY-RUN (no publica Historia)' : 'PUBLICACIÓN REAL DE HISTORIA EN IG'}`);

  const [library, history, insights] = await Promise.all([
    loadMediaLibrary(),
    readJson(PATHS.history, { posts: [], stories: [] }),
    readJson(PATHS.insights, { sampleSize: 0 }),
  ]);

  if (!dryRun && process.env.ALLOW_DUPLICATE_DAY !== 'true') {
    const alreadyPublishedToday = (history.stories || []).find(
      (s) => s.date === dateParts.isoDate && Boolean(s.igMediaId)
    );
    if (alreadyPublishedToday) {
      console.log(
        `[skip] Ya se publicó una Historia hoy (${dateParts.isoDate}, ig_media_id=${alreadyPublishedToday.igMediaId}). Saliendo sin duplicar.\n`
      );
      return;
    }
  }

  const research = await researchNiche({ month: dateParts.month, insights });
  // Rotamos el pilar de las Historias según el día para no repetir siempre el mismo título
  const storyPillars = ['CIERRE', 'DOLOR', 'PRUEBA_SOCIAL', 'URGENCIA_ESTACIONAL', 'DESEO', 'PRUEBA_SOCIAL', 'URGENCIA_ESTACIONAL'];
  const storyPillar = storyPillars[dateParts.weekdayIndex % storyPillars.length];

  const brief = await createDailyBrief({
    dateParts,
    library,
    history,
    insights,
    research,
    forcedFormat: 'POST',
    forcedPillar: storyPillar,
    allowAi: true,
    isStory: true,
  });

  brief.format = 'STORY';
  brief.storyBadge = `ZONA SUR Y AMBA · MANDANOS FOTO POR DM`;

  await ensureCleanDir(PATHS.outputLatest);
  const tempDir = path.join(PATHS.outputLatest, '_tmp');
  await fs.mkdir(tempDir, { recursive: true });

  const storyPath = await renderStoryImage({ brief, outputDir: PATHS.outputLatest, tempDir });
  await fs.rm(tempDir, { recursive: true, force: true });
  await writeJson(path.join(PATHS.outputLatest, 'story-strategy.json'), brief);
  console.log(`      Historia generada en: ${storyPath}`);
  console.log(`      Gancho: "${brief.headline}" · Foto: ${brief.assetsUsed[0]}`);

  if (dryRun) {
    console.log('      DRY-RUN activo: revisá output/latest/story.png.\n');
    return;
  }

  const pub = await publishStoryToInstagram({ filePath: storyPath });
  console.log(`      HISTORIA PUBLICADA! ig_media_id=${pub.igMediaId}`);

  history.stories ||= [];
  history.stories.push({
    date: dateParts.isoDate,
    headline: brief.headline,
    asset: brief.assetsUsed[0] || null,
    igMediaId: pub.igMediaId,
    publishedAt: pub.publishedAt,
  });
  await writeJson(PATHS.history, history);
  console.log('      Historial de Historias actualizado en data/history.json\n');
}

async function main() {
  const mode = getArg('mode', 'preview');
  if (mode === 'check') return runCheck();
  if (mode === 'plan') return runWeeklyPlan();
  if (mode === 'insights') return refreshInsights();
  if (mode === 'story-preview') return runStory({ publishMode: false });
  if (mode === 'story-publish') return runStory({ publishMode: true });
  if (mode === 'publish') return runDaily({ publishMode: true });
  return runDaily({ publishMode: false });
}

main().catch((err) => {
  console.error('\n[ERROR]', err.message);
  process.exit(1);
});
