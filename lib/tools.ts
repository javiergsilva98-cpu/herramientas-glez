export type Tool = {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  emoji: string;
  color: string;
  href: string;
  ready: boolean;
  // Solo la ve la familia (tabla "familia", migración 014).
  family: boolean;
};

export const tools: Tool[] = [
  {
    slug: "lista-compra",
    name: "Lista de la compra",
    shortName: "Compra",
    description: "Lista compartida para no olvidar nada en el súper.",
    emoji: "🛒",
    color: "#2f6f3e",
    href: "/lista-compra",
    ready: true,
    family: true,
  },
  {
    slug: "tareas",
    name: "Lista de tareas",
    shortName: "Tareas",
    description: "Pendientes del día a día.",
    emoji: "✅",
    color: "#2563eb",
    href: "/tareas",
    ready: false,
    family: true,
  },
  {
    slug: "maleta",
    name: "Maleta",
    shortName: "Maleta",
    description: "Listas de equipaje para viajes y escapadas.",
    emoji: "🧳",
    color: "#ea580c",
    href: "/maleta",
    ready: false,
    family: true,
  },
  {
    slug: "huerto",
    name: "Tareas del huerto",
    shortName: "Huerto",
    description: "Riego, siembra y cuidados del huerto.",
    emoji: "🌱",
    color: "#15803d",
    href: "/huerto",
    ready: false,
    family: true,
  },
  {
    slug: "gastos",
    name: "Divisor de gastos",
    shortName: "Gastos",
    description: "Reparte gastos compartidos, estilo Settle Up.",
    emoji: "💶",
    color: "#0b8f91",
    href: "/gastos",
    ready: true,
    family: false,
  },
  {
    slug: "garaje",
    name: "Garaje",
    shortName: "Garaje",
    description: "Mantenimiento y documentación de la moto y el coche.",
    emoji: "🔧",
    color: "#f2a93b",
    href: "/garaje",
    ready: true,
    family: true,
  },
  {
    slug: "jara",
    name: "Jara",
    shortName: "Jara",
    description: "Salud y día a día de Jara.",
    emoji: "🐾",
    color: "#a8522b",
    href: "/jara",
    ready: true,
    family: true,
  },
  {
    slug: "juegos",
    name: "Minijuegos",
    shortName: "Juegos",
    description: "Para pasar el rato. Se puede jugar sin cuenta.",
    emoji: "🎮",
    color: "#6d4aa8",
    href: "/juegos",
    ready: true,
    family: false,
  },
];

export function getTool(slug: string): Tool | undefined {
  return tools.find((tool) => tool.slug === slug);
}

// Color de fondo del icono de la home/hub (llave inglesa + destornillador).
export const HOME_COLOR = "#ce4800";
