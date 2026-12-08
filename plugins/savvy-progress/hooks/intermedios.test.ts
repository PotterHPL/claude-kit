import { expect, test } from 'claude-code/testing'

import type { Grid } from './escenas'
import { ESCENAS } from './register'

// A frame's column where the body's widest row (row 4) starts or ends; null when the row is empty.
// Rain (`N`) is not the body.
const borde = (g: Grid, lado: 'izq' | 'der'): number | null => {
  const fila = [...(g[4] ?? '')].map(ch => (ch === 'N' ? '.' : ch))
  const xs = fila.flatMap((ch, x) => (ch === '.' ? [] : [x]))
  if (!xs.length) return null
  return lado === 'izq' ? Math.min(...xs) : Math.max(...xs)
}
// The steps the body takes from frame to frame, over the frames where it shows.
const pasos = (cuadros: Grid[], lado: 'izq' | 'der'): number[] => {
  const xs = cuadros.map(g => borde(g, lado)).filter((x): x is number => x !== null)
  return xs.slice(1).map((x, i) => Math.abs(x - (xs[i] ?? x)))
}

test('los cuatro del vs tienen 24 cuadros: astronauta, árbitro, motorista y blade runner', () => {
  for (const id of ['fable', 'savvy-arbitro', 'cyber-motorista', 'cyber-blade-runner']) {
    expect(ESCENAS[id]?.entrada.length).toBe(24)
    expect(ESCENAS[id]?.trabajo.length).toBe(24)
  }
})

test('el motorista entra deslizando de a 1 o 2 pixeles, no de a 3', () => {
  const p = pasos(ESCENAS['cyber-motorista']?.entrada ?? [], 'der')
  expect(p.length).toBeGreaterThan(5)
  expect(Math.max(...p)).toBeLessThanOrEqual(2)
  // He does travel: from the left edge to his place.
  expect(p.reduce((a, b) => a + b, 0)).toBe(8)
})

test('el blade runner entra de a 1 pixel y la lluvia cae de a 1 pixel por cuadro', () => {
  const escena = ESCENAS['cyber-blade-runner']
  const entrada = escena?.entrada ?? []
  expect(Math.max(...pasos(entrada, 'der'))).toBe(1)
  for (const fase of [entrada, escena?.trabajo ?? []])
    fase.forEach((g, n) => {
      const gotas = [[1, n % 8], [4, (n + 3) % 8], [7, (n + 6) % 8]] as const
      // Every drop sits where frame n puts it, or behind the body.
      for (const [x, y] of gotas) expect(g[y]?.[x]).not.toBe('.')
      g.forEach((fila, y) =>
        [...fila].forEach((ch, x) => {
          if (ch === 'N') expect(gotas.some(([gx, gy]) => gx === x && gy === y)).toBe(true)
        }),
      )
    })
})

test('el árbitro entra corriendo sin pasos de más de 1 pixel', () => {
  const p = pasos(ESCENAS['savvy-arbitro']?.entrada ?? [], 'izq')
  expect(Math.max(...p)).toBe(1)
  expect(p.reduce((a, b) => a + b, 0)).toBe(8)
})
