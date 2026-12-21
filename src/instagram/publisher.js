import { isCloudinaryConfigured, uploadFileToCloudinary } from './cloudinary.js';

export function isMetaConfigured() {
  return Boolean(
    process.env.IG_USER_ID?.trim()
    && process.env.META_ACCESS_TOKEN?.trim()
  );
}

function getGraphBase() {
  const version = process.env.META_GRAPH_VERSION?.trim() || 'v23.0';
  return `https://graph.facebook.com/${version}`;
}

async function graphPost(endpoint, params, tokenOverride = null) {
  const token = tokenOverride || process.env.META_ACCESS_TOKEN?.trim();
  const body = new URLSearchParams({ ...params, access_token: token });
  const res = await fetch(`${getGraphBase()}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(`Meta Graph API (${endpoint}): ${data?.error?.message || res.status}`);
  }
  return data;
}

async function graphGet(endpoint, params = {}, tokenOverride = null) {
  const token = tokenOverride || process.env.META_ACCESS_TOKEN?.trim();
  const qs = new URLSearchParams({ ...params, access_token: token }).toString();
  const res = await fetch(`${getGraphBase()}/${endpoint}?${qs}`);
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(`Meta Graph API GET (${endpoint}): ${data?.error?.message || res.status}`);
  }
  return data;
}

async function getFacebookPageToken(fbPageId) {
  try {
    const accounts = await graphGet('me/accounts', { fields: 'id,name,access_token' });
    const list = accounts.data || [];
    if (fbPageId) {
      const exact = list.find((p) => String(p.id) === String(fbPageId));
      if (exact) return { id: String(exact.id), token: exact.access_token };
    }
    const byName = list.find((p) => /piscinas?\s*wilde/i.test(String(p.name || '')));
    if (byName) return { id: String(byName.id), token: byName.access_token };
    return null;
  } catch {
    return null;
  }
}

async function waitForContainerReady(creationId, { maxAttempts = 30, intervalMs = 4000 } = {}) {
  for (let i = 0; i < maxAttempts; i += 1) {
    const status = await graphGet(creationId, { fields: 'status_code,status' });
    if (status.status_code === 'FINISHED') return status;
    if (status.status_code === 'ERROR' || status.status_code === 'EXPIRED') {
      throw new Error(`El contenedor ${creationId} falló: ${status.status_code} ${status.status || ''}`);
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Timeout esperando procesamiento de contenedor ${creationId} en Meta.`);
}

