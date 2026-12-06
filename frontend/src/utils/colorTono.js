// Asigna un color cosmético aproximado al nombre de un tono para mostrar un swatch visual
const MAPA_TONOS = [
  { palabras: ['rojo', 'red', 'ruby', 'carmesí', 'cereza', 'cherry', 'velvet'], color: '#C0394B' },
  { palabras: ['vino', 'wine', 'borgoña', 'burgundy', 'berry', 'ciruela', 'plum'], color: '#7A233A' },
  { palabras: ['fucsia', 'magenta', 'hot pink'], color: '#D63E82' },
  { palabras: ['rosa', 'pink', 'rose', 'petal', 'blush', 'malva', 'mauve'], color: '#D98A9C' },
  { palabras: ['coral', 'durazno', 'peach', 'melocotón', 'salmón', 'salmon'], color: '#E38A74' },
  { palabras: ['naranja', 'orange', 'terracota', 'cobre', 'copper'], color: '#C96A4B' },
  { palabras: ['nude', 'natural', 'porcelana', 'ivory', 'marfil', 'claro', 'light'], color: '#E7C8B3' },
  { palabras: ['beige', 'arena', 'sand', 'miel', 'honey', 'warm', 'medio'], color: '#D4A986' },
  { palabras: ['bronce', 'bronze', 'caramelo', 'canela', 'toffee', 'tan', 'oscuro'], color: '#A56E4B' },
  { palabras: ['café', 'cafe', 'brown', 'chocolate', 'espresso', 'moka', 'mocha'], color: '#634133' },
  { palabras: ['dorado', 'gold', 'champagne', 'champaña', 'shimmer', 'glow'], color: '#D9B464' },
  { palabras: ['plata', 'silver', 'perla', 'pearl', 'blanco', 'white', 'translúcido'], color: '#E5E0DC' },
  { palabras: ['negro', 'black', 'carbon', 'carbón', 'onyx'], color: '#2B2422' },
  { palabras: ['morado', 'lila', 'lilac', 'violeta', 'purple', 'lavanda'], color: '#9B72AA' },
  { palabras: ['azul', 'blue', 'marino'], color: '#5A7DA8' },
  { palabras: ['verde', 'green', 'oliva', 'esmeralda'], color: '#638C6D' },
];

export function obtenerColorTono(tono) {
  if (!tono) return null;
  const texto = tono.toLowerCase();
  for (const entrada of MAPA_TONOS) {
    if (entrada.palabras.some((p) => texto.includes(p))) {
      return entrada.color;
    }
  }
  return '#C99B8E';
}
