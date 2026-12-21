const named: Record<string, string> = {
  black: '#000000', white: '#ffffff', grey: '#808080', gray: '#808080',
  red: '#ff0000', blue: '#0000ff', green: '#008000', yellow: '#ffff00',
  orange: '#ffa500', purple: '#800080', pink: '#ffc0cb', brown: '#a52a2a',
  lavender: '#e6e6fa', lilac: '#c8a2c8', cream: '#fffdd0', ivory: '#fffff0',
  beige: '#f5f5dc', plum: '#dda0dd', navy: '#000080', teal: '#008080',
  turquoise: '#40e0d0', coral: '#ff7f50', burgundy: '#800020',
  maroon: '#800000', olive: '#808000', gold: '#ffd700', silver: '#c0c0c0',
  mint: '#98ff98', peach: '#ffdab9', rose: '#ff007f',
  'light blue': '#add8e6', 'dark blue': '#00008b', 'light purple': '#c8a2c8',
  'dark purple': '#7022a0', 'light pink': '#ffb6c1', 'dark green': '#006400',
  'sky blue': '#87ceeb', 'baby pink': '#f4c2c2', 'royal blue': '#4169e1',
};
const names = Object.keys(named).sort((a, b) => b.length - a.length).join('|');
const matches = new RegExp('#[\\da-f]{6}\\b|#[\\da-f]{3}\\b|\\b(?:' + names + ')\\b', 'gi');

export function findColours(text: string) {
  const seen = new Set<string>();
  const colours: { label: string; hex: string }[] = [];
  for (const match of text.matchAll(matches)) {
    const label = match[0];
    const hex = label.startsWith('#') ? label.toLowerCase() : named[label.toLowerCase()];
    if (hex && !seen.has(hex)) {
      seen.add(hex);
      colours.push({ label, hex });
      if (colours.length === 8) break;
    }
  }
  return colours;
}
