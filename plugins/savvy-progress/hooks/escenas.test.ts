import { expect, test } from 'claude-code/testing'

import { armarEscenas, clave, cuadroDe, ESCENA_MS, parpadeaEn } from './escenas'
import { ENTRADAS_CLASICO, TRABAJO_CLASICO } from './escenas-clasico'
import { ENTRADAS_CYBER, TRABAJO_CYBER } from './escenas-cyber'
import { ESCENAS, MINI_COSTUMES, paletaDe } from './register'

// Every costume that plays a scene, whichever slice brought it.
const conEscena = Object.entries(ESCENAS)

test('cada traje con escena trae 12 o 24 cuadros por fase, de 9 × 8', () => {
  expect(conEscena.length).toBeGreaterThan(0)
  for (const [, escena] of conEscena) {
    expect([12, 24]).toContain(escena.entrada.length)
    expect(escena.trabajo.length).toBe(escena.entrada.length)
    for (const fase of [escena.entrada, escena.trabajo])
      for (const g of fase) {
        expect(g.length).toBe(8)
        for (const fila of g) expect(fila.length).toBe(9)
      }
  }
})

test('a 24 cuadros, los cuadros pares son los 12 aprobados', () => {
  // The key frames alone, built without in-betweens, as the mock-up v4 draws them.
  const solas = {
    ...armarEscenas(MINI_COSTUMES, ENTRADAS_CYBER, TRABAJO_CYBER),
    ...armarEscenas(MINI_COSTUMES, ENTRADAS_CLASICO, TRABAJO_CLASICO),
  }
  const fluidos = conEscena.filter(([, e]) => e.entrada.length === 24)
  expect(fluidos.length).toBeGreaterThan(0)
  for (const [id, escena] of fluidos)
    for (const fase of ['entrada', 'trabajo'] as const)
      for (let i = 0; i < 12; i++) expect(escena[fase][i * 2]).toEqual(solas[id]?.[fase][i] ?? [])
})

test('cuadroDe a 24 cuadros: uno cada 125 ms, y cada fase sigue durando 3 s', () => {
  const a = { startedAt: 10_000 }
  expect(ESCENA_MS).toBe(3_000)
  expect(cuadroDe(a, 10_124, 24)).toEqual({ fase: 'entrada', n: 0 })
  expect(cuadroDe(a, 10_125, 24)).toEqual({ fase: 'entrada', n: 1 })
  expect(cuadroDe(a, 12_999, 24)).toEqual({ fase: 'entrada', n: 23 })
  expect(cuadroDe(a, 13_000, 24)).toEqual({ fase: 'trabajo', n: 0 })
  expect(cuadroDe(a, 15_875, 24)).toEqual({ fase: 'trabajo', n: 23 })
  expect(cuadroDe(a, 16_000, 24)).toEqual({ fase: 'trabajo', n: 0 })
  // With 12, as before.
  expect(cuadroDe(a, 10_250, 12)).toEqual({ fase: 'entrada', n: 1 })
})

test('cuadroDe con soloClaves: a 24 cuadros da solo cuadros pares', () => {
  const a = { startedAt: 0 }
  for (let ms = 0; ms < 12_000; ms += 125) expect(cuadroDe(a, ms, 24, true).n % 2).toBe(0)
  expect(cuadroDe(a, 125, 24, true)).toEqual({ fase: 'entrada', n: 0 })
  expect(cuadroDe(a, 250, 24, true)).toEqual({ fase: 'entrada', n: 2 })
  // A 12-frame scene ignores it.
  expect(cuadroDe(a, 250, 12, true)).toEqual({ fase: 'entrada', n: 1 })
})

test('el parpadeo dura 250 ms con 12 y con 24 cuadros', () => {
  expect(Array.from({ length: 12 }, (_, n) => n).filter(n => parpadeaEn(n, 12))).toEqual([11])
  expect(Array.from({ length: 24 }, (_, n) => n).filter(n => parpadeaEn(n, 24))).toEqual([22, 23])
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
  expect(clave(entrada, 0)?.join('')).toBe('.'.repeat(72))
  // At key frame 1 he is 7 columns short of his place: only his rightmost columns show, on the left.
  expect(clave(entrada, 1)?.every(f => f.slice(2) === '.......')).toBe(true)
  expect(clave(entrada, 7)).not.toEqual(clave(entrada, 0))
})

test('el blade runner trabaja bajo la lluvia y su aguja pasa de verde a rojo', () => {
  const trabajo = ESCENAS['cyber-blade-runner']?.trabajo ?? []
  expect(clave(trabajo, 0)?.[5]?.[8]).toBe('g')
  expect(clave(trabajo, 6)?.[4]?.[8]).toBe('r')
  // The rain: a drop above his head in the first frame.
  expect(clave(trabajo, 0)?.[0]?.[1]).toBe('N')
})
