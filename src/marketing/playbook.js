// ==============================================================
// PLAYBOOK DE MARKETING DIRECTO — PISCINAS WILDE
// Frameworks probados para vender servicios de ticket alto en IG:
// PAS (Problema-Agitación-Solución), AIDA, Prueba Social,
// Manejo de Objeciones, Urgencia Estacional y Cierre Directo.
// ==============================================================

export const PILLARS = {
  DOLOR: {
    key: 'DOLOR',
    label: 'Dolor y Diagnóstico',
    framework: 'PAS (Problema → Agitación → Solución)',
    goal: 'Que el cliente diga "eso me pasa exactamente a mí" y escriba para resolverlo.',
    defaultFormat: 'REEL',
    badge: 'DIAGNÓSTICO REAL',
    accent: '#f59e0b',
    kpiFocus: 'comments',
  },
  AUTORIDAD: {
    key: 'AUTORIDAD',
    label: 'Autoridad Técnica',
    framework: 'Educativo de alto valor (Guía guardable)',
    goal: 'Demostrar que sabés del oficio de verdad. Genera guardados y confianza para tickets altos.',
    defaultFormat: 'CAROUSEL',
    badge: 'CRITERIO TÉCNICO',
    accent: '#22d3ee',
    kpiFocus: 'saved',
  },
  PRUEBA_SOCIAL: {
    key: 'PRUEBA_SOCIAL',
    label: 'Obra Real / Resultado',
    framework: 'Caso real (Contexto → Trabajo → Resultado)',
    goal: 'Mostrar hechos reales en Zona Sur. Nada vende más que una obra terminada en tu barrio.',
    defaultFormat: 'POST',
    badge: 'OBRA REAL',
    accent: '#0ea5e9',
    kpiFocus: 'shares',
  },
  OBJECION: {
    key: 'OBJECION',
    label: 'Derribar Objeciones',
    framework: 'Mito vs. Realidad / Comparativa honesta',
    goal: 'Destrabar el miedo a gastar mal, elegir mal o contratar al equivocado.',
    defaultFormat: 'CAROUSEL',
    badge: 'ANTES DE INVERTIR',
    accent: '#38bdf8',
    kpiFocus: 'saved',
  },
  URGENCIA_ESTACIONAL: {
    key: 'URGENCIA_ESTACIONAL',
    label: 'Urgencia Estacional',
    framework: 'Oportunidad de momento + CTA rápido',
    goal: 'Convertir indecisos aprovechando el clima real y la agenda de temporada en Argentina.',
    defaultFormat: 'REEL',
    badge: 'AGENDA DE TEMPORADA',
    accent: '#f59e0b',
    kpiFocus: 'comments',
  },
  DESEO: {
    key: 'DESEO',
    label: 'Deseo y Estilo de Vida',
    framework: 'AIDA visual (Atención → Deseo → Acción)',
    goal: 'Hacer que se imaginen usando la pileta con su familia esta misma noche o verano.',
    defaultFormat: 'REEL',
    badge: 'TU PATIO, OTRO NIVEL',
    accent: '#22d3ee',
    kpiFocus: 'shares',
  },
  CIERRE: {
    key: 'CIERRE',
    label: 'Cierre Directo',
    framework: 'Oferta clara (Presupuesto por WhatsApp + visita según distancia)',
    goal: 'Empujar mensajes directos y WhatsApps concretos con medidas o fotos del patio.',
    defaultFormat: 'POST',
    badge: 'PEDÍ TU PRESUPUESTO',
    accent: '#f59e0b',
    kpiFocus: 'comments',
  },
};

// Calendario semanal del embudo (0 = Domingo ... 6 = Sábado)
export const WEEKLY_FUNNEL = {
  1: 'DOLOR',               // Lunes: abre la semana atacando un problema real
  2: 'AUTORIDAD',           // Martes: carrusel técnico para guardados y confianza
  3: 'PRUEBA_SOCIAL',       // Miércoles: obra real en Zona Sur
  4: 'OBJECION',            // Jueves: comparativa / derriba miedos antes de invertir
  5: 'URGENCIA_ESTACIONAL', // Viernes: empuja consulta pre-finde / agenda
  6: 'DESEO',               // Sábado: aspiracional (luces, patio, disfrute)
  0: 'CIERRE',              // Domingo: cierre directo por WhatsApp
};

// Reglas de hashtags (estrategia actual IG para negocio local: 10-12 hashtags quirúrgicos,
// combinando barrios de Zona Sur + problema urgente + servicio, sin caer en 30 hashtags spam)
export const HASHTAG_CLUSTERS = {
  local: ['#PiscinasWilde', '#Wilde', '#Avellaneda', '#Quilmes', '#Lanus', '#Berazategui', '#ZonaSur', '#BuenosAires'],
  hormigon: ['#PiscinasDeHormigon', '#PiletasDeHormigon', '#ConstruccionDePiscinas', '#PiletasZonaSur', '#ObrasZonaSur'],
  fibra: ['#PiscinasDeFibra', '#PiletasDeFibra', '#InstalacionDePiscinas', '#PiletasZonaSur', '#VeranoEnCasa'],
  remodelacion: ['#RemodelacionDePiscinas', '#ReparacionDePiletas', '#PinturaDePiscinas', '#PuestaAPunto', '#PiletasZonaSur'],
  filtraciones: ['#Filtraciones', '#PerdidasDeAgua', '#ReparacionDePiletas', '#ReparacionDePiscinas', '#PiletasZonaSur'],
  sala_maquinas: ['#FiltroDePiscina', '#BombaDePiscina', '#ReparacionDeBombas', '#SalaDeMaquinas', '#MantenimientoDePiletas'],
  pintura: ['#PinturaDePiscinas', '#PinturaDePiletas', '#RenovaTuPileta', '#PuestaAPunto', '#PiletasZonaSur'],
  mantenimiento: ['#LimpiezaDePiletas', '#MantenimientoDePiscinas', '#AguaVerde', '#AguaCristalina', '#PuestaAPunto'],
  iluminacion: ['#IluminacionLED', '#PiscinasDeNoche', '#LucesDePiscina', '#RemodelacionDePiscinas', '#VeranoEnCasa'],
};

export function buildHashtags(serviceId, location = 'Zona Sur') {
  const localTags = ['#PiscinasWilde', '#ZonaSur'];
  const locTag = `#${location.replace(/\s+/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`;
  if (!localTags.includes(locTag) && location !== 'Zona Sur') localTags.push(locTag);
  for (const tag of HASHTAG_CLUSTERS.local) {
    if (localTags.length >= 6) break;
    if (!localTags.includes(tag)) localTags.push(tag);
  }
  const nicheTags = (HASHTAG_CLUSTERS[serviceId] || HASHTAG_CLUSTERS.mantenimiento).slice(0, 5);
  return [...new Set([...localTags, ...nicheTags])].slice(0, 11);
}
