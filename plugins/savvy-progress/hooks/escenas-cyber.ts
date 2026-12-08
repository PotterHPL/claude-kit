// The cyber crew's scenes: entry and work, twelve frames each, as approved in
// docs/diseno/cuadrilla-en-escena.html (v4). The functions are the mock-up's, ported without drawing changes.
import { base, contorno, cuadro, D12, disolver, encima, filtrar, k, lluvia, mirar, mover, poner, teñir, vacio } from './escenas'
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
  // Netrunner (explorer): code rains in, the hood is drawn top-down behind it, the visor flickers.
  'cyber-netrunner': s =>
    D12(i => {
      const datos: Px[] = [0, 2, 3, 5, 7, 8].map((x, j): Px => [x, (i * 2 + j * 3) % 8, j % 2 ? 'g' : 'n'])
      if (i < 3) return poner(vacio(), datos)
      if (i < 8) return poner(filtrar(base(s), (_x, y) => y < (i - 2) * 2), datos.filter(([, y]) => y >= (i - 2) * 2))
      return cuadro(s, i - 8)
    }),
  // Cyborg arm (executor): drops from above and slams the floor, sparks fly, the frame shakes.
  'cyber-brazo': s =>
    D12(i => {
      if (i < 3) return mover(base(s), 0, [-8, -5, -2][i] ?? 0)
      if (i === 3) return poner(mover(base(s), 0, 1), [[0, 7, 'y'], [8, 7, 'o'], [1, 6, 'o'], [7, 6, 'y']])
      if (i === 4) return mover(base(s), 1, 0)
      if (i === 5) return mover(base(s), -1, 0)
      return cuadro(s, [0, 1, 2, 3, 1, 0][i - 6] ?? 0)
    }),
  // Chrome crab (fork): a shine sweeps across and builds the copy column by column.
  'cyber-cromo': s =>
    D12(i => {
      if (i < 8) {
        const borde = i + 1
        const g = filtrar(base(s), x => x < borde)
        return poner(g, Array.from({ length: 8 }, (_, y): Px => [borde, y, 'w']))
      }
      return cuadro(s, i - 8)
    }),
  // Fixer (Plan): slides in walking, the shades glint on the first and last steps.
  'cyber-fixer': s =>
    D12(i => {
      if (i < 6) return mover(cuadro(s, 0, true, i), [8, 6, 5, 3, 2, 1][i] ?? 0, 0)
      return cuadro(s, [0, 0, 1, 2, 3, 0][i - 6] ?? 0)
    }).map((g, i) => (i === 6 || i === 11 ? poner(g, [[2, 3, 'w'], [6, 3, 'w']]) : g)),
  // Optical camouflage (Explore): only the eyes, then an outline, then it dissolves back in.
  'cyber-camuflaje': s =>
    D12(i => {
      const ojos: Px[] = [[2, 3, 'n'], [6, 3, 'n']]
      if (i < 3) return i === 1 ? vacio() : poner(vacio(), ojos)
      if (i < 6) return poner(contorno(base(s), 'N'), ojos)
      if (i < 8) return encima(disolver(base(s), i === 6 ? 0.4 : 0.75, 4), poner(contorno(base(s), 'N'), ojos))
      return cuadro(s, 0)
    }),
  // Neon guide (claude-code-guide): the sign lights up, then the body dissolves in around it.
  'cyber-guia': s =>
    D12(i => {
      const letrero = filtrar(base(s), (x, y) => (y === 0 && x >= 6) || (x === 8 && y <= 4))
      if (i < 4) return [0, 1, 0, 1][i] ? letrero : i === 2 ? teñir(letrero, 'M') : vacio()
      if (i < 7) return encima(teñir(disolver(base(s), [0.35, 0.65, 0.9][i - 4] ?? 1, 2), 'n'), letrero)
      return cuadro(s, [0, 1, 2, 3, 0][i - 7] ?? 0)
    }),
  // AI oracle (advisor): an orb blinks, four sparks circle it, the purple hood forms around it.
  'cyber-oraculo': s =>
    D12(i => {
      if (i < 3) return poner(vacio(), [[4, 3, i === 1 ? 'w' : 'n']])
      if (i === 3) return poner(vacio(), [[4, 1, 'n'], [2, 3, 'n'], [6, 3, 'n'], [4, 5, 'n'], [3, 2, 'N'], [5, 2, 'N'], [3, 4, 'N'], [5, 4, 'N'], [4, 3, 'w']])
      if (i < 7) return teñir(disolver(base(s), [0.45, 0.75, 1][i - 4] ?? 1, 6), i === 6 ? 'P' : 'p')
      return cuadro(s, [0, 1, 2, 3, 1][i - 7] ?? 0)
    }),
  // Judge (juez): the red eye alone, then the robe and wig dissolve in around it.
  'cyber-juez': s =>
    D12(i => {
      const ojo: Px[] = [[6, 3, i % 2 ? 'r' : 'R'], [7, 3, 'S']]
      if (i < 3) return poner(vacio(), i === 2 ? [[6, 3, 'w'], [7, 3, 'S']] : ojo)
      if (i < 6) return poner(disolver(base(s), [0.3, 0.6, 0.9][i - 3] ?? 1, 8), ojo)
      return cuadro(s, [0, 1, 2, 1, 2, 3][i - 6] ?? 0)
    }),
  // Maelstrom eye (breaker): one red optic, a burst of red, the chrome block dissolves in around it.
  'cyber-maelstrom-ojo': s =>
    D12(i => {
      if (i < 2) return poner(vacio(), [[4, 3, i ? 'w' : 'r']])
      if (i === 2) return poner(vacio(), [[4, 3, 'w'], [3, 3, 'R'], [5, 3, 'R'], [4, 2, 'R'], [4, 4, 'R']])
      if (i < 6) return encima(disolver(base(s), [0.35, 0.65, 0.9][i - 3] ?? 1, 11), poner(vacio(), [[4, 3, 'w'], [3, 3, 'r'], [5, 3, 'r']]))
      return cuadro(s, [0, 1, 2, 3, 0, 1][i - 6] ?? 0)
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
  // The visor runs green code, packets go down the cable, the visor flashes white.
  'cyber-netrunner': s =>
    D12(i => {
      if (i < 4) return k(s, i)
      if (i < 8) return poner(k(s, 0), [2, 3, 4, 5, 6].map((x): Px => [x, 3, (x + i) % 2 ? 'g' : 'N']))
      if (i < 10) return k(s, i - 7)
      if (i === 10) return poner(k(s, 0), [2, 3, 4, 5, 6].map((x): Px => [x, 3, 'w']))
      return k(s, 0)
    }),
  // Strikes the floor three times, with more sparks each time; the frame shakes.
  'cyber-brazo': s =>
    D12(i => {
      const f = [0, 1, 2, 3, 1, 2, 3, 0, 1, 2, 3, 0][i] ?? 0
      let g = k(s, f)
      if (i === 5) g = poner(g, [[1, 7, 'y'], [1, 6, 'o']])
      if (i === 6) g = mover(g, 1, 0)
      if (i === 9) g = poner(g, [[1, 7, 'y'], [2, 7, 'o'], [1, 6, 'y']])
      if (i === 10) g = mover(g, -1, 0)
      return g
    }),
  // A shine runs over it and the copy blinks between chrome and outline.
  'cyber-cromo': s =>
    D12(i => {
      if (i < 4) return k(s, i)
      if (i < 8) return i % 2 ? poner(k(s, 0), [[2, 3, 'w'], [6, 3, 'w']]) : contorno(base(s), 'W')
      return k(s, i - 8)
    }),
  // The shades glint, it opens the holomap and a yellow dot traces the route.
  'cyber-fixer': s =>
    D12(i => {
      if (i === 0) return k(s, 0)
      if (i === 1) return poner(k(s, 0), [[2, 3, 'w']])
      if (i < 4) return k(s, 1)
      if (i < 8) return poner(k(s, 0), [[8, 2, 'n'], [8, 3, 'n'], [8, 4, 'n'], [8, 5, 'n'], [8, i - 2, 'y']])
      if (i === 8) return k(s, 2)
      if (i < 11) return k(s, 3)
      return k(s, 0)
    }),
  // Turns to an outline and vanishes, the eyes look around unseen, it comes back by halves.
  'cyber-camuflaje': s =>
    D12(i => {
      const ojos = (d: number): Px[] => [[2 + d, 3, 'n'], [6 + d, 3, 'n']]
      if (i < 2) return base(s)
      if (i < 4) return contorno(base(s), 'N')
      if (i < 8) return poner(vacio(), ojos([0, -1, -1, 1][i - 4] ?? 0).map((p): Px => (i === 6 ? [p[0], p[1], 'N'] : p)))
      if (i === 8) return poner(encima(contorno(base(s), 'N'), filtrar(base(s), x => x >= 5)), ojos(0))
      if (i === 9) return encima(contorno(base(s), 'N'), filtrar(base(s), x => x >= 3))
      return i === 10 ? base(s) : poner(base(s), [[3, 1, 'n'], [4, 1, 'n'], [5, 1, 'n']])
    }),
  // The sign lights up, changes color and drops a spark that falls.
  'cyber-guia': s =>
    D12(i => {
      if (i < 2) return k(s, 0)
      if (i === 2) return k(s, 1)
      if (i === 3) return k(s, 0)
      if (i < 8) {
        const c = ['n', 'y', 'm', 'n'][i - 4] ?? 'n'
        return poner(k(s, 0), [[6, 0, c], [7, 0, c], [8, 0, c]])
      }
      if (i === 8) return poner(k(s, 3), [[7, 1, 'y']])
      if (i === 9) return poner(k(s, 0), [[8, 5, 'y']])
      if (i === 10) return poner(k(s, 0), [[8, 6, 'o']])
      return k(s, 0)
    }),
  // The orb blinks, a spark circles the head, the eyes glow.
  'cyber-oraculo': s =>
    D12(i => {
      if (i < 4) return k(s, i)
      if (i < 10) {
        const [x, y] = [[6, 0], [8, 1], [8, 3], [0, 3], [0, 1], [2, 0]][i - 4] ?? [0, 0]
        return poner(k(s, 0), [[4, 0, '.'], [x ?? 0, y ?? 0, 'n']])
      }
      return i === 10 ? poner(k(s, 0), [[2, 3, 'n'], [6, 3, 'n']]) : k(s, 1)
    }),
  // The red eye flares, the gavel strikes three times, the red eye lights up again; the grey bead stays.
  'cyber-juez': s =>
    D12(i => {
      if (i < 2) return i ? poner(k(s, 0), [[6, 3, 'w']]) : k(s, 0)
      if (i < 8) return k(s, i % 2 ? 2 : 1)
      if (i < 10) return k(s, 3)
      if (i === 10) return poner(k(s, 0), [[6, 3, 'w']])
      return k(s, 0)
    }),
  // Closes the iris, smashes the block, the pieces fall, the optics pulse, another block comes out.
  'cyber-maelstrom-ojo': s =>
    D12(i => {
      if (i === 0) return k(s, 0)
      if (i === 1) return poner(k(s, 0), [[4, 3, 'r'], [3, 3, 'R'], [5, 3, 'R']])
      if (i < 4) return k(s, 1)
      if (i === 4) return k(s, 2)
      if (i === 5) return k(s, 3)
      if (i === 6) return poner(k(s, 0), [[8, 5, '.'], [8, 7, 'N']])
      if (i === 7) return poner(k(s, 0), [[8, 5, '.']])
      if (i < 10) return poner(k(s, 0), [[8, 5, '.'], [1, 3, i === 8 ? 'w' : 'r'], [7, 3, i === 8 ? 'w' : 'r']])
      if (i === 10) return poner(k(s, 0), [[8, 5, 'N']])
      return k(s, 0)
    }),
}
