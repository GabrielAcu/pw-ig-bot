import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { BRAND } from '../../config/brand.js';
import { resolveAssetToLocalFile } from '../media/library.js';
import { renderReelOverlayPng } from './imageRenderer.js';

const REEL_W = 1080;
const REEL_H = 1920;
const DEFAULT_AUDIO_PATH = path.resolve(process.cwd(), 'assets', 'audio', 'summer-groove.mp3');

async function hasBackgroundMusic() {
  try {
    await fs.access(DEFAULT_AUDIO_PATH);
    return true;
  } catch {
    return false;
  }
}

export async function resolveFfmpegPath() {
  try {
    const mod = await import('@ffmpeg-installer/ffmpeg');
    if (mod?.default?.path) return mod.default.path;
    if (mod?.path) return mod.path;
  } catch {
    // Caemos al ffmpeg del sistema si no está el paquete
  }
  return 'ffmpeg';
}

function runFfmpeg(ffmpegPath, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    proc.on('error', (err) => reject(err));
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg salió con código ${code}: ${stderr.slice(-500)}`));
    });
  });
}

// Renderiza un Reel vertical 9:16 real (MP4 H.264/AAC listo para Instagram Reels)
// - Si recibe un video real en brief.assets, lo adapta a 9:16 y le pone overlays de marketing.
// - Si solo hay fotos reales, crea un Reel dinámico con zoom suave (Ken Burns) + overlays.
export async function renderReelVideo({ brief, outputDir, tempDir }) {
  const ffmpegPath = await resolveFfmpegPath();
  await fs.mkdir(tempDir, { recursive: true });

  const accent = brief.pillar === 'DOLOR' || brief.pillar === 'URGENCIA_ESTACIONAL' || brief.pillar === 'CIERRE'
    ? BRAND.brandColors.gold
    : BRAND.brandColors.cyan;

  const scenes = brief.reelScenes?.length
    ? brief.reelScenes
    : [
        { durationSec: 3.5, badge: 'PISCINAS WILDE', headline: brief.headline, subheadline: brief.subheadline },
        { durationSec: 3.5, badge: 'PEDÍ TU PRESUPUESTO', headline: `Comentá "${brief.ctaKeyword}"`, subheadline: `WhatsApp ${BRAND.whatsappDisplay}` },
      ];

  const outMp4 = path.join(outputDir, 'reel.mp4');
  const videoAsset = brief.assets.find((a) => a.type === 'video');

  // Creamos overlays PNG para cada escena
  const overlays = [];
  for (let i = 0; i < scenes.length; i += 1) {
    const ovPath = path.join(tempDir, `overlay-${i}.png`);
    await renderReelOverlayPng({ scene: scenes[i], accent, index: i, total: scenes.length, outPath: ovPath });
    overlays.push(ovPath);
  }

  if (videoAsset) {
    // MODO A: Video real del usuario + overlays dinámicos estilo CapCut + música de fondo
    const localVideo = await resolveAssetToLocalFile(videoAsset, tempDir);
    const totalDuration = scenes.reduce((sum, s) => sum + Number(s.durationSec || 3.5), 0);
    const useMusic = await hasBackgroundMusic();

    const inputs = ['-y', '-i', localVideo];
    overlays.forEach((ov) => inputs.push('-i', ov));
    if (useMusic) {
      inputs.push('-stream_loop', '-1', '-i', DEFAULT_AUDIO_PATH);
    }

    let filter = `[0:v]scale=${REEL_W}:${REEL_H}:force_original_aspect_ratio=increase,crop=${REEL_W}:${REEL_H},eq=brightness=0.06:contrast=1.06:saturation=1.18,setsar=1,fps=30[base]`;
    let lastLabel = 'base';
    let t = 0;
    scenes.forEach((scene, i) => {
      const start = t.toFixed(2);
      const end = (t + Number(scene.durationSec || 3.5)).toFixed(2);
      t += Number(scene.durationSec || 3.5);
      const nextLabel = `v${i}`;
      filter += `;[${lastLabel}][${i + 1}:v]overlay=0:0:enable='between(t,${start},${end})'[${nextLabel}]`;
      lastLabel = nextLabel;
    });

    const audioArgs = [];
    if (useMusic) {
      const musicIdx = overlays.length + 1;
      const fadeOutStart = Math.max(0.5, totalDuration - 1.2).toFixed(2);
      filter += `;[${musicIdx}:a]volume=0.35,afade=t=in:st=0:d=0.6,afade=t=out:st=${fadeOutStart}:d=1.1[aud]`;
      audioArgs.push('-map', '[aud]');
    } else {
      audioArgs.push('-map', '0:a?');
    }

    await runFfmpeg(ffmpegPath, [
      ...inputs,
      '-filter_complex', filter,
      '-map', `[${lastLabel}]`,
      ...audioArgs,
      '-t', totalDuration.toFixed(2),
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      outMp4,
    ]);

    return outMp4;
  }

  // MODO B: Fotos reales -> Reel dinámico 9:16 con movimiento suave (Ken Burns) + overlays
  const segmentPaths = [];
  for (let i = 0; i < scenes.length; i += 1) {
    const asset = brief.assets[i % brief.assets.length];
    const localPhoto = await resolveAssetToLocalFile(asset, tempDir);
    const baseImg = path.join(tempDir, `scene-base-${i}.png`);

    // Pre-escalamos ligeramente más grande y realzamos brillo para que la pileta luzca luminosa
    await sharp(localPhoto)
      .resize(1240, 2200, { fit: 'cover', position: 'center' })
      .modulate({ brightness: 1.2, saturation: 1.22 })
      .png()
      .toFile(baseImg);

    const dur = Number(scenes[i].durationSec || 3.5);
    const frames = Math.max(30, Math.round(dur * 30));
    const segMp4 = path.join(tempDir, `seg-${i}.mp4`);

    // Zoom suave alternado (acercamiento / alejamiento) para sensación de video real
    const zoomExpr = i % 2 === 0
      ? `min(zoom+0.0012,1.12)`
      : `if(lte(zoom,1.0),1.12,max(1.0,zoom-0.0012))`;

    await runFfmpeg(ffmpegPath, [
      '-y',
      '-loop', '1',
      '-i', baseImg,
      '-i', overlays[i],
      '-filter_complex',
      `[0:v]zoompan=z='${zoomExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${REEL_W}x${REEL_H}:fps=30[bg];[bg][1:v]overlay=0:0,format=yuv420p[out]`,
      '-map', '[out]',
      '-t', dur.toFixed(2),
      '-r', '30',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-pix_fmt', 'yuv420p',
      segMp4,
    ]);

    segmentPaths.push(segMp4);
  }

  const concatListPath = path.join(tempDir, 'concat.txt');
  const concatContent = segmentPaths
    .map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`)
    .join('\n');
  await fs.writeFile(concatListPath, concatContent, 'utf8');

  // Unimos segmentos y agregamos música de fondo suave (o silencio AAC si no existe)
  const useMusic = await hasBackgroundMusic();
  const totalDur = scenes.reduce((sum, s) => sum + Number(s.durationSec || 3.5), 0);
  const audioInputs = useMusic
    ? ['-stream_loop', '-1', '-i', DEFAULT_AUDIO_PATH, '-af', `volume=0.35,afade=t=in:st=0:d=0.6,afade=t=out:st=${Math.max(0.5, totalDur - 1.2).toFixed(2)}:d=1.1`]
    : ['-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100'];

  await runFfmpeg(ffmpegPath, [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatListPath,
    ...audioInputs,
    '-shortest',
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    outMp4,
  ]);

  return outMp4;
}
