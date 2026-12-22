import fs from 'node:fs/promises';

const TIKTOK_TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/';
const TIKTOK_INBOX_INIT_URL = 'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/';

export function isTikTokConfigured() {
  return Boolean(
    process.env.TIKTOK_CLIENT_KEY?.trim() &&
    process.env.TIKTOK_CLIENT_SECRET?.trim() &&
    process.env.TIKTOK_REFRESH_TOKEN?.trim()
  );
}

async function refreshTikTokAccessToken() {
  const body = new URLSearchParams({
    client_key: process.env.TIKTOK_CLIENT_KEY.trim(),
    client_secret: process.env.TIKTOK_CLIENT_SECRET.trim(),
    grant_type: 'refresh_token',
    refresh_token: process.env.TIKTOK_REFRESH_TOKEN.trim(),
  });

  const res = await fetch(TIKTOK_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  const data = await res.json();
  if (!res.ok || data.error || !data.access_token) {
    throw new Error(`TikTok OAuth refresh falló (${res.status}): ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

// Envía un video MP4 local a la bandeja de Borradores (Inbox / Drafts) de TikTok
// usando Content Posting API v2 (FILE_UPLOAD, no requiere auditoría pública ni dominio verificado).
export async function uploadReelToTikTokDrafts(videoFilePath) {
  if (!isTikTokConfigured()) {
    return { skipped: true, reason: 'TIKTOK_CLIENT_KEY / SECRET / REFRESH_TOKEN no configurados' };
  }

  const accessToken = await refreshTikTokAccessToken();
  const videoBuf = await fs.readFile(videoFilePath);
  const videoSize = videoBuf.length;

  // Para videos <= 64 MB se puede subir en 1 solo chunk
  const initRes = await fetch(TIKTOK_INBOX_INIT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify({
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: videoSize,
        chunk_size: videoSize,
        total_chunk_count: 1,
      },
    }),
  });

  const initData = await initRes.json();
  if (!initRes.ok || initData.error?.code !== 'ok' || !initData.data?.upload_url) {
    throw new Error(`TikTok inbox init falló (${initRes.status}): ${JSON.stringify(initData)}`);
  }

  const { publish_id: publishId, upload_url: uploadUrl } = initData.data;

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Length': String(videoSize),
      'Content-Range': `bytes 0-${videoSize - 1}/${videoSize}`,
    },
    body: videoBuf,
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`TikTok PUT video falló (${putRes.status}): ${errText.slice(0, 300)}`);
  }

  return {
    skipped: false,
    publishId,
    videoSize,
  };
}
