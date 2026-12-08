// The cyber crew's in-between frames («Cuadrilla fluida», D21): the frame drawn between two approved
// key frames, so a scene plays 24 frames in its 3 s. The key frames stay as approved
// (escenas-cyber.ts); here only what lies between them. How an in-between is drawn: what travels
// 2 pixels or more stops halfway; what appears or dissolves by parts goes halfway; a walk puts both
// legs down. Anything else repeats the key frame (null).
import { base, cuadro, encima, filtrar, mover, poner, vacio } from './escenas'
import type { Intermedios, Px, Rejilla, Traje } from './escenas'
import { ENTRADAS_CYBER, TRABAJO_CYBER } from './escenas-cyber'

// The rain halfway between frame i and the next: each drop a pixel lower than at frame i.
export const lluviaMedia = (i: number): Px[] =>
  ([[1, (i * 2 + 1) % 8], [4, (i * 2 + 4) % 8], [7, (i * 2 + 7) % 8]] as [number, number][]).map(([x, y]) => [x, y, 'N'])

// A frame without its rain: the blade runner's costume has no `N` of its own.
const sinLluvia = (g: Rejilla): Rejilla => filtrar(g, (_x, _y, ch) => ch !== 'N')

export const INTERMEDIOS_CYBER: Record<string, Intermedios> = {
  // Motorcyclist: the skid in shorter steps (2 and then 1 pixel), the smoke settling by halves, the glint
  // crossing the goggles.
  'cyber-motorista': {
    entrada: (s, i) => {
      if (i === 0) return mover(base(s), -8, 0)
      if (i === 1) return mover(base(s), -5, 0)
      if (i === 2) return mover(base(s), -2, 0)
      if (i === 3) return poner(base(s), [[0, 7, 'W'], [1, 7, 'W'], [3, 7, 'n']])
      if (i === 4) return poner(base(s), [[0, 6, 'W'], [0, 7, 'W'], [1, 7, 'W'], [1, 6, 'S'], [2, 7, 'S'], [4, 7, 'y'], [6, 7, 'n']])
      if (i === 5) return poner(base(s), [[0, 6, 'S'], [0, 7, 'S']])
      if (i === 8) return poner(base(s), [[4, 2, 'w']])
      return null
    },
    trabajo: (s, i) => (i < 4 ? poner(cuadro(s, 0), [[0, 6 + (i % 2), 'S']]) : null),
  },
  // Blade runner: walks in a pixel a step, legs down between steps, and the rain falls a pixel a frame.
  'cyber-blade-runner': {
    entrada: (s, i) => {
      const cuerpo = i < 4 ? mover(cuadro(s, 0), [-7, -5, -3, -1][i] ?? 0, 0) : sinLluvia(entradas(s)[i] ?? vacio())
      return encima(poner(vacio(), lluviaMedia(i)), cuerpo)
    },
    trabajo: (s, i) => encima(poner(vacio(), lluviaMedia(i)), sinLluvia(trabajos(s)[i] ?? vacio())),
  },
}

// The blade runner's key frames, built once per costume.
const claves = new Map<Traje, { entrada: Rejilla[]; trabajo: Rejilla[] }>()
const clavesDe = (s: Traje) => {
  let c = claves.get(s)
  if (!c) {
    c = { entrada: ENTRADAS_CYBER['cyber-blade-runner']?.(s) ?? [], trabajo: TRABAJO_CYBER['cyber-blade-runner']?.(s) ?? [] }
    claves.set(s, c)
  }
  return c
}
const entradas = (s: Traje): Rejilla[] => clavesDe(s).entrada
const trabajos = (s: Traje): Rejilla[] => clavesDe(s).trabajo
