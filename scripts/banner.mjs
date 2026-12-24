// Draws assets/banner.svg: the crown of my portfolio's project tree, turning in 3D, as an animated SVG
// that GitHub can show (no scripts: every frame is projected here and played back with SMIL).
// Run: node scripts/banner.mjs
// The branches are grown the same way as on the site: one limb per group of projects, forking into
// boughs and twigs, with leaves at the twig ends and a gold bud per project.
import { writeFileSync, mkdirSync } from 'node:fs'

const W = 1200
const H = 380
const CX = 850 // the trunk's axis
const CY = 236 // where the crown leaves the trunk
const R = 205 // the crown's reach
const TILT = Math.asin(0.42) // seen a little from above, as on the site
const FOCAL = 1100
const FRAMES = 40
const TURN = 44 // seconds for one full turn
const GROUPS = [3, 5, 2, 2] // projects on each branch (Recent, Hackathon, Beyond the web, Earlier work)
const TAU = Math.PI * 2

// ---------- growing the branches (crown units: R = 1) ----------
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const heading = (h, e) => [Math.sin(h) * Math.cos(e), Math.sin(e), Math.cos(h) * Math.cos(e)]
const add = (p, d, s) => [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s]
const bez = ([a, b, c, d], t) => {
  const u = 1 - t
  return [0, 1, 2].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i])
}
const curves = [] // { pts: [4 points], depth, group }
const ends = [] // { p, group }
GROUPS.forEach((count, i) => {
  const rnd = rng(101 + i * 7919)
  const mine = []
  const grow = (p0, h, e, len, depth) => {
    const p3 = add(p0, heading(h, e), len)
    const pts = [p0, add(p0, heading(h, e + 0.45), len * 0.38), add(p3, heading(h + (rnd() - 0.5) * 0.6, e - 0.3), -len * 0.36), p3]
    curves.push({ pts, depth, group: i })
    if (depth === 2) return mine.push(p3)
    const kids = depth === 0 ? 3 : 2 + (rnd() < 0.55 ? 1 : 0)
    const spread = depth === 0 ? 0.95 : 0.8
    for (let c = 0; c < kids; c++) {
      const s = c / (kids - 1) - 0.5
      grow(p3, h + s * spread + (rnd() - 0.5) * 0.2, e * 0.55 + (rnd() - 0.3) * 0.25, len * (0.55 + 0.15 * rnd()), depth + 1)
    }
    if (depth === 0) grow(bez(pts, 0.55), h + (i % 2 ? 0.75 : -0.75), e * 0.7, len * 0.5, 1)
  }
  const a = (i / GROUPS.length) * TAU
  const base = heading(a, 0).map((v) => v * 0.03)
  base[1] = 0.05 - i * 0.025
  grow(base, a, 0.5 + (i % 2) * 0.12, 0.5, 0)
  mine.forEach((p, j) => ends.push({ p, group: i, bud: false, j }))
  for (let j = 0; j < count; j++) ends[ends.length - mine.length + Math.floor(((j + 0.5) * mine.length) / count)].bud = true
})

// ---------- projecting a point at a turn ----------
// crown units -> turned about the trunk -> tilted toward the viewer -> perspective onto the banner
function project([x, y, z], turn, scale = R) {
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  let X = (x * c + z * s) * scale
  const Y0 = y * scale
  const Z0 = (-x * s + z * c) * scale
  const ct = Math.cos(TILT)
  const st = Math.sin(TILT)
  const Y = Y0 * ct - Z0 * st
  const Z = Y0 * st + Z0 * ct
  const k = FOCAL / (FOCAL - Z)
  return { x: CX + X * k, y: CY - Y * k, z: Z }
}
const turns = Array.from({ length: FRAMES + 1 }, (_, f) => 0.42 - (f / FRAMES) * TAU) // the last frame closes the loop
const f1 = (v) => Math.round(v * 10) / 10
const depthAlpha = (z, lo, hi) => Math.max(lo, Math.min(hi, lo + ((z / R + 1) / 2) * (hi - lo))) // nearer is brighter

// a path's d at every frame (same commands each frame, so SMIL interpolates between them)
const pathValues = (sample) => turns.map((t) => sample(t).map((p, i) => `${i ? 'L' : 'M'}${f1(p.x)} ${f1(p.y)}`).join('')).join(';')
const anim = (attr, values) => `<animate attributeName="${attr}" dur="${TURN}s" repeatCount="indefinite" values="${values}"/>`

// ---------- the trunk: five fibres twisting round its axis, turning with the crown ----------
const FIBRES = [[1, 1, 0, 1.6, 0.55], [0.8, -1, 2.1, 1.3, 0.45], [0.6, 1, 4.2, 1.1, 0.4], [0.9, -1, 1, 1, 0.3], [0.4, 1, 3.3, 0.9, 0.3]]
let defs = ''
let trunk = ''
FIBRES.forEach(([rr, dir, ph, w, a], i) => {
  const pts = (turn) => {
    const out = []
    for (let py = -10; py <= H + 10; py += 16) {
      const th = ph + 0.012 * dir * py + turn
      out.push({ x: CX + Math.sin(th) * 22 * rr, y: py })
    }
    return out
  }
  defs += `<path id="f${i}">${anim('d', pathValues(pts))}</path>`
  trunk += `<use href="#f${i}" stroke="#4fb3c4" stroke-width="${w}" opacity="${a}"/>`
  if (i < 3) trunk += `<use href="#f${i}" class="spark trunk-spark" style="animation-delay:-${i * 1.3}s"/>`
})

