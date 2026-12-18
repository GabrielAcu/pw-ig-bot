// ==============================================================
// CEREBRO DE NEGOCIO — PISCINAS WILDE
// Todo lo que el robot sabe de tu empresa, tus servicios, tu zona
// y los dolores/objeciones reales de tus clientes en Zona Sur.
// ==============================================================

export const BRAND = {
  name: 'Piscinas Wilde',
  shortName: 'PW',
  instagramHandle: '@piscinaswilde',
  instagramUrl: 'https://www.instagram.com/piscinaswilde/',
  facebookUrl: 'https://www.facebook.com/PiscinasenWilde/',
  tiktokHandle: '@piscinas.wilde',
  websiteUrl: 'https://piscinaswilde.vercel.app',
  quoteUrl: 'https://piscinaswilde.vercel.app/presupuesto',
  whatsappDisplay: '11 6976-4506',
  whatsappNumber: '5491169764506',
  email: 'piscinaswilde@gmail.com',
  slogan: 'Tu piscina, nuestro compromiso.',
  secondarySlogan: 'Tu lugar de verano, todo el año.',
  baseLocation: 'Wilde, Buenos Aires',
  coverageAreas: [
    'Wilde',
    'Avellaneda',
    'Quilmes',
    'Lanús',
    'Berazategui',
    'Zona Sur',
  ],
  brandColors: {
    navy: '#061527',
    deepBlue: '#0b2545',
    ocean: '#0ea5e9',
    cyan: '#22d3ee',
    gold: '#f59e0b',
    white: '#ffffff',
    slate: '#cbd5e1',
  },
  // Reglas estrictas de honestidad comercial
  truthRules: [
    'NUNCA inventes precios ni descuentos porcentuales falsos.',
    'NUNCA prometas plazos irreales ni garantías que no existan.',
    'Usá voseo argentino natural (vos, tu patio, escribinos, consultanos, presupuestá).',
    'Hablá como un constructor/técnico que sabe del oficio: directo, claro y confiable, sin humo ni exceso de emojis.',
    'Mencioná zonas reales de Zona Sur (Wilde, Avellaneda, Quilmes, Lanús, Berazategui).',
    'El presupuesto es sin cargo — usalo como barrera cero para que escriban.',
  ],
};

