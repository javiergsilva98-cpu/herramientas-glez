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
  {
    slug: "imperio-de-barrio",
    name: "Imperio de barrio",
    description: "De la granja familiar a tu propio imperio de negocios.",
  },
  {
    slug: "mi-corral",
    name: "Mi corral",
    description: "Cuida animales, atiende la tiendita y haz crecer tu granja.",
  },
  {
    slug: "casa-rural",
    name: "Casa rural",
    description: "Arregla una casa heredada y llénala de huéspedes.",
  },
];
