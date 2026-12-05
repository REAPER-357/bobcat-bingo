import { readFileSync, readdirSync } from 'node:fs';
const bad = [];
for (const f of readdirSync('www').filter(f => /\.(html|js|css)$/.test(f))) {
  const s = readFileSync('www/' + f, 'utf8');
  const m = s.match(/(<script[^>]+src=|<link[^>]+href=|@import\s+url\(|fetch\()\s*["']?https?:\/\/[^"')\s>]+/g);
  if (m) bad.push(f + ': ' + m.join(', '));
}
if (bad.length) { console.error('Online loads found:\n' + bad.join('\n')); process.exit(1); }
console.log('Offline check passed.');
