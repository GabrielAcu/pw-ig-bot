import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim()
    && process.env.CLOUDINARY_API_KEY?.trim()
    && process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

// Sube un archivo local (PNG/MP4) a Cloudinary usando firma SHA-1
// y devuelve una URL HTTPS pública para que Instagram Graph API la descargue.
export async function uploadFileToCloudinary(filePath, resourceType = 'image') {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const folder = process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || 'pw-ig-bot';

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Faltan variables CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY o CLOUDINARY_API_SECRET.');
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const fileBuf = await fs.readFile(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = resourceType === 'video' ? 'video/mp4' : ext === '.png' ? 'image/png' : 'image/jpeg';

  const form = new FormData();
  form.append('file', new Blob([fileBuf], { type: mime }), path.basename(filePath));
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`;
  const res = await fetch(url, { method: 'POST', body: form });
  const data = await res.json();

  if (!res.ok || !data.secure_url) {
    throw new Error(`Error subiendo a Cloudinary: ${data?.error?.message || res.status}`);
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    resourceType,
  };
}
