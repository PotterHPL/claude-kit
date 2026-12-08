// The savvy crew's scenes (classic style): entry and work, twelve frames each, as approved in
// docs/diseno/cuadrilla-en-escena.html (v4). The functions are the mock-up's, ported without drawing changes.
// Done so far: fable, savvy-arbitro, explore, savvy-robot, savvy-heroe, savvy-capitan, savvy-safari, savvy-farero,
// savvy-mago, savvy-juez and savvy-vikingo.
import { base, cuadro, D12, disolver, encima, filtrar, hash, k, mirar, mover, polvo, poner, teñir, vacio } from './escenas'
import type { Animacion, Px, Rejilla } from './escenas'

export const ENTRADAS_CLASICO: Record<string, Animacion> = {
  // Astronaut (general-purpose): drops from the sky with the thruster on, kicks up dust on landing, the star blinks.
  fable: s =>
    D12(i => {
      const dy = Math.min(0, i - 8)
      let g = mover(base(s), 0, dy)
      if (dy < 0) g = poner(g, [[3, 8 + dy, i % 2 ? 'o' : 'y'], [5, 8 + dy, i % 2 ? 'y' : 'o']])
      if (i === 8 || i === 9) g = polvo(g)
      return i >= 10 ? cuadro(s, i - 9) : g
    }),
  // Referee (revisor): runs in from the touchline, blows the whistle, shows the yellow card and then the red.
  'savvy-arbitro': s => D12(i => (i < 6 ? mover(cuadro(s, 0, true, i), [8, 6, 5, 3, 2, 1][i] ?? 0, 0) : cuadro(s, [2, 2, 1, 1, 3, 3][i - 6] ?? 0))),
  // Pirate (explorer): jumps in from the left to board, lands in a puff of dust and brandishes the saber.
  explore: s =>
    D12(i => {
      if (i < 5) return mover(base(s), [-8, -6, -4, -2, 0][i] ?? 0, [-1, -3, -3, -2, 0][i] ?? 0)
      if (i === 5) return polvo(base(s))
      return cuadro(s, i % 2 ? 1 : 0)
    }),
  // Robot (executor): starts powered off, the antenna blinks, the visor lights up left to right and it takes color.
  'savvy-robot': s =>
    D12(i => {
      const sil = teñir(base(s), 'K')
      if (i < 2) return poner(vacio(), [[4, 0, i ? 'r' : 'K']])
      if (i < 4) return poner(sil, [[4, 0, i % 2 ? 'r' : 'K']])
      if (i < 7) return poner(sil, Array.from({ length: (i - 3) * 2 }, (_, j): Px => [1 + j, 3, 'L']))
      if (i === 7) return teñir(base(s), 'w', (x, y) => y === 3 && x > 1 && x < 7)
      return cuadro(s, i - 8)
    }),
  // Superhero (fork): flies in diagonally, lands crouching and the cape flutters.
  'savvy-heroe': s =>
    D12(i => {
      if (i < 5) return mover(base(s), [8, 6, 4, 2, 1][i] ?? 0, [-7, -5, -3, -2, -1][i] ?? 0)
      if (i === 5) return polvo(mover(base(s), 0, 1))
      return cuadro(s, [0, 1, 2, 1, 2, 0][i - 6] ?? 0)
    }),
  // Captain (Plan): climbs up through the hatch, takes out the spyglass and scans the horizon.
  'savvy-capitan': s => D12(i => (i < 8 ? mover(base(s), 0, 7 - i) : cuadro(s, [1, 2, 2, 3][i - 8] ?? 0))),
  // Safari (Explore): peeks out from behind a bush, looks through the binoculars and the bush moves aside.
  'savvy-safari': s =>
    D12(i => {
      const arb = poner(vacio(), [
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((x): Px => [x, 7, 'G']),
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((x): Px => [x, 6, x % 2 ? 'l' : 'G']),
        ...[1, 2, 3, 4, 5, 6, 7].map((x): Px => [x, 5, x % 3 ? 'l' : 'G']),
        ...[2, 3, 4, 5, 6].map((x): Px => [x, 4, 'l']),
      ])
      const sacude = i < 2 && i % 2 ? mover(arb, 1, 0) : arb
      if (i < 2) return sacude
      if (i < 8) return encima(mover(cuadro(s, i >= 6 ? 2 : 0), 0, [4, 3, 2, 1, 1, 1][i - 2] ?? 0), arb)
      if (i < 10) return encima(cuadro(s, 3), mover(arb, (i - 7) * 3, 0))
      return cuadro(s, i === 10 ? 0 : 1)
    }),
  // Lighthouse keeper (claude-code-guide): first only the lantern in the fog, then the keeper appears around the light.
  'savvy-farero': s =>
    D12(i => {
      const luz: Px[] = [[8, 5, i % 3 ? 'y' : 'Y']]
      if (i < 3) return poner(vacio(), luz)
      if (i < 7) return poner(disolver(base(s), [0.2, 0.4, 0.6, 0.8][i - 3] ?? 1, 3), luz)
      return cuadro(s, [0, 1, 2, 3, 1][i - 7] ?? 0)
    }),
  // Wizard (advisor): teleports in: colored sparks, fades in bit by bit and the hat star flashes.
  'savvy-mago': s =>
    D12(i => {
      const chispas: Px[] = [0, 1, 2, 3].map((j): Px => {
        const h = hash(j, i, 7)
        return [h % 9, (h >> 4) % 8, 'ZpwL'[j] ?? 'Z']
      })
      if (i < 3) return poner(vacio(), chispas)
      if (i < 7) return poner(disolver(base(s), [0.3, 0.55, 0.8, 0.95][i - 3] ?? 1, 9), chispas.slice(0, 7 - i))
      if (i === 7) return poner(base(s), [[4, 0, 'w'], [3, 0, 'Z'], [5, 0, 'Z']])
      return cuadro(s, [1, 2, 3, 1][i - 8] ?? 0)
    }),
  // Wigged judge (juez): walks in slowly, solemnly, and bangs the gavel three times: "order!".
  'savvy-juez': s =>
    D12(i => (i < 5 ? mover(cuadro(s, 0, i % 2 === 0, i >> 1), [-8, -6, -4, -2, -1][i] ?? 0, 0) : cuadro(s, [0, 1, 2, 1, 2, 1, 2][i - 5] ?? 0))),
  // Viking (breaker): drops in with the axe raised, the ground shakes and he splits the log.
  'savvy-vikingo': s =>
    D12(i => {
      if (i < 4) return mover(cuadro(s, 1), 0, [-8, -6, -3, -1][i] ?? 0)
      if (i === 4) return polvo(mover(cuadro(s, 1), 0, 1))
      if (i === 5) return mover(cuadro(s, 1), 1, 0)
      if (i === 6) return mover(cuadro(s, 1), -1, 0)
      return cuadro(s, [1, 2, 3, 3, 0][i - 7] ?? 0)
    }),
}

