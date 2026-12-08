import { expect, test } from 'claude-code/testing'

import { clave } from './escenas'
import { ESCENAS } from './register'

const CLASICO = [
  'fable',
  'savvy-arbitro',
  'explore',
  'savvy-robot',
  'savvy-heroe',
  'savvy-capitan',
  'savvy-safari',
  'savvy-farero',
  'savvy-mago',
  'savvy-juez',
  'savvy-vikingo',
]

test('clásico: los 11 trajes tienen entrada y escena', () => {
  for (const id of CLASICO) expect(ESCENAS[id]).toBeDefined()
})

test('clásico: los 11 trajes tienen 24 cuadros por fase', () => {
  for (const id of CLASICO) {
    expect(ESCENAS[id]?.entrada.length).toBe(24)
    expect(ESCENAS[id]?.trabajo.length).toBe(24)
  }
})

test('clásico: el vikingo termina con el hacha en alto, sin negro en la cara', () => {
  const entrada = ESCENAS['savvy-vikingo']?.entrada ?? []
  const trabajo = ESCENAS['savvy-vikingo']?.trabajo ?? []
  for (const n of [10, 11]) {
    const g = clave(trabajo, n) ?? []
    const arriba = [g[0]?.[8], g[1]?.[8]]
    expect(arriba.some(ch => ch === 'w' || ch === 's')).toBe(true)
  }
  expect([12, 24]).toContain(entrada.length)
  expect(trabajo.length).toBe(entrada.length)
  // No black mouth (D18): the only dark pixels in any frame are the two eyes, wherever the body is.
  for (const g of [...entrada, ...trabajo]) expect(g.join('').split('k').length - 1).toBeLessThanOrEqual(2)
})

test('clásico: el astronauta flota en su escena, no camina', () => {
  const trabajo = ESCENAS['fable']?.trabajo ?? []
  expect([12, 24]).toContain(trabajo.length)
  for (const g of trabajo) expect(['...c...c.', '.c...c...']).not.toContain(g[7])
  expect(clave(trabajo, 3)?.[7]).toBe(clave(trabajo, 0)?.[6])
})

test('clásico: el capitán sigue sin levantar el sombrero en los 24 cuadros (D20)', () => {
  const trabajo = ESCENAS['savvy-capitan']?.trabajo ?? []
  expect(trabajo.length).toBe(24)
  for (const g of trabajo) {
    expect(g[0]).toBe('..wwwww..')
    expect(g[1]).toBe('.kkkZkkk.')
  }
})

test('clásico: el juez de peluca entra sin pasos de más de 1 pixel', () => {
  const entrada = ESCENAS['savvy-juez']?.entrada ?? []
  // The body's right edge on its widest row (row 4), frame by frame, while it shows: he walks in from the left.
  const borde = entrada.map(g => [...(g[4] ?? '')].findLastIndex(ch => ch !== '.')).filter(x => x >= 0)
  const pasos = borde.slice(1).map((x, i) => Math.abs(x - (borde[i] ?? x)))
  expect(borde.length).toBeGreaterThan(5)
  expect(Math.max(...pasos)).toBe(1)
  expect(pasos.reduce((a, b) => a + b, 0)).toBe(8)
})
