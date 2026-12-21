import { readFileSync } from 'node:fs';
const files = ['src/tokens.css', 'src/styles.css'];
let errors = [];
for (const file of files) {
  const source = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, ' '));
  source.split('\n').forEach((line, index) => {
    for (const match of line.matchAll(/(-?\d+(?:\.\d+)?)px\b/g)) {
      const value = Math.abs(Number(match[1]));
      const border = /(?:border|outline|--stroke)/.test(line) && (value === 1 || value === 2);
      const optical = value === 4 && /(?:outline-offset|text-underline-offset)/.test(line);
      if (value % 8 !== 0 && !border && !optical) errors.push(file + ':' + (index + 1) + ' ' + match[0]);
    }
  });
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('8px CSS grid check passed.');
