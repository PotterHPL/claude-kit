// The savvy crew's in-between frames («Cuadrilla fluida», D21), drawn as intermedios-cyber.ts says:
// what travels 2 pixels or more stops halfway; what appears or dissolves by parts goes halfway; a
// colour change passes through a colour of the costume's palette that lies between; a walk puts both
// legs down. Anything else repeats the key frame (null). All eleven of the classic crew.
import { base, cuadro, disolver, encima, hash, k, mover, poner, teñir, vacio } from './escenas'
import type { Intermedios, Px, Rejilla } from './escenas'

// Half the dust of a landing: the bottom row only.
const medioPolvo = (g: Rejilla): Rejilla => poner(g, [[0, 7, 'W'], [8, 7, 'W']])
// The safari's bush, as its entry draws it (escenas-clasico.ts).
const arbusto = (): Rejilla =>
  poner(vacio(), [
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((x): Px => [x, 7, 'G']),
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((x): Px => [x, 6, x % 2 ? 'l' : 'G']),
    ...[1, 2, 3, 4, 5, 6, 7].map((x): Px => [x, 5, x % 3 ? 'l' : 'G']),
    ...[2, 3, 4, 5, 6].map((x): Px => [x, 4, 'l']),
  ])
// The wizard's four entry sparks at frame i, as its entry draws them.
const chispasMago = (i: number): Px[] =>
  [0, 1, 2, 3].map((j): Px => {
    const h = hash(j, i, 7)
    return [h % 9, (h >> 4) % 8, 'ZpwL'[j] ?? 'Z']
  })

export const INTERMEDIOS_CLASICO: Record<string, Intermedios> = {
  // Astronaut: he drops a pixel a frame, already smooth; only the dust comes and goes by halves.
  fable: {
    entrada: (s, i) => {
      if (i === 7) return poner(base(s), [[0, 7, 'W'], [8, 7, 'W']])
      if (i === 9) return poner(base(s), [[0, 7, 'W'], [8, 7, 'W']])
      return null
    },
    trabajo: () => null,
  },
  // Referee: runs in a pixel a step, the card comes up and goes down by halves, yellow turns red through orange.
  'savvy-arbitro': {
    entrada: (s, i) => {
      if (i === 0) return mover(cuadro(s, 0), 7, 0)
      if (i === 2) return mover(cuadro(s, 0), 4, 0)
      if (i === 7) return poner(cuadro(s, 0), [[8, 3, 'y']])
      if (i === 9) return poner(cuadro(s, 1), [[8, 3, 'o'], [8, 2, 'o']])
      if (i === 11) return poner(cuadro(s, 0), [[8, 3, 'r']])
      return null
    },
    trabajo: (s, i) => {
      if (i < 4) return cuadro(s, 0)
      if (i === 5) return poner(cuadro(s, 0), [[8, 3, 'y']])
      if (i === 7) return poner(cuadro(s, 1), [[8, 3, 'o'], [8, 2, 'o']])
      if (i === 10) return poner(cuadro(s, 0), [[8, 3, 'r']])
      return null
    },
  },
  // Pirate: the jump in a smoother arc, the dust by halves; at work his eyes pass through the middle.
  explore: {
    entrada: (s, i) => {
      const arco: [number, number][] = [[-7, -2], [-5, -3], [-3, -3], [-1, -1]]
      const p = arco[i]
      if (p) return mover(base(s), p[0], p[1])
      if (i === 4 || i === 5) return medioPolvo(base(s))
      return null
    },
    trabajo: (s, i) => (i === 2 ? k(s, 0) : null),
  },
  // Robot: the silhouette appears by halves and the visor lights a pixel at a time; at work the scan
  // passes through the pixel between.
  'savvy-robot': {
    entrada: (s, i) => {
      const sil = teñir(base(s), 'K')
      if (i === 1) return poner(disolver(sil, 0.5, 5), [[4, 0, 'r']])
      if (i >= 3 && i <= 6) return poner(sil, Array.from({ length: (i - 3) * 2 + 1 }, (_, j): Px => [1 + j, 3, 'L']))
      return null
    },
    trabajo: (s, i) => {
      const x = [3, 5, 5, 3][i]
      return x === undefined ? null : poner(k(s, i), [[2, 3, 'L'], [4, 3, 'L'], [6, 3, 'L'], [x, 3, 'w']])
    },
  },
  // Superhero: the flight in shorter steps, the landing dust by halves; at work the jump passes through the ground line.
  'savvy-heroe': {
    entrada: (s, i) => {
      const vuelo: [number, number][] = [[7, -6], [5, -4], [3, -2]]
      const p = vuelo[i]
      if (p) return mover(base(s), p[0], p[1])
      if (i === 4) return medioPolvo(base(s))
      if (i === 5) return medioPolvo(mover(base(s), 0, 1))
      return null
    },
    trabajo: (s, i) => {
      if (i === 4) return k(s, 2)
      if (i === 8 || i === 9) return medioPolvo(k(s, 0))
      return null
    },
  },
  // Captain: he climbs a pixel a frame and the spyglass glints: already smooth. The cap stays on (D20).
  'savvy-capitan': { entrada: () => null, trabajo: () => null },
  // Safari: the bush moves aside in shorter steps; at work he walks with both legs down between steps.
  'savvy-safari': {
    entrada: (s, i) => {
      const dx = i >= 7 ? [2, 5, 8][i - 7] : undefined
      return dx === undefined ? null : encima(cuadro(s, 3), mover(arbusto(), dx, 0))
    },
    trabajo: (s, i) => (i < 4 ? k(s, 0) : null),
  },
  // Lighthouse keeper: he appears around the lantern in twice the steps.
  'savvy-farero': {
    entrada: (s, i) => {
      if (i < 2) return null
      const p = [0.1, 0.3, 0.5, 0.7, 0.9][i - 2]
      return p === undefined ? null : poner(disolver(base(s), p, 3), [[8, 5, i % 3 ? 'y' : 'Y']])
    },
    trabajo: () => null,
  },
  // Wizard: the sparks twinkle twice as often and he materialises in twice the steps; at work the spark
  // flashes on the hat's star as it passes over it.
  'savvy-mago': {
    entrada: (s, i) => {
      if (i < 2) return poner(vacio(), [...chispasMago(i).slice(0, 2), ...chispasMago(i + 1).slice(2)])
      const p = [0.15, 0.425, 0.675, 0.875, 0.975][i - 2]
      if (p === undefined) return null
      const chispas = i === 2 ? chispasMago(2) : chispasMago(i).slice(0, 7 - i)
      return poner(disolver(base(s), p, 9), chispas)
    },
    trabajo: (s, i) => (i === 5 ? poner(k(s, 1), [[4, 0, 'w']]) : null),
  },
  // Wigged judge: walks in a pixel a step, both legs down between steps.
  'savvy-juez': {
    entrada: (s, i) => {
      const dx = [-7, -5, -3][i]
      return dx === undefined ? null : mover(cuadro(s, 0), dx, 0)
    },
    trabajo: () => null,
  },
  // Viking: the drop in shorter steps, the landing dust by halves, the shake through the middle.
  'savvy-vikingo': {
    entrada: (s, i) => {
      const dy = [-7, -5, -2, 0][i]
      if (dy !== undefined) return mover(cuadro(s, 1), 0, dy)
      if (i === 4) return medioPolvo(cuadro(s, 1))
      if (i === 5) return cuadro(s, 1)
      return null
    },
    trabajo: () => null,
  },
}
