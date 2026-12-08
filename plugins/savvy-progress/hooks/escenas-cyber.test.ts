import { expect, test } from 'claude-code/testing'

import { ESCENAS } from './register'

test('cyberpunk: los 11 trajes tienen entrada y escena', () => {
  const ids = [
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
  for (const id of ids) expect(ESCENAS[id]).toBeDefined()
})

test('cyberpunk: el camuflaje se vuelve invisible en su escena (solo quedan los ojos)', () => {
  const trabajo = ESCENAS['cyber-camuflaje']?.trabajo ?? []
  for (const n of [4, 5, 6, 7]) {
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
  expect(trabajo.length).toBe(12)
  for (const g of trabajo)
    for (const fila of g.slice(0, 2)) for (const ch of fila) expect(['.', 'm', 'M']).toContain(ch)
})
