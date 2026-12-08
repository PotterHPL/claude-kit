// Compares the ported scenes (plugins/savvy-progress/hooks/escenas-*.ts) with the approved mock-up's
// (docs/diseno/cuadrilla-en-escena.html), frame by frame. From the repo root:
//   bun docs/diseno/comparar-escenas.ts <id,id,...>
// Prints each costume's result and "fallos: 0" when all match. With no ids it checks every scene in the port.
import { readFileSync } from 'fs'
import { resolve } from 'path'
const repo = resolve(import.meta.dir, '../..').split(String.fromCharCode(92)).join('/')
const leer = (p: string) => readFileSync(p, 'utf8').split(String.fromCharCode(13)).join('')
const html = leer(`${repo}/docs/diseno/cuadrilla-en-escena.html`)
const ini = html.indexOf('<script>\n{') + '<script>\n{'.length
const m = new Function(html.slice(ini, html.indexOf('const ESCENA = {')) + '\nreturn { ENTRADAS, TRABAJO, SAM, CAZ, CYBER, CLASICO };')()
const { armarEscenas } = await import(`${repo}/plugins/savvy-progress/hooks/escenas.ts`)
const cy = await import(`${repo}/plugins/savvy-progress/hooks/escenas-cyber.ts`)
const cl = await import(`${repo}/plugins/savvy-progress/hooks/escenas-clasico.ts`)
const entradas = { ...cy.ENTRADAS_CYBER, ...cl.ENTRADAS_CLASICO }
const trabajo = { ...cy.TRABAJO_CYBER, ...cl.TRABAJO_CLASICO }
const todos = [...m.SAM, ...m.CAZ, ...m.CYBER, ...m.CLASICO]
let fallos = 0
const pedidos = (process.argv[2] ?? '').split(',').filter(Boolean)
for (const id of pedidos.length ? pedidos : Object.keys(entradas)) {
  const s = todos.find((x: any) => x.id === id)
  if (!s) { console.log(id, 'no está en la maqueta'); fallos++; continue }
  const port = armarEscenas({ [id]: s }, entradas, trabajo)[id]
  if (!port) { console.log(id, 'sin port (falta entrada o trabajo)'); fallos++; continue }
  const ref = { entrada: m.ENTRADAS[id](s), trabajo: m.TRABAJO[id](s) }
  let mal = 0
  for (const fase of ['entrada', 'trabajo'] as const)
    ref[fase].forEach((g: string[][], n: number) => {
      if (JSON.stringify(g.map(f => f.join(''))) !== JSON.stringify(port[fase][n])) { console.log(id, fase, n, 'distinto'); mal++ }
    })
  fallos += mal
  console.log(id.padEnd(22), mal ? `${mal} cuadros distintos` : '24 cuadros idénticos')
}
console.log('fallos:', fallos)
