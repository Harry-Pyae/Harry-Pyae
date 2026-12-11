// Draws assets/divider.svg: a strand of light lying across the page, its fibres twisting about each
// other with sparks running along them, like the trunk on my portfolio. Run: node scripts/divider.mjs
import { writeFileSync, mkdirSync } from 'node:fs'

const W = 1200
const H = 30
const WAVE = 160 // one twist, in px; the fibres slide one twist along and loop
const fibre = (phase, amp) => {
  let d = ''
  for (let x = -WAVE; x <= W + WAVE; x += 8) d += `${d ? 'L' : 'M'}${x} ${(H / 2 + Math.sin((x / WAVE) * Math.PI * 2 + phase) * amp).toFixed(1)}`
  return d
}
const strands = [
  [0, 7, '#4fb3c4', 1.4, 0.8],
  [Math.PI, 7, '#5fae9c', 1.2, 0.7],
  [Math.PI / 2, 4, '#4fb3c4', 0.9, 0.45],
]
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="">
<style>
.twist{animation:twist 6s linear infinite}
@keyframes twist{to{transform:translateX(-${WAVE}px)}}
.spark{fill:none;stroke:#f5c451;stroke-width:2;stroke-linecap:round;stroke-dasharray:2 58;animation:flow 4s linear infinite}
@keyframes flow{to{stroke-dashoffset:-60}}
@media (prefers-reduced-motion:reduce){.twist,.spark{animation:none}}
</style>
<defs>
<linearGradient id="fade"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".2" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="ends"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
</defs>
<g mask="url(#ends)"><g class="twist">
${strands.map(([ph, a, c, w, o], i) => `<path d="${fibre(ph, a)}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>${i < 2 ? `<path d="${fibre(ph, a)}" class="spark" style="animation-delay:-${i * 2}s"/>` : ''}`).join('\n')}
</g></g>
</svg>
`
mkdirSync('assets', { recursive: true })
writeFileSync('assets/divider.svg', svg)
console.log(`assets/divider.svg: ${(svg.length / 1024).toFixed(1)} KB`)
