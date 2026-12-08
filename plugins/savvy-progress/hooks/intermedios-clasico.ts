// The savvy crew's in-between frames («Cuadrilla fluida», D21), drawn as intermedios-cyber.ts says:
// what travels 2 pixels or more stops halfway; what appears or dissolves by parts goes halfway; a
// colour change passes through a colour of the costume's palette that lies between; a walk puts both
// legs down. Anything else repeats the key frame (null).
import { base, cuadro, mover, poner } from './escenas'
import type { Intermedios } from './escenas'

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
}
