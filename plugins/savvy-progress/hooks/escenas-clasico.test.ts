import { expect, test } from 'claude-code/testing'

import { clave } from './escenas'
import { ESCENAS } from './register'

test('clásico: los 11 trajes tienen entrada y escena', () => {
  const ids = [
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
  for (const id of ids) expect(ESCENAS[id]).toBeDefined()
})

test('clásico: el vikingo termina con el hacha en alto, sin negro en la cara', () => {
  const entrada = ESCENAS['savvy-vikingo']?.entrada ?? []
  const trabajo = ESCENAS['savvy-vikingo']?.trabajo ?? []
  for (const n of [10, 11]) {
    const g = trabajo[n] ?? []
    const arriba = [g[0]?.[8], g[1]?.[8]]
    expect(arriba.some(ch => ch === 'w' || ch === 's')).toBe(true)
  }
  expect(entrada.length).toBe(12)
  expect(trabajo.length).toBe(12)
  // No black mouth (D18): the only dark pixels in any frame are the two eyes, wherever the body is.
  for (const g of [...entrada, ...trabajo]) expect(g.join('').split('k').length - 1).toBeLessThanOrEqual(2)
})

test('clásico: el astronauta flota en su escena, no camina', () => {
  const trabajo = ESCENAS['fable']?.trabajo ?? []
  expect([12, 24]).toContain(trabajo.length)
  for (const g of trabajo) expect(['...c...c.', '.c...c...']).not.toContain(g[7])
  expect(clave(trabajo, 3)?.[7]).toBe(clave(trabajo, 0)?.[6])
})

test('clásico: el capitán no levanta el sombrero mientras trabaja (D20)', () => {
  const trabajo = ESCENAS['savvy-capitan']?.trabajo ?? []
  expect(trabajo.length).toBe(12)
  for (const g of trabajo) {
    expect(g[0]).toBe('..wwwww..')
    expect(g[1]).toBe('.kkkZkkk.')
  }
})
