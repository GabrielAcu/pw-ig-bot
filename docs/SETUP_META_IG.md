# Guía paso a paso: Conectar Meta / Instagram Graph API + Cloudinary + Gemini

Tu robot ya funciona hoy mismo en modo preview (`npm run preview`). Cuando quieras que **publique solo todos los días** en `@piscinaswilde` y **aprenda de tus métricas reales**, seguí estos 4 pasos una sola vez.

---

## Paso 1: Verificar requisitos de Instagram + Meta
1. Tu cuenta `@piscinaswilde` debe ser **Cuenta Profesional (Empresa o Creador)** (Configuración → Tipo de cuenta y herramientas).
2. Debe estar vinculada a una **Página de Facebook** de Piscinas Wilde (Configuración de la Página → Cuentas vinculadas → Instagram).

---

## Paso 2: Obtener `IG_USER_ID` y `META_ACCESS_TOKEN` (que no venza cada 2 horas)
1. Entrá a https://developers.facebook.com/apps y creá una app tipo **Negocios / Business**.
2. Agregá el producto **Instagram** (o usá **Graph API Explorer**).
3. En **Graph API Explorer** (https://developers.facebook.com/tools/explorer):
   - Elegí tu app.
   - En permisos agregá:
     - `instagram_basic`
     - `instagram_content_publish`
     - `instagram_manage_insights`
     - `pages_show_list`
     - `pages_read_engagement`
   - Generá el token y aceptá los permisos eligiendo tu Página de Facebook y `@piscinaswilde`.
4. Extendé el token a **larga duración (60 días)** o mejor creá un **System User Token sin vencimiento** en Meta Business Suite → Configuración del negocio → Usuarios del sistema → Generar token con esos mismos permisos.
5. Para obtener tu **`IG_USER_ID`**:
   - Consultá `GET /me/accounts?fields=name,instagram_business_account` en Graph API Explorer.
   - Copiá el `instagram_business_account.id` → ese número es tu `IG_USER_ID`.

> **Importante:** Nunca pegues tus tokens en el código ni los subas a GitHub. Usá `.env` (local) y **GitHub → Settings → Secrets and variables → Actions** (nube).

---

## Paso 3: Conectar Cloudinary (gratis)
Instagram Graph API **no acepta archivos locales**: necesita una URL HTTPS pública para descargar la foto o el Reel.
1. Usá la misma cuenta gratuita de Cloudinary de tu web `piscinas-wilde` (https://console.cloudinary.com).
2. Copiá:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
3. *(Opcional pero recomendado)*: si querés que el robot tome automáticamente las fotos/videos nuevos que subís desde el celu en el panel `/admin` de tu web, activá `CLOUDINARY_SOURCE_ENABLED=true`.

---

## Paso 4: Activar Gemini AI (opcional, tier gratis)
1. Entrá a https://aistudio.google.com/apikey y creá una API key gratuita.
2. Guardala como `GEMINI_API_KEY`.
   - Con Gemini activo, el bot redacta copys, ganchos y guiones frescos cada día usando el playbook comercial + tendencias de búsqueda en Argentina + métricas aprendidas.
   - Sin clave, igual funciona usando el motor local de plantillas de alta conversión.

---

## Paso 5: Cargar los Secrets en GitHub para que corra todos los días solo
En tu repo `https://github.com/GabrielAcu/pw-ig-bot`:
**Settings → Secrets and variables → Actions → New repository secret**:
- `IG_USER_ID`
- `META_ACCESS_TOKEN`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `GEMINI_API_KEY` *(opcional)*
- `CLOUDINARY_SOURCE_ENABLED` (`true` o `false`)
- `DRY_RUN` (dejalo en `true` hasta revisar tu primer artifact en Actions; cuando te guste, pasalo a `false`!)

Listo: todos los días a las **19:00 hs Argentina**, GitHub Actions genera y publica la pieza del día y guarda el historial en `data/history.json`. Los lunes a las **09:00 hs Argentina** baja tus métricas reales y actualiza `data/insights.json` para vender cada vez mejor.
