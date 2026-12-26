/** Todo el texto de la landing vive aquí: cámbialo sin tocar el diseño. */
export const site = {
  name: 'Orlando Maya',
  role: 'Creo aplicaciones web, móviles y de escritorio, desde la idea hasta el servidor.',
  description: 'Portafolio de Orlando Maya: Pulsso, MyWorship, Devotion y un orquestador de bots.',
  about: [
    'Hago herramientas que uso y que otras personas también pueden usar: para ordenar la semana, estudiar o dirigir una presentación en vivo.',
    'Me encargo del recorrido completo: el diseño, la interfaz, la API, la base de datos y el despliegue en mi propio servidor.',
  ],
  github: 'https://github.com/OrlandoMaya',
  /** Aplicación a la que lleva «Entrar» */
  app: import.meta.env.PUBLIC_APP_URL ?? 'https://calendar.pulsso.online',
}

export interface Project {
  id: string
  name: string
  tagline: string
  problem: string
  work: string
  stack: string[]
  /** Sin enlace: se muestra `status` */
  url?: string
  status: string
  planet: { colors: [string, string, string]; bands: number; seed: number; ring?: boolean }
}

export const projects: Project[] = [
  {
    id: 'pulsso',
    name: 'Pulsso',
    tagline: 'La semana completa en un solo lugar',
    problem: 'Agenda, hábitos, gastos y proyectos suelen quedar repartidos en varias aplicaciones.',
    work: 'Calendario con tareas que se repiten, presupuesto mensual y diagramas de proyecto que se programan en la agenda.',
    stack: ['React', 'NestJS', 'MongoDB', 'Android'],
    url: 'https://calendar.pulsso.online',
    status: 'En línea',
    planet: { colors: ['#7a2c18', '#d9653b', '#f7b083'], bands: 5, seed: 1.3 },
  },
  {
    id: 'myworship',
    name: 'MyWorship',
    tagline: 'Letras en pantalla, sin sobresaltos',
    problem: 'En una iglesia, quien proyecta necesita preparar lo que sigue sin que el público lo vea.',
    work: 'Programa de escritorio con previa y salida en vivo, Biblia, videos, monitor de escenario y control desde el celular.',
    stack: ['Rust', 'React', 'Go', 'SQLite', 'Android'],
    status: 'Para Windows',
    planet: { colors: ['#6e5733', '#cdb27c', '#f4e6c3'], bands: 14, seed: 4.1, ring: true },
  },
  {
    id: 'devotion',
    name: 'Devotion',
    tagline: 'Un cuaderno para estudiar la Biblia',
    problem: 'Los apuntes de prédicas y lecturas se pierden entre cuadernos y notas sueltas.',
    work: 'Lector con subrayados y notas por versículo, devocionales, oraciones y la Biblia completa sin conexión.',
    stack: ['React', 'NestJS', 'PostgreSQL', 'Android'],
    url: 'https://devotion.pulsso.online',
    status: 'En línea',
    planet: { colors: ['#17333f', '#4f8296', '#d5e8ea'], bands: 3, seed: 7.7 },
  },
  {
    id: 'orchestrator',
    name: 'Orchestrator',
    tagline: 'Bots que trabajan mientras duermes',
    problem: 'Seguir precios y datos de muchas páginas a mano toma horas y se olvida.',
    work: 'Cada bot se agrega como una pieza independiente, con su cola, sus reintentos y su propio navegador.',
    stack: ['Node.js', 'Redis', 'Puppeteer'],
    status: 'En construcción',
    planet: { colors: ['#3b3745', '#8d8799', '#dcd8e3'], bands: 1, seed: 11.2 },
  },
]

/** Fechas del primer commit de cada repositorio */
export const log = [
  { date: '2026-09-26', label: '26 sep 2026', text: 'Empieza Pulsso, con el calendario semanal.' },
  { date: '2026-09-28', label: '28 sep 2026', text: 'Empieza Devotion.' },
  { date: '2026-11-07', label: '7 nov 2026', text: 'Empieza MyWorship, con su servidor en la nube.' },
  { date: '2026-12-15', label: '15 dic 2026', text: 'MyWorship pasa de Electron a Tauri y Rust.' },
]

/** Constelación: posición de cada estrella en un lienzo de 1000 × 480 */
export const sky = {
  projects: { orchestrator: [130, 240], pulsso: [385, 215], devotion: [630, 255], myworship: [815, 225] } as Record<
    string,
    [number, number]
  >,
  stack: {
    'Node.js': [60, 90],
    Redis: [230, 70],
    Puppeteer: [110, 410],
    MongoDB: [300, 410],
    NestJS: [465, 60],
    React: [690, 75],
    PostgreSQL: [500, 430],
    Android: [705, 420],
    Rust: [935, 65],
    SQLite: [850, 400],
    Go: [950, 350],
  } as Record<string, [number, number]>,
}