// Servicios ordenados por impacto comercial (podés ajustar "priority" 1-10)
export const SERVICES = [
  {
    id: 'hormigon',
    name: 'Piscinas de Hormigón Armado',
    shortName: 'Hormigón Armado',
    priority: 10,
    tags: ['hormigon', 'obra', 'escalera', 'terminada', 'prueba_hidraulica'],
    keyword: 'HORMIGON',
    promise: 'Diseño 100% a medida y estructura para toda la vida que valoriza tu propiedad.',
    pains: [
      'tenés un patio con medidas complicadas y las estándar no entran bien',
      'querés invertir una sola vez y no renegar con arreglos cada verano',
      'buscás playa húmeda, escalera romana o iluminación LED integrada',
    ],
    proof: [
      'Estructura de hormigón armado diseñada según tu terreno',
      'Prueba hidráulica de estanqueidad antes de entregar',
      'Obra llave en mano: cañerías, bomba, filtro y tablero eléctrico',
    ],
  },
  {
    id: 'remodelacion',
    name: 'Rehabilitación y Remodelación Integral',
    shortName: 'Remodelación',
    priority: 9,
    tags: ['remodelacion', 'pintura', 'escalera', 'nocturna', 'detalle', 'sala_maquinas'],
    keyword: 'REFORMA',
    promise: 'Transformamos una pileta vieja, fisurada o que pierde agua en una pileta como nueva.',
    pains: [
      'tu pileta baja de nivel todos los días y no sabés dónde pierde',
      'la pintura se descascara o el skimmer y las cañerías ya cumplieron su ciclo',
      'gastás fortuna en agua y químicos porque el sistema de filtrado no da más',
    ],
    proof: [
      'Recambio de skimmer, toma de fondo, retornos y cañerías',
      'Reparación de fisuras, impermeabilización y pintura específica',
      'Actualización de luces LED 12V seguras y bordes atérmicos',
    ],
  },
  {
    id: 'filtraciones',
    name: 'Detección y Reparación de Filtraciones',
    shortName: 'Filtraciones',
    priority: 9,
    tags: ['prueba_hidraulica', 'detalle', 'sala_maquinas', 'reparacion'],
    keyword: 'PERDIDA',
    promise: 'Detectamos el origen real de la pérdida y la solucionamos de raíz (no con parches).',
    pains: [
      'cargás la pileta todas las semanas y sigue bajando el nivel',
      'ya probaste parches o pinturas "mágicas" y volvió a perder',
      'aparece humedad alrededor del borde o en la sala de máquinas',
    ],
    proof: [
      'Control de estanqueidad y prueba hidráulica real en cañerías y vaso',
      'Revisión de skimmer, retornos, toma de fondo y uniones',
      'Solución definitiva pensada para durar temporadas',
    ],
  },
  {
    id: 'sala_maquinas',
    name: 'Bombas, Filtros y Tableros Eléctricos',
    shortName: 'Equipos y Tablero',
    priority: 8,
    tags: ['sala_maquinas', 'bomba', 'filtro', 'electricidad'],
    keyword: 'FILTRO',
    promise: 'Agua cristalina con menos horas de trabajo y una instalación eléctrica segura.',
    pains: [
      'el agua se pone verde al toque aunque le tires cloro',
      'la bomba hace ruido, no aspira bien o el filtro devuelve suciedad',
      'tenés cables sueltos cerca del agua sin protecciones ni timer automático',
    ],
    proof: [
      'Instalación prolija con llaves esféricas independientes para cada línea',
      'Tablero reglamentario con protecciones y timer programable',
      'Dimensionamiento correcto de bomba y filtro según los litros reales',
    ],
  },
  {
    id: 'pintura',
    name: 'Pintura Profesional de Piscinas',
    shortName: 'Pintura',
    priority: 8,
    tags: ['pintura', 'terminada', 'escalera', 'detalle'],
    keyword: 'PINTURA',
    promise: 'Preparación real de la superficie para que la pintura dure temporadas enteras.',
    pains: [
      'la pintás en noviembre y en enero ya se está ampollada o saliendo',
      'el fondo está áspero, manchado o difícil de limpiar',
      'querés renovarle la cara antes de recibir visitas este verano',
    ],
    proof: [
      'Limpieza profunda, sellado de fisuras y preparación de adherencia',
      'Pintura específica para piscinas de alta resistencia química',
      'Terminación prolija en escaleras, retornos y línea de flotación',
    ],
  },
  {
    id: 'fibra',
    name: 'Piscinas de Fibra',
    shortName: 'Fibra',
    priority: 7,
    tags: ['fibra', 'terminada', 'nocturna', 'verano'],
    keyword: 'FIBRA',
    promise: 'Instalación ágil y bajo mantenimiento para empezar a disfrutar más rápido.',
    pains: [
      'querés disfrutar la pileta rápido sin semanas de obra pesada',
      'buscás una superficie lisa, segura para chicos y fácil de limpiar',
      'necesitás optimizar tu presupuesto sin resignar terminación ni filtrado',
    ],
    proof: [
      'Asiento técnico nivelado y cañerías instaladas con criterio',
      'Borde atérmico antideslizante y sistema de filtrado completo',
      'Asesoramiento honesto para comparar fibra vs. hormigón en tu patio',
    ],
  },
  {
    id: 'mantenimiento',
    name: 'Limpieza Profunda y Mantenimiento',
    shortName: 'Mantenimiento',
    priority: 7,
    tags: ['nocturna', 'terminada', 'sala_maquinas', 'limpieza'],
    keyword: 'AGUA',
    promise: 'Recuperamos agua verde y la dejamos lista para meterse sin que pierdas tu finde.',
    pains: [
      'el agua se puso verde o turbia justo antes del fin de semana',
      'gastás un montón en cloro y alguicida pero nunca queda transparente',
      'no tenés tiempo de pasar el barrefondo ni medir el pH',
    ],
    proof: [
      'Recuperación de agua verde, limpieza de fondo y paredes',
      'Control y balance real de pH y cloración',
      'Diagnóstico de si el problema es químico o del filtro/bomba',
    ],
  },
  {
    id: 'iluminacion',
    name: 'Iluminación LED Subacuática',
    shortName: 'Luces LED',
    priority: 6,
    tags: ['nocturna', 'escalera', 'terminada', 'remodelacion'],
    keyword: 'LUCES',
    promise: 'Disfrutá tu pileta también de noche con iluminación 12V segura y bajo consumo.',
    pains: [
      'a las 8 de la noche el patio queda oscuro y la pileta no se luce',
      'tenés reflectores viejos quemados o con instalación peligrosa',
      'querés darle un salto estético al jardín sin hacer una obra gigante',
    ],
    proof: [
      'Circuito 12V seguro con transformador y protecciones',
      'LEDs subacuáticos de bajo consumo y excelente apertura de luz',
      'Integrado al tablero eléctrico para prenderla con comodidad',
    ],
  },
];

