// Says which jumps between two key frames ask for an in-between frame («Cuadrilla fluida»), from the
// approved mock-up (v4). From the repo root:
//   bun docs/diseno/medir-saltos.ts [id,id,...]
// A jump gains when the body travels 2 pixels or more, or when, past the body's own step (a pixel at
// most), 3 pixels or more appear or vanish at once (a dissolve, a puff, the rain, a walk's legs). A
// blink, a colour change or a 1-pixel step does not: it repeats. It is an aid to drawing, not a judge.
import { readFileSync } from 'fs'
import { resolve } from 'path'
const repo = resolve(import.meta.dir, '../..').split(String.fromCharCode(92)).join('/')
const html = readFileSync(`${repo}/docs/diseno/cuadrilla-en-escena.html`, 'utf8').split(String.fromCharCode(13)).join('')
const ini = html.indexOf('<script>\n{') + '<script>\n{'.length
const m = new Function(html.slice(ini, html.indexOf('const ESCENA = {')) + '\nreturn { ENTRADAS, TRABAJO, SAM, CAZ, CYBER, CLASICO };')()
type G = string[][]
const W = 9
const H = 8

// The shift that lays most of a's pixels on b's same letters, and how many it lays.
function viaje(a: G, b: G): { dx: number; dy: number; iguales: number } {
  let mejor = { dx: 0, dy: 0, iguales: -1 }
  for (let dy = -H; dy <= H; dy++)
    for (let dx = -W; dx <= W; dx++) {
      let iguales = 0
      a.forEach((f, y) => f.forEach((ch, x) => { if (ch !== '.' && b[y + dy]?.[x + dx] === ch) iguales++ }))
      const lejos = Math.abs(dx) + Math.abs(dy)
      if (iguales > mejor.iguales || (iguales === mejor.iguales && lejos < Math.abs(mejor.dx) + Math.abs(mejor.dy))) mejor = { dx, dy, iguales }
    }
  return mejor
}
// a moved by (dx, dy); `?` where the cell comes from outside the grid (a body sliding in at the edge).
const mover = (g: G, dx: number, dy: number): G =>
  Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => g[y - dy]?.[x - dx] ?? '?'))
// What lies between a and b, once the body's own step (a pixel at most) is taken out.
export function salto(a: G, b: G): string | null {
  const v = viaje(a, b)
  if (v.iguales >= 4 && Math.max(Math.abs(v.dx), Math.abs(v.dy)) >= 2) return `viaja ${Math.abs(v.dx) + Math.abs(v.dy)} px`
  const c = mover(a, v.dx, v.dy)
  let cambian = 0
  c.forEach((f, y) => f.forEach((ch, x) => { if (ch !== '?' && (ch === '.') !== ((b[y]?.[x] ?? '.') === '.')) cambian++ }))
  if (cambian >= 3) return `aparecen o se van ${cambian} px`
  return null
}

const todos = [...m.SAM, ...m.CAZ, ...m.CYBER, ...m.CLASICO]
const pedidos = (process.argv[2] ?? '').split(',').filter(Boolean)
const ids = pedidos.length ? pedidos : [...m.CYBER, ...m.CLASICO].map((s: any) => s.id).filter((id: string) => m.ENTRADAS[id] && m.TRABAJO[id])
let total = 0
let ganan = 0
for (const id of ids) {
  const s = todos.find((x: any) => x.id === id)
  if (!s) { console.log(id, 'no está en la maqueta'); continue }
  const e: G[] = m.ENTRADAS[id](s)
  const t: G[] = m.TRABAJO[id](s)
  const lista: string[] = []
  e.forEach((g, i) => { const r = salto(g, e[i + 1] ?? t[0] ?? g); if (r) lista.push(`entrada ${i}→${i + 1 < 12 ? i + 1 : 'trabajo 0'}: ${r}`) })
  t.forEach((g, i) => { const r = salto(g, t[(i + 1) % 12] ?? g); if (r) lista.push(`trabajo ${i}→${(i + 1) % 12}: ${r}`) })
  total += 24
  ganan += lista.length
  console.log(`${id.padEnd(22)} ganan ${lista.length} de 24`)
  for (const l of lista) console.log(`  ${l}`)
}
console.log(`total: ${ganan} de ${total} saltos ganan con un cuadro intermedio`)
