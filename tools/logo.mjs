// Draws the chrome GRIDWALKERS wordmark: `node tools/logo.mjs` writes app/art/logo.svg.
import { writeFileSync } from 'node:fs';
const BIG = 22, SMALL = 14;
// centre lines of each letter in a box 100 high; big letters fill it, small ones sit between the bars
const L = {
  G: [84, 'M80 11H26L11 26V74L26 89H69V55H42'], S: [80, 'M80 11H24L11 23V39L22 50H56L69 61V77L56 89H0'],
  r: [45, 'M7 83V24H30L37 31V43L30 50H7M20 50L36.5 79.5'], i: [14, 'M7 17V83'], d: [44, 'M7 24H27L37 34V66L27 76H7Z'],
  a: [50, 'M7 83L21 24H43V83M13 60H43'], l: [40, 'M7 17V76H40'], k: [46, 'M7 17V83M39.5 20.5L15 50L40 79.5'], e: [40, 'M40 24H7V76H40M7 50H36']
};
let x = 0; const big = [], small = [], solid = [];
const put = (list, k, gap = 8) => { list.push(`<path transform="translate(${x} 0)" d="${L[k][1]}"/>`); x += L[k][0] + gap; };
const bar = (a, b, y, cut = 0) => solid.push(`<path d="M${a} ${y}H${b + cut}L${b} ${y + 11}H${a}Z"/>`);
put(big, 'G', 9); const s1 = x; for (const k of 'rid') put(small, k); const e1 = x - 8;
bar(s1 - 1, e1, 0); bar(s1 - 9, e1, 89); x += 3;
const w = x; solid.push(`<path transform="translate(${x} 0)" d="M0 0H23L27 60L42 33H56L58 60L84 0H112L66 100H43L40 72L26 100H6Z"/>`);
x += 92; const s2 = x; for (const k of 'alker') put(small, k); const e2 = x - 8;
bar(w + 84, e2 + 2, 0, 4); bar(s2 - 8, e2, 89); x += 4; put(big, 'S', 0);
const W = x, set = extra => `<g fill="none" stroke-miterlimit="6"><g stroke-width="${BIG + extra}">${big.join('')}</g><g stroke-width="${SMALL + extra}">${small.join('')}</g></g><g stroke-width="${extra}">${solid.join('')}</g>`;
const wave = 'M-40 53' + Array.from({ length: Math.ceil((W + 80) / 22) }, (_, i) => `q11 ${i % 3 ? 7 : -4} 22 0`).join('') + 'V130H-40Z';
const depth = Array.from({ length: 9 }, (_, i) => `<use href="#t" x="${(9 - i) * .9}" y="${(9 - i) * 1.1}" color="${i > 6 ? '#3d5f8c' : i ? '#1c3152' : '#0a1526'}"/>`).join('');
const glint = (gx, gy, r) => `<g transform="translate(${gx} ${gy})"><circle r="${r}" fill="url(#g)"/><path d="M${-r * 2.4} 0L0 -1.2L${r * 2.4} 0L0 1.2ZM0 ${-r}L1 0L0 ${r}L-1 0Z" fill="#fff"/></g>`;
writeFileSync(new URL('../app/art/logo.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -12 ${Math.ceil(W + 52)} 128" role="img" aria-label="Gridwalkers">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#5d8db5"/><stop offset=".45" stop-color="#a9cde6"/><stop offset="1" stop-color="#fbfeff"/></linearGradient>
<linearGradient id="land" x2="0" y2="1"><stop stop-color="#39404d"/><stop offset=".45" stop-color="#7d8698"/><stop offset="1" stop-color="#e6edf6"/></linearGradient>
<radialGradient id="g"><stop stop-color="#e8f8ff"/><stop offset=".3" stop-color="#6fc4ff" stop-opacity=".6"/><stop offset="1" stop-color="#3f8fff" stop-opacity="0"/></radialGradient>
<g id="t" stroke="currentColor" fill="currentColor">${set(2.4)}</g>
<mask id="m" maskUnits="userSpaceOnUse" x="-40" y="-20" width="${Math.ceil(W + 80)}" height="150"><g stroke="#fff" fill="#fff">${set(0)}</g></mask>
</defs>
<g transform="translate(9 0) skewX(-9)">
${depth}
<use href="#t" color="#eef8ff"/>
<g mask="url(#m)"><rect x="-40" y="-1" width="${Math.ceil(W + 80)}" height="60" fill="url(#sky)"/><path d="${wave}" fill="url(#land)"/></g>
</g>
${glint(e1 - 30, 0, 11)}${glint(W - 22, 1, 9)}
</svg>
`);