// ---------- the branches ----------
const DEPTH = [
  { n: 12, w: 3.2, a: [0.35, 0.95], spark: true },
  { n: 9, w: 1.9, a: [0.28, 0.8], spark: true },
  { n: 6, w: 1, a: [0.2, 0.6], spark: false },
]
let branches = ''
curves.forEach((c, i) => {
  const D = DEPTH[c.depth]
  const sample = (turn) => Array.from({ length: D.n }, (_, k) => project(bez(c.pts, k / (D.n - 1)), turn))
  const op = turns.map((t) => depthAlpha(project(bez(c.pts, 0.7), t).z, ...D.a).toFixed(2)).join(';')
  defs += `<path id="b${i}">${anim('d', pathValues(sample))}</path>`
  branches += `<g opacity="${D.a[1]}">${anim('opacity', op)}<use href="#b${i}" stroke="#5fae9c" stroke-width="${D.w}"/>`
  if (D.spark) branches += `<use href="#b${i}" class="spark" style="animation-delay:-${((i * 0.7) % 3.2).toFixed(1)}s"/>`
  branches += '</g>'
})

// ---------- leaves and buds at the twig ends ----------
const r = rng(23)
let leaves = ''
let buds = ''
ends.forEach((e) => {
  for (let k = 0; k < 5; k++) {
    const rad = 0.075 * Math.cbrt(r())
    const d = heading(r() * TAU, Math.asin(r() * 2 - 1))
    const p = [e.p[0] + d[0] * rad, e.p[1] + d[1] * rad * 0.7 + 0.02, e.p[2] + d[2] * rad]
    const ps = turns.map((t) => project(p, t))
    const gold = r() < 0.06
    leaves +=
      `<circle r="${(1 + r() * 1.3).toFixed(1)}" fill="${gold ? '#f5c451' : '#d3e4ec'}" class="tw" style="animation-delay:-${(r() * 4).toFixed(1)}s;animation-duration:${(2.5 + r() * 3).toFixed(1)}s">` +
      anim('cx', ps.map((q) => Math.round(q.x)).join(';')) +
      anim('cy', ps.map((q) => Math.round(q.y)).join(';')) +
      '</circle>'
  }
  if (!e.bud) return
  const ps = turns.map((t) => project([e.p[0], e.p[1] + 0.012, e.p[2]], t))
  buds +=
    `<circle r="4.2" fill="#f5c451" filter="url(#glow)" class="bud">` +
    anim('cx', ps.map((q) => f1(q.x)).join(';')) +
    anim('cy', ps.map((q) => f1(q.y)).join(';')) +
    anim('opacity', ps.map((q) => depthAlpha(q.z, 0.35, 1).toFixed(2)).join(';')) +
    '</circle>'
})

// ---------- stars ----------
const sr = rng(5)
let stars = ''
for (let i = 0; i < 90; i++) {
  const tw = sr() < 0.3
  stars += `<circle cx="${Math.round(sr() * W)}" cy="${Math.round(sr() * H)}" r="${(0.4 + sr() * 0.9).toFixed(1)}" fill="#d3e4ec" opacity="${(0.15 + sr() * 0.45).toFixed(2)}"${tw ? ` class="tw" style="animation-delay:-${(sr() * 5).toFixed(1)}s"` : ''}/>`
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Pyae Sone Htut: a crown of light branches, one per group of projects, turning slowly">
<style>
.spark{fill:none;stroke:#f5c451;stroke-width:2;stroke-linecap:round;stroke-dasharray:2 38;animation:flow 3.2s linear infinite}
.trunk-spark{stroke:#d3e4ec;stroke-width:1.6;animation-direction:reverse}
@keyframes flow{to{stroke-dashoffset:-40}}
.tw{animation:tw 3.5s ease-in-out infinite alternate}
@keyframes tw{from{opacity:.25}to{opacity:1}}
.bud{animation:none}
use{fill:none;stroke-linecap:round;stroke-linejoin:round}
.name{font:700 46px/1 Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;fill:#f1f5f9;letter-spacing:-.02em}
.role{font:500 18px/1 Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;fill:#a6b4c6}
.mono{font:500 13px/1 ui-monospace,'Cascadia Mono','SF Mono',Consolas,monospace;fill:#f5c451;letter-spacing:.08em}
.note{font:500 13px/1 ui-monospace,'Cascadia Mono','SF Mono',Consolas,monospace;fill:#8597ac}
@media (prefers-reduced-motion:reduce){.spark,.tw{animation:none}}
</style>
<defs>
<radialGradient id="sky" cx="72%" cy="58%" r="70%"><stop offset="0" stop-color="#0c1a2b"/><stop offset="1" stop-color="#030712"/></radialGradient>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath>
${defs}
</defs>
<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${stars}
<g filter="url(#glow)">${trunk}${branches}</g>
${leaves}
${buds}
<text x="64" y="132" class="mono">PORTFOLIO · ONE TREE OF PROJECTS</text>
<text x="62" y="192" class="name">Pyae Sone Htut</text>
<text x="64" y="230" class="role">IT student · junior full-stack developer</text>
<text x="64" y="292" class="note">Each branch is a group of projects;</text>
<text x="64" y="314" class="note">each gold bud is one project.</text>
</g>
</svg>
`
mkdirSync('assets', { recursive: true })
writeFileSync('assets/banner.svg', svg)
console.log(`assets/banner.svg: ${(svg.length / 1024).toFixed(0)} KB, ${curves.length} branches, ${ends.length} twig ends`)
