import path from 'node:path';
import sharp from 'sharp';
import { BRAND } from '../../config/brand.js';
import { resolveAssetToLocalFile } from '../media/library.js';

const POST_W = 1080;
const POST_H = 1350;

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapText(text = '', maxCharsPerLine = 22, maxLines = 4) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine || !current) {
      current = candidate;
    } else if (lines.length < maxLines - 1) {
      lines.push(current);
      current = word;
    } else {
      // Última línea permitida: nunca truncamos palabras; agregamos acá el resto
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function renderLinesSvg(lines, { x, yStart, lineHeight, fontSize, fill, weight = 800, anchor = 'start', opacity = 1 }) {
  return lines
    .map(
      (line, idx) =>
        `<text x="${x}" y="${yStart + idx * lineHeight}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="${fontSize}" font-weight="${weight}" fill="${fill}" fill-opacity="${opacity}" text-anchor="${anchor}">${escapeXml(line)}</text>`
    )
    .join('\n');
}

function buildCoverOverlaySvg({ badge, headline, subheadline, accent, slideIndex, totalSlides, width = POST_W, height = POST_H }) {
  const isReel = height > 1500;
  const headlineLines = wrapText(headline, isReel ? 18 : 20, 4);
  const subLines = wrapText(subheadline, 44, 3);
  const titleSize = isReel ? 72 : 74;
  const titleLineH = isReel ? 88 : 88;
  const footerY = height - (isReel ? 220 : 120);
  const subY = footerY - 64 - (subLines.length - 1) * 42;
  // titleLastBaseline arriba de subY con buen aire; titleY es la baseline de la 1ª línea
  const titleY = subY - 58 - (headlineLines.length - 1) * titleLineH;
  // SVG text sube ~0.78*fontSize por encima de su baseline -> dejamos separación amplia con el badge
  const badgeY = titleY - Math.round(titleSize * 0.92) - 68;
  const badgeW = Math.min(width - 140, Math.max(260, badge.length * 16 + 64));

  const progressIndicator = totalSlides > 1
    ? `<text x="${width - 72}" y="94" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="26" font-weight="700" fill="#ffffff" fill-opacity="0.9" text-anchor="end">${slideIndex + 1}/${totalSlides}</text>`
    : '';

  return `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="topGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#072a4a" stop-opacity="0.34"/>
      <stop offset="12%" stop-color="#072a4a" stop-opacity="0.0"/>
    </linearGradient>
    <linearGradient id="botGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#072a4a" stop-opacity="0.0"/>
      <stop offset="62%" stop-color="#072a4a" stop-opacity="0.0"/>
      <stop offset="78%" stop-color="#072a4a" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#072a4a" stop-opacity="0.86"/>
    </linearGradient>
  </defs>

  <rect width="${width}" height="${height}" fill="url(#topGrad)"/>
  <rect width="${width}" height="${height}" fill="url(#botGrad)"/>

  <!-- Top brand bar -->
  <rect x="64" y="60" width="52" height="52" rx="14" fill="${accent}"/>
  <text x="90" y="95" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="25" font-weight="900" fill="#061527" text-anchor="middle">${BRAND.shortName}</text>
  <text x="132" y="95" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="28" font-weight="800" fill="#ffffff">${escapeXml(BRAND.name.toUpperCase())}</text>
  ${progressIndicator}

  <!-- Badge -->
  <rect x="64" y="${badgeY}" width="${badgeW}" height="48" rx="24" fill="${accent}"/>
  <text x="${64 + badgeW / 2}" y="${badgeY + 32}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="22" font-weight="900" fill="#061527" text-anchor="middle" letter-spacing="1">${escapeXml(badge.toUpperCase())}</text>

  <!-- Main Hook Headline -->
  ${renderLinesSvg(headlineLines, {
    x: 64,
    yStart: titleY,
    lineHeight: titleLineH,
    fontSize: titleSize,
    fill: '#ffffff',
    weight: 900,
  })}

  <!-- Subheadline -->
  ${renderLinesSvg(subLines, {
    x: 64,
    yStart: subY,
    lineHeight: 42,
    fontSize: 32,
    fill: '#e2e8f0',
    weight: 500,
  })}

  <!-- Footer CTA bar -->
  <line x1="64" y1="${footerY - 12}" x2="${width - 64}" y2="${footerY - 12}" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>
  <text x="64" y="${footerY + 34}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="26" font-weight="800" fill="${accent}">WhatsApp ${escapeXml(BRAND.whatsappDisplay)}</text>
  <text x="${width - 64}" y="${footerY + 34}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="24" font-weight="600" fill="#cbd5e1" text-anchor="end">${escapeXml(BRAND.instagramHandle)}</text>
</svg>`.trim();
}

function buildValueSlideSvg({ badge, headline, subheadline, bullets = [], accent, slideIndex, totalSlides }) {
  const headlineLines = wrapText(headline, 24, 3);
  const subLines = wrapText(subheadline, 48, 3);
  const badgeW = Math.min(POST_W - 140, Math.max(260, badge.length * 16 + 64));
  const titleY = 290;
  const subY = titleY + (headlineLines.length - 1) * 74 + 66;
  let bulletY = subY + (subLines.length - 1) * 42 + 78;

  const bulletsSvg = bullets.slice(0, 4).map((b, i) => {
    const bLines = wrapText(b, 42, 3);
    const boxH = Math.max(116, bLines.length * 39 + 54);
    const currentY = bulletY;
    bulletY += boxH + 26;
    const textBlockH = (bLines.length - 1) * 39;
    const textStartY = currentY + boxH / 2 - textBlockH / 2 + 10;
    return `
      <rect x="64" y="${currentY}" width="${POST_W - 128}" height="${boxH}" rx="22" fill="#0f294a" fill-opacity="0.9" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
      <circle cx="118" cy="${currentY + boxH / 2}" r="24" fill="${accent}"/>
      <text x="118" y="${currentY + boxH / 2 + 9}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="25" font-weight="900" fill="#061527" text-anchor="middle">${i + 1}</text>
      ${renderLinesSvg(bLines, {
        x: 168,
        yStart: textStartY,
        lineHeight: 39,
        fontSize: 29,
        fill: '#f8fafc',
        weight: 600,
      })}`;
  }).join('\n');

  return `
<svg width="${POST_W}" height="${POST_H}" viewBox="0 0 ${POST_W} ${POST_H}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${POST_W}" height="${POST_H}" fill="#061527" fill-opacity="0.86"/>
  <rect x="64" y="60" width="52" height="52" rx="14" fill="${accent}"/>
  <text x="90" y="95" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="25" font-weight="900" fill="#061527" text-anchor="middle">${BRAND.shortName}</text>
  <text x="132" y="95" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="28" font-weight="800" fill="#ffffff">${escapeXml(BRAND.name.toUpperCase())}</text>
  <text x="${POST_W - 64}" y="95" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="26" font-weight="700" fill="#ffffff" text-anchor="end">${slideIndex + 1}/${totalSlides}</text>

  <rect x="64" y="162" width="${badgeW}" height="46" rx="23" fill="${accent}"/>
  <text x="${64 + badgeW / 2}" y="193" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="21" font-weight="900" fill="#061527" text-anchor="middle">${escapeXml(badge.toUpperCase())}</text>

  ${renderLinesSvg(headlineLines, {
    x: 64,
    yStart: titleY,
    lineHeight: 74,
    fontSize: 60,
    fill: '#ffffff',
    weight: 900,
  })}

  ${renderLinesSvg(subLines, {
    x: 64,
    yStart: subY,
    lineHeight: 42,
    fontSize: 30,
    fill: '#bae6fd',
    weight: 500,
  })}

  ${bulletsSvg}

  <line x1="64" y1="${POST_H - 132}" x2="${POST_W - 64}" y2="${POST_H - 132}" stroke="#ffffff" stroke-opacity="0.2" stroke-width="2"/>
  <text x="64" y="${POST_H - 86}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="25" font-weight="800" fill="${accent}">Deslizá para ver más →</text>
  <text x="${POST_W - 64}" y="${POST_H - 86}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="24" font-weight="600" fill="#cbd5e1" text-anchor="end">${escapeXml(BRAND.instagramHandle)}</text>
</svg>`.trim();
}

function buildCtaSlideSvg({ badge, headline, subheadline, ctaLabel, keyword, accent, slideIndex, totalSlides }) {
  const headlineLines = wrapText(headline, 21, 3);
  const subLines = wrapText(subheadline, 36, 4);

  return `
<svg width="${POST_W}" height="${POST_H}" viewBox="0 0 ${POST_W} ${POST_H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ctaBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#061527" stop-opacity="0.93"/>
      <stop offset="100%" stop-color="#0b2f57" stop-opacity="0.94"/>
    </linearGradient>
  </defs>
  <rect width="${POST_W}" height="${POST_H}" fill="url(#ctaBg)"/>

  <rect x="64" y="60" width="52" height="52" rx="14" fill="${accent}"/>
  <text x="90" y="95" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="25" font-weight="900" fill="#061527" text-anchor="middle">${BRAND.shortName}</text>
  <text x="132" y="95" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="28" font-weight="800" fill="#ffffff">${escapeXml(BRAND.name.toUpperCase())}</text>
  <text x="${POST_W - 64}" y="95" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="26" font-weight="700" fill="#ffffff" text-anchor="end">${slideIndex + 1}/${totalSlides}</text>

  <rect x="${POST_W / 2 - 200}" y="290" width="400" height="52" rx="26" fill="${accent}"/>
  <text x="${POST_W / 2}" y="325" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="23" font-weight="900" fill="#061527" text-anchor="middle">${escapeXml(badge.toUpperCase())}</text>

  ${renderLinesSvg(headlineLines, {
    x: POST_W / 2,
    yStart: 440,
    lineHeight: 84,
    fontSize: 66,
    fill: '#ffffff',
    weight: 900,
    anchor: 'middle',
  })}

  ${renderLinesSvg(subLines, {
    x: POST_W / 2,
    yStart: 440 + headlineLines.length * 84 + 28,
    lineHeight: 48,
    fontSize: 33,
    fill: '#e2e8f0',
    weight: 500,
    anchor: 'middle',
  })}

  <!-- Keyword pill -->
  <rect x="190" y="830" width="${POST_W - 380}" height="128" rx="28" fill="#0f294a" stroke="${accent}" stroke-width="4"/>
  <text x="${POST_W / 2}" y="878" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="24" font-weight="700" fill="#bae6fd" text-anchor="middle">COMENTÁ ESTA PALABRA</text>
  <text x="${POST_W / 2}" y="932" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="50" font-weight="900" fill="${accent}" text-anchor="middle">${escapeXml((keyword || 'PRESUPUESTO').toUpperCase())}</text>

  <!-- WhatsApp button -->
  <rect x="150" y="1008" width="${POST_W - 300}" height="96" rx="48" fill="${accent}"/>
  <text x="${POST_W / 2}" y="1068" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="34" font-weight="900" fill="#061527" text-anchor="middle">${escapeXml(ctaLabel || `WHATSAPP ${BRAND.whatsappDisplay}`)}</text>

  <text x="${POST_W / 2}" y="${POST_H - 96}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="26" font-weight="600" fill="#cbd5e1" text-anchor="middle">Wilde · Avellaneda · Quilmes · Lanús · Berazategui</text>
</svg>`.trim();
}

export async function renderPostImages({ brief, outputDir, tempDir }) {
  const accent = brief.pillar === 'DOLOR' || brief.pillar === 'URGENCIA_ESTACIONAL' || brief.pillar === 'CIERRE'
    ? BRAND.brandColors.gold
    : BRAND.brandColors.cyan;

  const slides = brief.format === 'CAROUSEL' ? brief.slides : [brief.slides[0]];
  const totalSlides = slides.length;
  const outputFiles = [];

  for (let i = 0; i < slides.length; i += 1) {
    const slide = slides[i];
    const asset = brief.assets[i % brief.assets.length];
    const localPhotoPath = await resolveAssetToLocalFile(asset, tempDir);

    const svg = slide.kind === 'cta'
      ? buildCtaSlideSvg({ ...slide, accent, slideIndex: i, totalSlides })
      : slide.kind === 'value'
        ? buildValueSlideSvg({ ...slide, accent, slideIndex: i, totalSlides })
        : buildCoverOverlaySvg({ ...slide, accent, slideIndex: i, totalSlides });

    const outPath = path.join(outputDir, totalSlides > 1 ? `slide-${String(i + 1).padStart(2, '0')}.png` : 'post.png');

    await sharp(localPhotoPath)
      .resize(POST_W, POST_H, { fit: 'cover', position: 'center' })
      .modulate({ brightness: 1.12, saturation: 1.18 })
      .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
      .png({ quality: 92 })
      .toFile(outPath);

    outputFiles.push(outPath);
  }

  return outputFiles;
}

// Genera una Historia vertical 9:16 (1080x1920) pensada para generar respuestas por DM y WhatsApp
export async function renderStoryImage({ brief, outputDir, tempDir }) {
  const STORY_W = 1080;
  const STORY_H = 1920;
  const accent = BRAND.brandColors.gold;
  const asset = brief.assets[0];
  const localPhotoPath = await resolveAssetToLocalFile(asset, tempDir);

  const headlineLines = wrapText(brief.headline, 17, 4);
  const subLines = wrapText(brief.subheadline, 34, 3);
  const badge = (brief.storyBadge || `TURNOS ESTA SEMANA · ${(brief.zone || 'ZONA SUR').toUpperCase()}`).slice(0, 38);
  const badgeW = Math.min(STORY_W - 140, Math.max(300, badge.length * 16 + 70));

  const ctaBoxY = 1410;
  const subY = ctaBoxY - 78 - (subLines.length - 1) * 46;
  const titleY = subY - 66 - (headlineLines.length - 1) * 92;
  const badgeY = titleY - 126;

  const svg = `
<svg width="${STORY_W}" height="${STORY_H}" viewBox="0 0 ${STORY_W} ${STORY_H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="storyTop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#07223d" stop-opacity="0.45"/>
      <stop offset="15%" stop-color="#07223d" stop-opacity="0.0"/>
    </linearGradient>
    <linearGradient id="storyBot" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#07223d" stop-opacity="0.0"/>
      <stop offset="52%" stop-color="#07223d" stop-opacity="0.0"/>
      <stop offset="70%" stop-color="#07223d" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#07223d" stop-opacity="0.92"/>
    </linearGradient>
  </defs>

  <rect width="${STORY_W}" height="${STORY_H}" fill="url(#storyTop)"/>
  <rect width="${STORY_W}" height="${STORY_H}" fill="url(#storyBot)"/>

  <!-- Zona segura superior (debajo de barra de usuario de IG Stories) -->
  <rect x="64" y="210" width="52" height="52" rx="14" fill="${accent}"/>
  <text x="90" y="245" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="25" font-weight="900" fill="#061527" text-anchor="middle">${BRAND.shortName}</text>
  <text x="132" y="245" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="28" font-weight="800" fill="#ffffff">${escapeXml(BRAND.name.toUpperCase())}</text>

  <!-- Badge comercial -->
  <rect x="64" y="${badgeY}" width="${badgeW}" height="52" rx="26" fill="${accent}"/>
  <text x="${64 + badgeW / 2}" y="${badgeY + 34}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="22" font-weight="900" fill="#061527" text-anchor="middle">${escapeXml(badge.toUpperCase())}</text>

  <!-- Titular grande -->
  ${renderLinesSvg(headlineLines, {
    x: 64,
    yStart: titleY,
    lineHeight: 92,
    fontSize: 78,
    fill: '#ffffff',
    weight: 900,
  })}

  <!-- Bajada -->
  ${renderLinesSvg(subLines, {
    x: 64,
    yStart: subY,
    lineHeight: 46,
    fontSize: 34,
    fill: '#e2e8f0',
    weight: 500,
  })}

  <!-- Caja CTA (arriba de la zona segura de "Enviar mensaje" de IG) -->
  <rect x="64" y="${ctaBoxY}" width="${STORY_W - 128}" height="216" rx="30" fill="#0f294a" fill-opacity="0.94" stroke="${accent}" stroke-width="3"/>
  <text x="${STORY_W / 2}" y="${ctaBoxY + 58}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="25" font-weight="800" fill="#bae6fd" text-anchor="middle">RESPONDÉ ESTA HISTORIA CON "${escapeXml((brief.ctaKeyword || 'INFO').toUpperCase())}"</text>
  <rect x="130" y="${ctaBoxY + 82}" width="${STORY_W - 260}" height="74" rx="37" fill="${accent}"/>
  <text x="${STORY_W / 2}" y="${ctaBoxY + 130}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="33" font-weight="900" fill="#061527" text-anchor="middle">WHATSAPP ${escapeXml(BRAND.whatsappDisplay)}</text>
  <text x="${STORY_W / 2}" y="${ctaBoxY + 194}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="24" font-weight="600" fill="#cbd5e1" text-anchor="middle">Consultas por WhatsApp · piscinas-wilde.vercel.app</text>
</svg>`.trim();

  const outPath = path.join(outputDir, 'story.png');
  await sharp(localPhotoPath)
    .resize(STORY_W, STORY_H, { fit: 'cover', position: 'center' })
    .modulate({ brightness: 1.2, saturation: 1.22 })
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .png({ quality: 92 })
    .toFile(outPath);

  return outPath;
}

// Genera un overlay PNG transparente 1080x1920 estilo CapCut para superponer sobre Reels/TikTok con FFmpeg
export async function renderReelOverlayPng({ scene, accent, index, total, outPath }) {
  const W = 1080;
  const H = 1920;
  const totalScenes = Math.max(1, Number(total || 1));
  const currentIdx = Math.max(0, Number(index || 0));

  // Barra de progreso segmentada arriba (estilo CapCut / Reels)
  const barMargin = 56;
  const barGap = 14;
  const barW = Math.floor((W - barMargin * 2 - barGap * (totalScenes - 1)) / totalScenes);
  const progressBars = Array.from({ length: totalScenes }, (_, i) => {
    const x = barMargin + i * (barW + barGap);
    const fill = i <= currentIdx ? accent : '#ffffff';
    const opacity = i <= currentIdx ? '0.96' : '0.28';
    return `<rect x="${x}" y="84" width="${barW}" height="10" rx="5" fill="${fill}" fill-opacity="${opacity}"/>`;
  }).join('\n  ');

  const headlineLines = wrapText(scene.headline || '', 22, 4);
  const maxLineLen = headlineLines.reduce((m, l) => Math.max(m, l.length), 0);
  const headlineSize = maxLineLen > 24 || headlineLines.length >= 4 ? 50 : headlineLines.length === 3 ? 56 : 62;
  const headlineLH = Math.round(headlineSize * 1.2);
  const subLines = wrapText(scene.subheadline || '', 30, 2);
  const badgeText = (scene.badge || 'PISCINAS WILDE').toUpperCase();
  const badgeW = Math.min(720, Math.max(280, badgeText.length * 19 + 72));
  const badgeX = Math.round((W - badgeW) / 2);

  // Zona segura central-inferior (arriba de los botones de IG/TikTok, sin tapar el centro de la pileta)
  const badgeY = headlineLines.length >= 4 ? 1080 : 1130;
  const headlineY = badgeY + 120;
  const subY = headlineY + headlineLines.length * headlineLH + 26;
  const subBoxH = subLines.length ? subLines.length * 46 + 34 : 0;

  // Texto principal estilo CapCut: blanco bold con contorno oscuro grueso + sombra suave
  const headlineSvg = headlineLines
    .map((line, i) => {
      const y = headlineY + i * headlineLH;
      return `
  <text x="${W / 2}" y="${y + 4}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="${headlineSize}" font-weight="900" fill="#020617" fill-opacity="0.72" text-anchor="middle">${escapeXml(line)}</text>
  <text x="${W / 2}" y="${y}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="${headlineSize}" font-weight="900" fill="#ffffff" stroke="#061527" stroke-width="10" paint-order="stroke" stroke-linejoin="round" text-anchor="middle">${escapeXml(line)}</text>`;
    })
    .join('');

  const subSvg = subLines.length
    ? `
  <rect x="96" y="${subY - 40}" width="${W - 192}" height="${subBoxH}" rx="26" fill="#061527" fill-opacity="0.76" stroke="${accent}" stroke-opacity="0.55" stroke-width="2"/>
  ${subLines
    .map(
      (line, idx) =>
        `<text x="${W / 2}" y="${subY + 8 + idx * 46}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="34" font-weight="700" fill="#f1f5f9" text-anchor="middle">${escapeXml(line)}</text>`
    )
    .join('\n  ')}`
    : '';

  const svg = `
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <!-- Barra de progreso segmentada -->
  ${progressBars}

  <!-- Marca discreta arriba a la izquierda (sin tapar la pileta) -->
  <rect x="56" y="122" width="330" height="62" rx="31" fill="#061527" fill-opacity="0.72" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.5"/>
  <rect x="68" y="132" width="42" height="42" rx="12" fill="${accent}"/>
  <text x="89" y="161" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="22" font-weight="900" fill="#061527" text-anchor="middle">PW</text>
  <text x="124" y="161" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="24" font-weight="800" fill="#ffffff" letter-spacing="1.5">PISCINAS WILDE</text>

  <!-- Pill estilo CapCut -->
  <rect x="${badgeX}" y="${badgeY}" width="${badgeW}" height="56" rx="28" fill="${accent}"/>
  <text x="${W / 2}" y="${badgeY + 37}" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="25" font-weight="900" fill="#061527" letter-spacing="1.6" text-anchor="middle">${escapeXml(badgeText)}</text>

  <!-- Título dinámico con contorno grueso -->
  ${headlineSvg}

  <!-- Subtítulo en cápsula translúcida -->
  ${subSvg}
</svg>`.trim();

  await sharp({
    create: {
      width: W,
      height: H,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .png()
    .toFile(outPath);

  return outPath;
}
