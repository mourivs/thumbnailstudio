export const fontCatalog = [
  {
    "name": "Anton",
    "id": "anton",
    "weight": 400,
    "category": "Impacto",
    "hint": "Títulos curtos e contornos",
    "pair": "Space Grotesk"
  },
  {
    "name": "Bebas Neue",
    "id": "bebas-neue",
    "weight": 400,
    "category": "Impacto",
    "hint": "Manchetes altas e compactas",
    "pair": "Montserrat"
  },
  {
    "name": "Oswald",
    "id": "oswald",
    "weight": 700,
    "category": "Impacto",
    "hint": "Frases médias e contraste",
    "pair": "Sora"
  },
  {
    "name": "Barlow Condensed",
    "id": "barlow-condensed",
    "weight": 700,
    "category": "Impacto",
    "hint": "Manchetes e papel recortado",
    "pair": "Space Grotesk"
  },
  {
    "name": "Permanent Marker",
    "id": "permanent-marker",
    "weight": 400,
    "category": "Expressivas",
    "hint": "Anotações e vlog espontâneo",
    "pair": "Montserrat"
  },
  {
    "name": "Silkscreen",
    "id": "silkscreen",
    "weight": 700,
    "category": "Gaming",
    "hint": "Pixel e nostalgia",
    "pair": "Sora"
  },
  {
    "name": "Space Grotesk",
    "id": "space-grotesk",
    "weight": 600,
    "category": "Elegantes",
    "hint": "Apoio limpo e moderno",
    "pair": "Anton"
  },
  {
    "name": "Cormorant Garamond",
    "id": "cormorant-garamond",
    "weight": 700,
    "category": "Elegantes",
    "hint": "Viagem e narrativa editorial",
    "pair": "Montserrat"
  },
  {
    "name": "Bangers",
    "id": "bangers",
    "weight": 400,
    "category": "Expressivas",
    "hint": "Quadrinhos e reação",
    "pair": "Sora"
  },
  {
    "name": "Luckiest Guy",
    "id": "luckiest-guy",
    "weight": 400,
    "category": "Expressivas",
    "hint": "Humor e letras volumosas",
    "pair": "Montserrat"
  },
  {
    "name": "Black Ops One",
    "id": "black-ops-one",
    "weight": 400,
    "category": "Gaming",
    "hint": "Ação e estética tática",
    "pair": "Barlow Condensed"
  },
  {
    "name": "Russo One",
    "id": "russo-one",
    "weight": 400,
    "category": "Gaming",
    "hint": "Tecnologia e títulos sólidos",
    "pair": "Space Grotesk"
  },
  {
    "name": "Archivo Black",
    "id": "archivo-black",
    "weight": 400,
    "category": "Impacto",
    "hint": "Peso forte e leitura direta",
    "pair": "Sora"
  },
  {
    "name": "Titan One",
    "id": "titan-one",
    "weight": 400,
    "category": "Expressivas",
    "hint": "Letras arredondadas para 3D",
    "pair": "Montserrat"
  },
  {
    "name": "Lilita One",
    "id": "lilita-one",
    "weight": 400,
    "category": "Expressivas",
    "hint": "Adesivos e desafios",
    "pair": "Space Grotesk"
  },
  {
    "name": "Righteous",
    "id": "righteous",
    "weight": 400,
    "category": "Gaming",
    "hint": "Retro e formas geométricas",
    "pair": "Sora"
  },
  {
    "name": "Teko",
    "id": "teko",
    "weight": 700,
    "category": "Impacto",
    "hint": "Títulos estreitos e esportes",
    "pair": "Montserrat"
  },
  {
    "name": "Fredoka",
    "id": "fredoka",
    "weight": 700,
    "category": "Expressivas",
    "hint": "Vlog leve e divertido",
    "pair": "Space Grotesk"
  },
  {
    "name": "Montserrat",
    "id": "montserrat",
    "weight": 800,
    "category": "Elegantes",
    "hint": "Versátil para títulos e apoio",
    "pair": "Bebas Neue"
  },
  {
    "name": "Playfair Display",
    "id": "playfair-display",
    "weight": 700,
    "category": "Elegantes",
    "hint": "Viagem e gastronomia",
    "pair": "Sora"
  },
  {
    "name": "Sora",
    "id": "sora",
    "weight": 700,
    "category": "Elegantes",
    "hint": "Tecnologia com leitura limpa",
    "pair": "Archivo Black"
  },
  {
    "name": "Passion One",
    "id": "passion-one",
    "weight": 700,
    "category": "Impacto",
    "hint": "Palavras grandes e fortes",
    "pair": "Montserrat"
  },
  {
    "name": "Fugaz One",
    "id": "fugaz-one",
    "weight": 400,
    "category": "Expressivas",
    "hint": "Movimento e aventura",
    "pair": "Sora"
  },
  {
    "name": "Rubik Mono One",
    "id": "rubik-mono-one",
    "weight": 400,
    "category": "Gaming",
    "hint": "Impacto geométrico em poucas palavras",
    "pair": "Space Grotesk"
  }
] as const;
export const fonts = fontCatalog.map(f=>f.name);
export function fontWeight(name:string){return fontCatalog.find(f=>f.name===name)?.weight??700}