export const TRABAJO_CLASICO: Record<string, Animacion> = {
  // Floats and watches a shooting star go by; follows it with his eyes.
  fable: s =>
    D12(i => {
      let g = mover(k(s, 0), 0, [0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1][i] ?? 0)
      if (i >= 3 && i <= 10) {
        const x = 10 - i
        g = poner(g, [[x, 0, 'Z'], [x + 1, 0, 'w']])
      }
      return i >= 7 && i <= 10 ? mirar(g, -1) : i === 11 ? k(s, 1) : g
    }),
  // Runs in place, blows the whistle, shows the yellow card, squints and shows the red.
  'savvy-arbitro': s => D12(i => (i < 4 ? k(s, 0, true, i) : k(s, [2, 2, 1, 1, 3, 3, 3, 0][i - 4] ?? 0))),
  // Looks left and right, raises the saber, digs and finds a shining treasure.
  explore: s =>
    D12(i => {
      if (i < 3) return mirar(k(s, 0), -1)
      if (i < 5) return mirar(k(s, 0), 1)
      if (i < 7) return k(s, 1)
      if (i < 9) return poner(k(s, 0), [[8, 6, 'E'], [8, 7, i === 8 ? 'e' : 'E']])
      if (i < 11) return poner(k(s, 0), [[8, 6, i === 9 ? 'Z' : 'w'], [8, 7, 'E']])
      return k(s, 1)
    }),
  // Scans with the visor, types with both claws and the antenna turns green.
  'savvy-robot': s =>
    D12(i => {
      if (i < 4) return k(s, i)
      const a: Px[] = i % 2 ? [[0, 4, '.'], [0, 3, 'c'], [8, 4, 'c']] : [[8, 4, '.'], [8, 3, 'c'], [0, 4, 'c']]
      if (i < 10) return poner(k(s, 0), [...a, [4, 0, i % 3 ? 'r' : 'K']])
      return poner(k(s, 0), [[4, 0, 'g'], [3, 3, 'g'], [4, 3, 'g']])
    }),
  // The cape flutters, he crouches, jumps to fly, floats and lands; the emblem shines.
  'savvy-heroe': s =>
    D12(
      i =>
        [
          k(s, 1),
          k(s, 2),
          k(s, 1),
          k(s, 0),
          mover(k(s, 0), 0, 1),
          mover(k(s, 2), 0, -1),
          mover(k(s, 2), 0, -2),
          mover(k(s, 1), 0, -2),
          mover(k(s, 2), 0, -1),
          polvo(k(s, 0)),
          poner(k(s, 0), [[3, 5, 'w']]),
          poner(k(s, 0), [[4, 5, 'w']]),
        ][i] ?? vacio(),
    ),
  // Scans with the spyglass, which glints, and salutes by raising the cap.
  'savvy-capitan': s =>
    D12(i => {
      if (i < 2) return k(s, 0)
      if (i < 6) return poner(k(s, 2), i % 2 ? [[8, 2, 'w']] : [])
      if (i < 7) return k(s, 1)
      if (i < 9) {
        const g = k(s, 0)
        return encima(filtrar(g, (_x, y) => y >= 2), mover(filtrar(g, (_x, y) => y < 2), 0, -1))
      }
      return k(s, [0, 1, 0][i - 9] ?? 0)
    }),
  // Walks, looks through the binoculars and follows a butterfly with his eyes.
  'savvy-safari': s =>
    D12(i => {
      if (i < 4) return k(s, 0, true, i)
      if (i < 8) return k(s, i % 2 ? 2 : 3)
      const pos = [[8, 0], [7, 1], [8, 1], [7, 0]][i - 8] ?? [8, 0]
      return poner(mirar(k(s, 0), 1), [[pos[0] ?? 8, pos[1] ?? 0, i % 2 ? 'p' : 'P']])
    }),
  // The pipe puffs smoke and the lantern flares up and dims, lighting the floor.
  'savvy-farero': s =>
    D12(i => (i < 6 ? k(s, [1, 2, 3, 1, 2, 3][i] ?? 0) : i < 10 ? poner(k(s, i % 2 ? 1 : 3), i % 2 ? [[7, 6, 'y']] : []) : k(s, 0))),
  // The staff orb glows and a spark circles the hat.
  'savvy-mago': s =>
    D12(i => {
      if (i < 4) return k(s, i % 2 ? 0 : 1)
      if (i < 10) {
        const chispas: Px[] = [[1, 0, 'Z'], [2, 0, 'y'], [7, 0, 'Z'], [8, 0, 'y'], [8, 1, 'Z'], [8, 2, 'w']]
        return poner(k(s, 1), chispas.slice(i - 4, i - 3))
      }
      return k(s, i === 10 ? 2 : 0)
    }),
  // Glances sideways and bangs the gavel three times.
  'savvy-juez': s => D12(i => (i < 2 ? k(s, 0) : i < 4 ? k(s, 3) : i < 10 ? k(s, i % 2 ? 2 : 1) : k(s, 0))),
  // Splits a log, splinters fly, another log comes out, he splits it and raises the axe with the blade shining.
  'savvy-vikingo': s =>
    D12(i => {
      const f = [0, 1, 2, 3, 3, 0, 1, 2, 3, 3, 0, 0][i] ?? 0
      let g: Rejilla = k(s, f)
      if (i === 2 || i === 7) g = mover(g, 1, 0)
      if (i === 4 || i === 9) g = poner(g, [[7, 7, 'e'], [8, 6, '.']])
      if (i >= 10) g = poner(k(s, 1), i === 10 ? [[8, 1, 'w']] : [[8, 0, 'w'], [8, 1, 's']])
      return g
    }),
}
