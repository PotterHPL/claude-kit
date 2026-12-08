import { expect, test } from 'claude-code/testing'

import { ESCENAS } from './register'

const CYBER = [
  'cyber-motorista',
  'cyber-blade-runner',
  'cyber-netrunner',
  'cyber-brazo',
  'cyber-cromo',
  'cyber-fixer',
  'cyber-camuflaje',
  'cyber-guia',
  'cyber-oraculo',
  'cyber-juez',
  'cyber-maelstrom-ojo',
]

test('cyberpunk: los 11 trajes tienen entrada y escena', () => {
  for (const id of CYBER) expect(ESCENAS[id]).toBeDefined()
})

test('cyberpunk: los 11 trajes tienen 24 cuadros por fase', () => {
  for (const id of CYBER) {
    expect(ESCENAS[id]?.entrada.length).toBe(24)
    expect(ESCENAS[id]?.trabajo.length).toBe(24)
  }
})

test('cyberpunk: el brazo cae de a 1 o 2 pixeles por cuadro', () => {
  const entrada = ESCENAS['cyber-brazo']?.entrada ?? []
  // His bottom edge, frame by frame, from the first frame he shows to the slam (key frame 3, frame 6).
  const fondo = entrada.slice(0, 7).map(g => g.findLastIndex(f => f !== '.'.repeat(9))).filter(y => y >= 0)
  const pasos = fondo.slice(1).map((y, i) => y - (fondo[i] ?? y))
  expect(fondo.length).toBeGreaterThan(4)
  for (const p of pasos) expect(p).toBeLessThanOrEqual(2)
  expect(fondo.at(-1)).toBe(7)
})

test('cyberpunk: el camuflaje sigue invisible también en sus cuadros intermedios (D18)', () => {
  const trabajo = ESCENAS['cyber-camuflaje']?.trabajo ?? []
  expect(trabajo.length).toBe(24)
  // Key frames 4 to 7 and the in-betweens after them: frames 8 to 15.
  for (const n of [8, 9, 10, 11, 12, 13, 14, 15]) {
    const pixeles: [number, number, string][] = []
    ;(trabajo[n] ?? []).forEach((fila, y) =>
      [...fila].forEach((ch, x) => {
        if (ch !== '.') pixeles.push([x, y, ch])
      }),
    )
    expect(pixeles.length).toBe(2)
    for (const [, y, ch] of pixeles) {
      expect(y).toBe(3)
      expect(['n', 'N']).toContain(ch)
    }
  }
})

test('cyberpunk: el brazo no ilumina la cresta', () => {
  const trabajo = ESCENAS['cyber-brazo']?.trabajo ?? []
  expect(trabajo.length).toBe(24)
  for (const g of trabajo)
    for (const fila of g.slice(0, 2)) for (const ch of fila) expect(['.', 'm', 'M']).toContain(ch)
})

test('el juez parpadea solo su ojo rojo: la cuenta gris no cambia en ningún cuadro', () => {
  const escena = ESCENAS['cyber-juez']
  const cuadros = [...(escena?.entrada ?? []), ...(escena?.trabajo ?? [])]
  expect(cuadros.length).toBe(48)
  for (const g of cuadros) {
    expect(g[3]?.[7]).toBe('S')
    expect(['r', 'R', 'w'].includes(g[3]?.[6] ?? '.')).toBe(true)
  }
})