// Estacionalidad real en Argentina (Hemisferio Sur)
export function getArgentinaSeason(month1to12) {
  if ([12, 1, 2].includes(month1to12)) {
    return {
      key: 'verano',
      label: 'Verano (Temporada Alta)',
      buyerMindset:
        'Urgencia máxima: calor, pileta verde, bombas que fallan, pérdidas urgentes, pintura rápida y ganas de disfrutar hoy.',
      angleFocus: [
        'Resolvé tu problema de agua verde, pérdida o bomba antes del próximo finde',
        'Puestas a punto, luces LED para noches de verano y mantenimiento',
        'Reservar visita técnica para reparaciones rápidas o planificar obra',
      ],
      seasonalCta: 'Escribinos hoy por WhatsApp y decinos qué necesitás resolver antes del finde.',
      trendQueries: ['piscina agua verde solucion', 'reparar perdida pileta', 'pintura para piletas', 'construccion piletas zona sur'],
    };
  }
  if ([3, 4, 5].includes(month1to12)) {
    return {
      key: 'otono',
      label: 'Otoño (Post-Temporada Inteligente)',
      buyerMindset:
        'Fin del calor: el cliente ahora SÍ nota qué le falló en el verano y tiene tiempo de reparar, pintar o planificar la obra sin apuro.',
      angleFocus: [
        'Repará hoy la pérdida o bomba que te amargó el verano',
        'El mejor momento para pintar y remodelar con calma',
        'Planificá tu piscina de hormigón antes de la próxima temporada',
      ],
      seasonalCta: 'Aprovechá el otoño para dejarla lista sin las corridas de noviembre.',
      trendQueries: ['remodelar pileta', 'mantenimiento pileta invierno', 'construir pileta otono'],
    };
  }
  if ([6, 7, 8].includes(month1to12)) {
    return {
      key: 'invierno',
      label: 'Invierno (Preventa Estratégica)',
      buyerMindset:
        'Construcción inteligente: sin colas de verano, mejor disponibilidad de obra y tiempo para llegar a noviembre con el agua llena.',
      angleFocus: [
        'El que construye en invierno estrena el primer día de calor',
        'Remodelaciones integrales sin perder ni un día de verano',
        'Cuidado de invierno para no arrancar de cero en primavera',
      ],
      seasonalCta: 'Pedí tu presupuesto sin cargo ahora y asegurá lugar para estrenar en verano.',
      trendQueries: ['construir pileta en invierno', 'presupuesto pileta hormigon', 'piletas de fibra vs hormigon'],
    };
  }
  return {
    key: 'primavera',
    label: 'Primavera (Pre-Temporada)',
    buyerMindset:
      'Cuenta regresiva al verano: la agenda se llena rápido. Quienes quieren piscina nueva o remodelación deciden ahora.',
    angleFocus: [
      'Últimas semanas para arrancar obra y llegar al verano',
      'Puesta a punto, revisión de filtros/bombas y pintura antes del calor',
      'Presupuestos de hormigón y fibra con agenda de temporada',
    ],
    seasonalCta: 'No esperes a diciembre: escribinos esta semana y reservá diagnóstico.',
    trendQueries: ['puesta a punto pileta', 'pintar pileta antes del verano', 'cuanto tarda construir una pileta'],
  };
}

export function getWhatsAppLink(message) {
  return `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
