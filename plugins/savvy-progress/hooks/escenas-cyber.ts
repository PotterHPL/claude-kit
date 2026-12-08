// The cyber crew's scenes: entry and work, twelve frames each, as approved in
// docs/diseno/cuadrilla-en-escena.html (v4). The functions are the mock-up's, ported without drawing changes.
import { base, cuadro, D12, encima, k, lluvia, mirar, mover, poner, vacio } from './escenas'
import type { Animacion, Px } from './escenas'

export const ENTRADAS_CYBER: Record<string, Animacion> = {
  // Motorcyclist (general-purpose): comes in at full speed and skids to a stop sideways: smoke trails and electric sparks.
  'cyber-motorista': s =>
    D12(i => {
      if (i === 0) return vacio()
      if (i < 4) return mover(base(s), [-7, -4, -1][i - 1] ?? 0, 0)
      if (i === 4) return poner(base(s), [[0, 6, 'W'], [1, 6, 'W'], [0, 7, 'W'], [1, 7, 'W'], [2, 7, 'W'], [3, 7, 'n'], [5, 7, 'y'], [7, 7, 'n']])
      if (i === 5) return poner(base(s), [[0, 6, 'S'], [0, 7, 'S'], [1, 7, 'S'], [4, 7, 'w'], [6, 7, 'n']])
      if (i === 6) return poner(base(s), [[0, 7, 'S']])
      if (i === 7) return base(s)
      return cuadro(s, [1, 2, 0, 0][i - 8] ?? 0)
    }),
  // Blade runner (revisor): walks in under the rain and checks the meter: the needle in green.
  'cyber-blade-runner': s =>
    D12(i => {
      const r = poner(vacio(), lluvia(i))
      if (i < 4) return encima(r, mover(cuadro(s, 0, true, i), [-8, -6, -4, -2][i] ?? 0, 0))
      if (i === 4) return encima(r, base(s))
      if (i < 8) return encima(r, poner(base(s), [[8, 5, i === 6 ? 'w' : 'g']]))
      return encima(r, base(s))
    }),
}

export const TRABAJO_CYBER: Record<string, Animacion> = {
  // Revs in place blowing smoke, electric sparks, the goggles glint, the tail light leaves a red trail.
  'cyber-motorista': s =>
    D12(i => {
      if (i < 4) return poner(k(s, 0, true, i), [[0, 6 + (i % 2), 'S']])
      if (i < 8) return poner(k(s, i % 2 ? 1 : 2), i % 2 ? [[0, 7, 'n'], [4, 7, 'w'], [8, 7, 'n']] : [[2, 7, 'w'], [6, 7, 'n']])
      if (i < 10) return poner(k(s, 0), i === 8 ? [[0, 5, 'r'], [0, 4, 'R']] : [[0, 5, 'R']])
      return k(s, 0)
    }),
  // Under the rain, the lens over the eye; the needle climbs from green to red (a fault found), eyes wide, back to green.
  'cyber-blade-runner': s =>
    D12(i => {
      const r = poner(vacio(), lluvia(i))
      const g = k(s, 0)
      const aguja: Px[] =
        i < 3 ? [[8, 5, 'g']]
        : i < 5 ? [[8, 5, 'g'], [6, 3, 'n']]
        : i === 5 ? [[8, 4, 'y'], [6, 3, 'n']]
        : i < 8 ? [[8, 4, i === 6 ? 'r' : 'R'], [6, 3, 'n']]
        : i === 8 ? [[8, 4, 'r'], [2, 3, 'w'], [6, 3, 'w']]
        : [[8, 5, 'g']]
      return encima(r, poner(i < 3 ? mirar(g, 1) : g, aguja))
    }),
}
