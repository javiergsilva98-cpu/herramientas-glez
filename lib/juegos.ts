export type Juego = {
  slug: string;
  name: string;
  description: string;
};

// Los archivos de cada juego están en public/juegos/<slug>/ y sus iconos en
// public/icons/<slug>/. La partida se guarda con /api/juegos/<slug>/partida.
export const juegos: Juego[] = [
  {
    slug: "ultima-trinchera",
    name: "Última trinchera",
    description: "Coloca torretas, corta el paso y aguanta las oleadas.",
  },
];
