# Piscinas Wilde — Bot de Instagram (`pw-ig-bot`)

Bot en **Node.js** (no hace falta Python: hace lo mismo y usa el mismo lenguaje que tu web `piscinas-wilde`).  
Corre **gratis en la nube (GitHub Actions)**, así tu PC puede estar apagada.

## Qué hace
- Todos los días a las **19:00 hs (Argentina)** elige una publicación pensada para **vender** (dolor, autoridad, obra real, objeciones, urgencia de temporada, deseo y cierre a WhatsApp `11 6976-4506`).
- Crea la imagen (4:5), carrusel (4 slides) o Reel (9:16) y el texto en voseo argentino.
- Sube el archivo a Cloudinary y lo publica en `@piscinaswilde` por Meta Graph API.
- Los lunes a las **09:00 hs** lee tus métricas para aprender qué trae más consultas.

---

## Checklist para conectarlo (vamos uno por uno)

### Paso 1 — Instagram y Facebook listos ✅
- [x] `@piscinaswilde` está en modo **Cuenta Profesional** (Empresa / Business — categoría: *Servicio de piscinas y bañeras de hidromasaje*).
- [x] `@piscinaswilde` está vinculada a la **Página de Facebook** *Piscinas Wilde* (`PiscinasenWilde`).

### Paso 2 — Meta Developers (`IG_USER_ID` y `META_ACCESS_TOKEN`) ✅
- [x] Crear app tipo **Negocios (Business)** (`Piscinas Wilde Bot`, App ID `1174445395078553`)
- [x] Obtener `IG_USER_ID` (`17841427228910753`)
- [x] Obtener `META_ACCESS_TOKEN` (token extendido a 60 días vía Graph API Explorer)

*(Detalle técnico guardado en [docs/SETUP_META_IG.md](docs/SETUP_META_IG.md))*

### Paso 3 — Cloudinary ✅
- [x] Copiar `CLOUDINARY_CLOUD_NAME` (`llrn8duu`)
- [x] Copiar `CLOUDINARY_API_KEY`
- [x] Copiar `CLOUDINARY_API_SECRET`

### Paso 4 — Gemini AI *(opcional, gratis sin tarjeta)* ✅
- [x] Crear `GEMINI_API_KEY` en https://aistudio.google.com/apikey

### Paso 5 — Cargar las claves en GitHub ✅
- [x] Cargar `IG_USER_ID` y `META_ACCESS_TOKEN` en GitHub Secrets
- [x] Cargar las 3 claves de `CLOUDINARY_*` en GitHub Secrets
- [x] Cargar `GEMINI_API_KEY` en GitHub Secrets
- [x] Dejar `DRY_RUN` en `true` para la primera prueba (por defecto ya corre en `true`)

### Paso 6 — Probar y encender
- [ ] Correr prueba manual desde `GitHub → Actions → Publicación diaria Instagram → Run workflow` (`dry_run = true`)
- [ ] Revisar las imágenes / Reel generados
- [ ] Cambiar `DRY_RUN` a `false` para que publique solo todos los días

### Paso 7 — Fotos y videos limpios ✅
- [x] Reemplazar las fotos temporales con marca de agua (`obra-sala-maquinas.jpg`, `obra-terminada-escalera.jpg`)
- [x] Agregar tus 10 fotos reales y 2 videos MP4 reales de puesta a punto/hidrolavado/pintura en `assets/photos/` y `assets/videos/`

---

## Comandos locales (solo si querés probar en tu PC)
```bash
npm.cmd run check     # Ver estado del robot
npm.cmd run plan      # Ver plan semanal en output/weekly-plan.md
npm.cmd run preview   # Generar hoy una publicación de prueba sin publicar
```
