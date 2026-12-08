// Writes the in-between frames of the mod («Cuadrilla fluida») into the mock-up, between its two marks,
// so the mock-up's vs plays the same frames as the terminal. From the repo root:
//   bun docs/diseno/exportar-escenas.ts
// The key frames stay the mock-up's own (v4); only the block between the marks is rewritten.
import { readFileSync, writeFileSync } from 'fs'
import { resolve } from 'path'
const repo = resolve(import.meta.dir, '../..').split(String.fromCharCode(92)).join('/')
const ruta = `${repo}/docs/diseno/cuadrilla-en-escena.html`
const crudo = readFileSync(ruta, 'utf8')
const html = crudo.split(String.fromCharCode(13)).join('')
const ini = html.indexOf('<script>\n{') + '<script>\n{'.length
const m = new Function(html.slice(ini, html.indexOf('const ESCENA = {')) + '\nreturn { ENTRADAS, TRABAJO, SAM, CAZ, CYBER, CLASICO };')()
const { armarEscenas } = await import(`${repo}/plugins/savvy-progress/hooks/escenas.ts`)
const cy = await import(`${repo}/plugins/savvy-progress/hooks/escenas-cyber.ts`)
const cl = await import(`${repo}/plugins/savvy-progress/hooks/escenas-clasico.ts`)
const icy = await import(`${repo}/plugins/savvy-progress/hooks/intermedios-cyber.ts`)
const icl = await import(`${repo}/plugins/savvy-progress/hooks/intermedios-clasico.ts`)
const entradas = { ...cy.ENTRADAS_CYBER, ...cl.ENTRADAS_CLASICO }
const trabajo = { ...cy.TRABAJO_CYBER, ...cl.TRABAJO_CLASICO }
const intermedios = { ...icy.INTERMEDIOS_CYBER, ...icl.INTERMEDIOS_CLASICO }
const todos = [...m.SAM, ...m.CAZ, ...m.CYBER, ...m.CLASICO]

export const INICIO = '/* intermedios · los escribe docs/diseno/exportar-escenas.ts desde el mod: no se editan a mano */'
export const FIN = '/* fin de los intermedios */'

const lineas: string[] = []
for (const id of Object.keys(intermedios)) {
  const s = todos.find((x: any) => x.id === id)
  if (!s) throw new Error(`${id} no está en la maqueta`)
  const e = armarEscenas({ [id]: s }, entradas, trabajo, intermedios)[id]
  const impares = (f: string[][]) => f.filter((_, n) => n % 2).map(g => JSON.stringify(g)).join(',\n      ')
  lineas.push(`  '${id}': {\n    entrada: [\n      ${impares(e.entrada)}],\n    trabajo: [\n      ${impares(e.trabajo)}],\n  },`)
}
const bloque = `${INICIO}\nconst INTERMEDIOS = {\n${lineas.join('\n')}\n};\n${FIN}`
const a = html.indexOf(INICIO)
const b = html.indexOf(FIN)
if (a < 0 || b < a) throw new Error('la maqueta no tiene las marcas de los intermedios')
const nuevo = html.slice(0, a) + bloque + html.slice(b + FIN.length)
writeFileSync(ruta, crudo.includes('\r\n') ? nuevo.split('\n').join('\r\n') : nuevo)
console.log(`intermedios escritos: ${Object.keys(intermedios).join(', ')}`)
