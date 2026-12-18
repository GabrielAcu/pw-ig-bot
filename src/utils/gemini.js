// ==============================================================
// CONECTOR OPCIONAL CON GEMINI API (TIER GRATUITO)
// Si existe GEMINI_API_KEY en .env / GitHub Secrets, potencia al
// estratega para redactar piezas frescas y únicas cada día.
// ==============================================================

export function isGeminiEnabled() {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export async function generateJsonWithGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.85,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.warn(`[gemini] Error HTTP ${res.status}: ${errText.slice(0, 200)}`);
      return null;
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    return JSON.parse(text);
  } catch (err) {
    console.warn(`[gemini] Fallback a motor local: ${err.message}`);
    return null;
  }
}
