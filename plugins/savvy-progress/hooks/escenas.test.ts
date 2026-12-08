import { expect, test } from 'claude-code/testing'

import { cuadroDe } from './escenas'
import { ESCENAS, paletaDe } from './register'

// Every costume that plays a scene, whichever slice brought it.
const conEscena = Object.entries(ESCENAS)

test('cada traje con escena trae 12 cuadros de entrada y 12 de trabajo, de 9 × 8', () => {
  expect(conEscena.length).toBeGreaterThan(0)
  for (const [, escena] of conEscena)
    for (const fase of [escena.entrada, escena.trabajo]) {
      expect(fase.length).toBe(12)
      for (const g of fase) {
        expect(g.length).toBe(8)
        for (const fila of g) expect(fila.length).toBe(9)
      }
    }
})

test('cada letra de cada cuadro tiene color en la paleta de su traje', () => {
  const sinColor: string[] = []
  for (const [id, escena] of conEscena) {
    const paleta = paletaDe(id)
    for (const [fase, cuadros] of Object.entries(escena))
      cuadros.forEach((g, n) =>
        g.forEach(fila => {
          for (const ch of fila) if (ch !== '.' && !paleta[ch]) sinColor.push(`${id} ${fase} ${n}: ${ch}`)
        }),
      )
  }
  expect(sinColor).toEqual([])
})

test('cuadroDe: a los 0 s empieza la entrada, a los 3 s empieza el trabajo y da la vuelta cada 3 s', () => {
  const a = { startedAt: 10_000 }
  expect(cuadroDe(a, 10_000)).toEqual({ fase: 'entrada', n: 0 })
  expect(cuadroDe(a, 10_249)).toEqual({ fase: 'entrada', n: 0 })
  expect(cuadroDe(a, 10_250)).toEqual({ fase: 'entrada', n: 1 })
  expect(cuadroDe(a, 12_999)).toEqual({ fase: 'entrada', n: 11 })
  expect(cuadroDe(a, 13_000)).toEqual({ fase: 'trabajo', n: 0 })
  expect(cuadroDe(a, 15_750)).toEqual({ fase: 'trabajo', n: 11 })
  expect(cuadroDe(a, 16_000)).toEqual({ fase: 'trabajo', n: 0 })
  // A clock read a hair before the start (two reads of the same clock) still shows the first frame.
  expect(cuadroDe(a, 9_900)).toEqual({ fase: 'entrada', n: 0 })
})

test('cuadroDe: un agente que corre hace más de 3 s no repite la entrada', () => {
  const a = { startedAt: 0 }
  for (let ms = 3_000; ms < 60_000; ms += 250) expect(cuadroDe(a, ms).fase).toBe('trabajo')
})

test('el motorista y el blade runner llevan escena; los trajes que no la llevarán (nivel, calavera, sin traje) siguen sin ella', () => {
  expect(ESCENAS['cyber-motorista']).toBeDefined()
  expect(ESCENAS['cyber-blade-runner']).toBeDefined()
  for (const id of ['other', 'cyber-calavera', 'heavy', 'medium', 'light', 'careful']) expect(ESCENAS[id]).toBeUndefined()
})

test('el motorista entra derrapando: empieza vacío y llega por la izquierda', () => {
  const entrada = ESCENAS['cyber-motorista']?.entrada ?? []
  expect(entrada[0]?.join('')).toBe('.'.repeat(72))
  // At frame 1 he is 7 columns short of his place: only his rightmost columns show, on the left.
  expect(entrada[1]?.every(f => f.slice(2) === '.......')).toBe(true)
  expect(entrada[7]).not.toEqual(entrada[0])
})

test('el blade runner trabaja bajo la lluvia y su aguja pasa de verde a rojo', () => {
  const trabajo = ESCENAS['cyber-blade-runner']?.trabajo ?? []
  expect(trabajo[0]?.[5]?.[8]).toBe('g')
  expect(trabajo[6]?.[4]?.[8]).toBe('r')
  // The rain: a drop above his head in the first frame.
  expect(trabajo[0]?.[0]?.[1]).toBe('N')
})
