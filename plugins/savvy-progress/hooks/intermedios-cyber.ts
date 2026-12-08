// The cyber crew's in-between frames («Cuadrilla fluida», D21): the frame drawn between two approved
// key frames, so a scene plays 24 frames in its 3 s. The key frames stay as approved
// (escenas-cyber.ts); here only what lies between them. How an in-between is drawn: what travels
// 2 pixels or more stops halfway; what appears or dissolves by parts goes halfway; a walk puts both
// legs down. Anything else repeats the key frame (null).
import { base, contorno, cuadro, disolver, encima, filtrar, k, mover, poner, teñir, vacio } from './escenas'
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
  // Netrunner: the code rain falls a pixel a frame and the hood is drawn a row at a time.
  'cyber-netrunner': {
    entrada: (s, i) => {
      if (i > 6) return null
      const fila = Math.max(0, (i - 2) * 2 + 1)
      const datos: Px[] = [0, 2, 3, 5, 7, 8].map((x, j): Px => [x, (i * 2 + 1 + j * 3) % 8, j % 2 ? 'g' : 'n'])
      return poner(filtrar(base(s), (_x, y) => y < fila), datos.filter(([, y]) => y >= fila))
    },
    trabajo: () => null,
  },
  // Cyborg arm: the drop in steps of 1 and 2 pixels; the shake passes through the middle.
  'cyber-brazo': {
    entrada: (s, i) => {
      const dy = [-7, -4, 0][i]
      if (dy !== undefined) return mover(base(s), 0, dy)
      if (i === 4) return base(s)
      return null
    },
    trabajo: () => null,
  },
  // Chrome crab: the shine sweeps on the diagonal, its lower half a column ahead.
  'cyber-cromo': {
    entrada: (s, i) => {
      if (i > 7) return null
      const borde = i + 1
      const g = filtrar(base(s), (x, y) => x < borde || (x === borde && y >= 4))
      return poner(g, Array.from({ length: 8 }, (_, y): Px => [y < 4 ? borde : borde + 1, y, 'w']))
    },
    trabajo: () => null,
  },
  // Fixer: slides in walking, both legs down between steps.
  'cyber-fixer': {
    entrada: (s, i) => {
      const dx = { 0: 7, 2: 4 }[i as 0 | 2]
      return dx === undefined ? null : mover(cuadro(s, 0), dx, 0)
    },
    trabajo: () => null,
  },
  // Optical camouflage: the outline and the body come and go by halves; the eyes pass through the middle.
  // While invisible (work frames 8 to 15) only the eyes show, in-betweens too (D18).
  'cyber-camuflaje': {
    entrada: (s, i) => {
      const ojos: Px[] = [[2, 3, 'n'], [6, 3, 'n']]
      const linea = contorno(base(s), 'N')
      if (i === 2) return poner(disolver(linea, 0.5, 5), ojos)
      const p = { 5: 0.2, 6: 0.575, 7: 0.9 }[i as 5 | 6 | 7]
      return p === undefined ? null : encima(disolver(base(s), p, 4), poner(linea, ojos))
    },
    trabajo: (s, i) => {
      const linea = contorno(base(s), 'N')
      if (i === 1) return encima(linea, disolver(base(s), 0.5, 4))
      if (i === 3) return poner(disolver(linea, 0.5, 5), [[2, 3, 'n'], [6, 3, 'n']])
      if (i === 6) return poner(vacio(), [[2, 3, 'n'], [6, 3, 'n']])
      if (i === 8) return encima(linea, filtrar(base(s), x => x >= 4))
      if (i === 9) return encima(linea, filtrar(base(s), x => x >= 1))
      return null
    },
  },
  // Neon guide: the body dissolves in around the sign in twice the steps; the spark falls through the middle.
  'cyber-guia': {
    entrada: (s, i) => {
      const letrero = filtrar(base(s), (x, y) => (y === 0 && x >= 6) || (x === 8 && y <= 4))
      if (i === 6) return encima(disolver(base(s), 0.95, 2), letrero)
      const p = { 3: 0.175, 4: 0.5, 5: 0.775 }[i as 3 | 4 | 5]
      return p === undefined ? null : encima(teñir(disolver(base(s), p, 2), 'n'), letrero)
    },
    trabajo: (s, i) => (i === 8 ? poner(k(s, 0), [[8, 3, 'y']]) : null),
  },
  // AI oracle: the sparks come before the hood, the hood forms in twice the steps; at work the spark
  // circles in single steps and passes behind the head.
  'cyber-oraculo': {
    entrada: (s, i) => {
      if (i === 2) return poner(vacio(), [[4, 1, 'n'], [2, 3, 'n'], [6, 3, 'n'], [4, 5, 'n'], [4, 3, 'w']])
      const p = { 3: 0.225, 4: 0.6, 5: 0.875 }[i as 3 | 4 | 5]
      return p === undefined ? null : poner(teñir(disolver(base(s), p, 6), 'p'), i === 3 ? [[4, 3, 'w']] : [])
    },
    trabajo: (s, i) => {
      if (i < 4 || i > 8) return null
      const pos = [[7, 0], [8, 2], null, [0, 2], [1, 0]][i - 4]
      return poner(k(s, 0), [[4, 0, '.'], ...(pos ? [[pos[0] ?? 0, pos[1] ?? 0, 'n'] as Px] : [])])
    },
  },
  // Judge: the robe and wig dissolve in around the red eye in twice the steps.
  'cyber-juez': {
    entrada: (s, i) => {
      const p = { 2: 0.15, 3: 0.45, 4: 0.75, 5: 0.95 }[i as 2 | 3 | 4 | 5]
      if (p === undefined) return null
      const ojo: Px[] = i === 2 ? [[6, 3, 'w'], [7, 3, 'S']] : [[6, 3, i % 2 ? 'r' : 'R'], [7, 3, 'S']]
      return poner(disolver(base(s), p, 8), ojo)
    },
    trabajo: () => null,
  },
  // Maelstrom eye: the burst opens by halves and the chrome block dissolves in, in twice the steps.
  'cyber-maelstrom-ojo': {
    entrada: (s, i) => {
      if (i === 1) return poner(vacio(), [[4, 3, 'w'], [3, 3, 'R'], [5, 3, 'R']])
      const p = { 2: 0.175, 3: 0.5, 4: 0.775, 5: 0.95 }[i as 2 | 3 | 4 | 5]
      return p === undefined ? null : encima(disolver(base(s), p, 11), poner(vacio(), [[4, 3, 'w'], [3, 3, 'r'], [5, 3, 'r']]))
    },
    trabajo: () => null,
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
