# pw-ig-bot — Robot de Marketing y Ventas en Instagram para Piscinas Wilde

Este proyecto es independiente de la web `piscinas-wilde`. Su objetivo no es "publicar por publicar", sino funcionar como un **Director de Marketing + Copywriter + Diseñador + Analista de Ventas** diario para **@piscinaswilde** (Wilde, Avellaneda, Quilmes, Lanús, Berazategui y Zona Sur).

## ¿Qué hace todos los días?
1. **Investiga el nicho en Argentina**: analiza la estación real (verano, otoño, invierno, primavera), búsquedas vivas en Google Argentina y tus propias métricas de Instagram (`data/insights.json`).
2. **Aplica un embudo semanal orientado a vender**:
   - **Lunes (`DOLOR` · Reel)**: ataca pérdidas, agua verde, bomba ruidosa o pintura saltada (PAS).
   - **Martes (`AUTORIDAD` · Carrusel)**: guía técnica guardable que demuestra oficio real.
   - **Miércoles (`PRUEBA_SOCIAL` · Post)**: obra real terminada en Zona Sur.
   - **Jueves (`OBJECION` · Carrusel)**: hormigón vs. fibra, por qué lo barato sale caro.
   - **Viernes (`URGENCIA_ESTACIONAL` · Reel)**: oportunidad de temporada + llamado pre-finde.
   - **Sábado (`DESEO` · Reel)**: iluminación LED nocturna y patio transformado.
   - **Domingo (`CIERRE` · Post)**: oferta sin fricción (presupuesto sin cargo + palabra clave + WhatsApp).
3. **Diseña la pieza visual real**:
   - **Post / Carrusel 4:5 (1080×1350)** con Sharp + SVG sobre tus fotos reales.
   - **Reel vertical 9:16 (1080×1920)** con FFmpeg: si hay videos en `assets/videos/`, les pone overlays comerciales y CTA; si solo hay fotos, arma un Reel dinámico con movimiento Ken Burns y guion en 4 escenas.
4. **Escribe copy persuasivo en voseo argentino** con gancho fuerte, código de campaña (`PW-YYMMDD-...`), palabra clave medible (`HORMIGON`, `REFORMA`, `PERDIDA`, etc.) y CTA a WhatsApp `11 6976-4506`.
5. **Publica en Instagram (fotos, carruseles y Reels)** via Meta Graph API y **aprende cada semana** de tus métricas reales (priorizando *comentarios > compartidos > guardados > likes*).

## Comandos rápidos
```bash
npm.cmd run check     # Verifica fotos, videos, FFmpeg, Gemini, Cloudinary y Meta
npm.cmd run plan      # Genera el plan comercial semanal completo en output/weekly-plan.md
npm.cmd run preview   # Genera hoy una pieza real (PNGs o MP4 + caption + estrategia) sin publicar
npm.cmd run publish   # Genera y publica en Instagram (requiere DRY_RUN=false y tokens)
npm.cmd run insights  # Baja métricas reales de Meta y actualiza el aprendizaje
```

Podés forzar un formato o pilar para probar:
```bash
node src/index.js --mode=preview --format=CAROUSEL --pillar=AUTORIDAD
node src/index.js --mode=preview --format=REEL --pillar=DOLOR
```

## Cómo agregar tus fotos y videos nuevos
- Poné fotos reales en `assets/photos/` (JPG/PNG/WEBP).
- Poné videos reales en `assets/videos/` (MP4/MOV/WEBM).
- Opcional: describilas en `assets/catalog.json` para que el robot sepa exactamente qué obra, zona y servicio muestra cada archivo.
- O activá `CLOUDINARY_SOURCE_ENABLED=true` para leer directo desde tu carpeta de Cloudinary.

## Próxima conexión
Seguí la guía [docs/SETUP_META_IG.md](docs/SETUP_META_IG.md) para conectar Instagram + Meta Graph API, Cloudinary y Gemini AI (opcional, gratis) y dejarlo corriendo solo todos los días en GitHub Actions.