// Publica POST (imagen), CAROUSEL (2-10 imágenes) o REEL (video MP4 9:16) en Instagram
export async function publishToInstagram({ brief, files }) {
  if (!isMetaConfigured()) {
    throw new Error('Faltan IG_USER_ID o META_ACCESS_TOKEN. Revisá docs/SETUP_META_IG.md.');
  }
  if (!isCloudinaryConfigured()) {
    throw new Error('Faltan credenciales CLOUDINARY_*. Instagram Graph API requiere URL HTTPS pública.');
  }

  const igUserId = process.env.IG_USER_ID.trim();
  let creationId;
  let fbMediaUrl = null;
  let fbIsVideo = false;

  if (brief.format === 'REEL') {
    const videoFile = files.find((f) => f.endsWith('.mp4'));
    if (!videoFile) throw new Error('No se encontró reel.mp4 para publicar.');

    console.log('[publish] Subiendo Reel a Cloudinary...');
    const uploaded = await uploadFileToCloudinary(videoFile, 'video');
    fbMediaUrl = uploaded.url;
    fbIsVideo = true;

    console.log('[publish] Creando contenedor REELS en Instagram...');
    const container = await graphPost(`${igUserId}/media`, {
      media_type: 'REELS',
      video_url: uploaded.url,
      caption: brief.caption,
      share_to_feed: 'true',
      thumb_offset: '1500',
    });

    console.log('[publish] Esperando procesamiento de video en Meta...');
    await waitForContainerReady(container.id, { maxAttempts: 45, intervalMs: 5000 });
    creationId = container.id;
  } else if (brief.format === 'CAROUSEL' && files.length > 1) {
    console.log(`[publish] Subiendo ${files.length} slides a Cloudinary...`);
    const childIds = [];
    for (const imgPath of files) {
      const uploaded = await uploadFileToCloudinary(imgPath, 'image');
      const child = await graphPost(`${igUserId}/media`, {
        image_url: uploaded.url,
        is_carousel_item: 'true',
      });
      await waitForContainerReady(child.id, { maxAttempts: 15, intervalMs: 2500 });
      childIds.push(child.id);
    }

    console.log('[publish] Creando contenedor CAROUSEL...');
    const parent = await graphPost(`${igUserId}/media`, {
      media_type: 'CAROUSEL',
      children: childIds.join(','),
      caption: brief.caption,
    });
    await waitForContainerReady(parent.id, { maxAttempts: 15, intervalMs: 2500 });
    creationId = parent.id;
  } else {
    const imgPath = files[0];
    console.log('[publish] Subiendo placa a Cloudinary...');
    const uploaded = await uploadFileToCloudinary(imgPath, 'image');
    fbMediaUrl = uploaded.url;
    fbIsVideo = false;

    console.log('[publish] Creando contenedor de imagen en Instagram...');
    const container = await graphPost(`${igUserId}/media`, {
      image_url: uploaded.url,
      caption: brief.caption,
    });
    await waitForContainerReady(container.id, { maxAttempts: 15, intervalMs: 2500 });
    creationId = container.id;
  }

  console.log('[publish] Publicando en Instagram...');
  const published = await graphPost(`${igUserId}/media_publish`, {
    creation_id: creationId,
  });

  // Intentamos recuperar el permalink real para registrarlo en history.json
  let permalink = null;
  try {
    const details = await graphGet(published.id, { fields: 'permalink,timestamp' });
    permalink = details.permalink || null;
  } catch {
    // No es crítico si falla
  }

  // Publicación automática espejo en la Página de Facebook de Piscinas Wilde
  let fbPostId = null;
  if (process.env.PUBLISH_TO_FACEBOOK !== 'false' && fbMediaUrl) {
    try {
      const page = await getFacebookPageToken(process.env.FB_PAGE_ID?.trim());
      if (page?.token) {
        console.log(`[publish] Publicando también en Página de Facebook (${page.id})...`);
        const fbRes = fbIsVideo
          ? await graphPost(`${page.id}/videos`, { file_url: fbMediaUrl, description: brief.caption }, page.token)
          : await graphPost(`${page.id}/photos`, { url: fbMediaUrl, caption: brief.caption }, page.token);
        fbPostId = fbRes.id || null;
      }
    } catch (err) {
      console.warn(`[publish] Aviso Facebook (Instagram sí publicó OK): ${err.message}`);
    }
  }

  return {
    igMediaId: published.id,
    fbPostId,
    permalink,
    publishedAt: new Date().toISOString(),
  };
}

// Publica una Historia (imagen 9:16 o video 9:16) en Instagram vía Meta Graph API
export async function publishStoryToInstagram({ filePath }) {
  if (!isMetaConfigured()) {
    throw new Error('Faltan IG_USER_ID o META_ACCESS_TOKEN. Revisá docs/SETUP_META_IG.md.');
  }
  if (!isCloudinaryConfigured()) {
    throw new Error('Faltan credenciales CLOUDINARY_*. Instagram Graph API requiere URL HTTPS pública.');
  }

  const igUserId = process.env.IG_USER_ID.trim();
  const isVideo = filePath.toLowerCase().endsWith('.mp4');

  console.log(`[story] Subiendo Historia (${isVideo ? 'video' : 'imagen'}) a Cloudinary...`);
  const uploaded = await uploadFileToCloudinary(filePath, isVideo ? 'video' : 'image');

  console.log('[story] Creando contenedor STORIES en Instagram...');
  const params = isVideo
    ? { media_type: 'STORIES', video_url: uploaded.url }
    : { media_type: 'STORIES', image_url: uploaded.url };

  const container = await graphPost(`${igUserId}/media`, params);
  await waitForContainerReady(container.id, { maxAttempts: isVideo ? 35 : 15, intervalMs: isVideo ? 4000 : 2500 });

  console.log('[story] Publicando Historia en Instagram...');
  const published = await graphPost(`${igUserId}/media_publish`, {
    creation_id: container.id,
  });

  return {
    igMediaId: published.id,
    publishedAt: new Date().toISOString(),
  };
}
