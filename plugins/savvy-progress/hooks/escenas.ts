// The scenes engine («Cuadrilla en escena», fork only): each crew costume enters with a twelve-frame
// animation when its agent starts and then repeats a twelve-frame work scene. The frames are built
// once, when the module loads, by the functions of the approved mock-up (docs/diseno/cuadrilla-en-escena.html,
// v4), ported without drawing changes. A grid is 9 × 8: the costume's six rows and two of legs.
// «Cuadrilla fluida»: a costume with in-between frames (intermedios-*.ts) plays 24 frames a phase, the
// twelve approved key frames on the even ones (D21), in the same 3 s.

// A finished frame: 8 rows of 9 letters; `.` is transparent.
export type Grid = string[]
export type Escena = { entrada: Grid[]; trabajo: Grid[] }
// The costume the scene functions draw from: its rows and its four-frame work cycle.
export type Traje = { rows: string[]; frames?: [x: number, y: number, ch: string][][] }
// A grid being drawn, one letter per cell.
export type Rejilla = string[][]
export type Px = [x: number, y: number, ch: string]
// What a scene function makes: twelve grids from a costume.
export type Animacion = (s: Traje) => Rejilla[]
// The in-between frame after key frame i (to the next one: in the entry, key 11 leads to the work
// scene's key 0; in the work scene, back to its own key 0). null repeats key frame i.
export type Medio = (s: Traje, i: number) => Rejilla | null
export type Intermedios = { entrada: Medio; trabajo: Medio }

export const W = 9
export const H = 8
// Frames in an entry and in a work scene: 12 of FRAME_MS (250 ms) make 3 s.
export const CUADROS_POR_ESCENA = 12
const LEGS = '.c.c.c.c.'
const LIFTED = ['...c...c.', '.c...c...']

export const vacio = (): Rejilla => Array.from({ length: H }, () => Array<string>(W).fill('.'))

// The costume at work-cycle frame k, its legs lifted in turn (kp) when it walks.
export function cuadro(s: Traje, k = 0, camina = false, kp = k): Rejilla {
  const g = s.rows.map(r => r.split(''))
  g.push(LEGS.split(''))
  g.push((camina ? (LIFTED[kp % 2] ?? LEGS) : LEGS).split(''))
  for (const [x, y, ch] of s.frames?.[k % 4] ?? []) {
    const row = g[y]
    if (row && x < W) row[x] = ch
  }
  return g
}
export const base = (s: Traje): Rejilla => cuadro(s, 0)
export const k = (s: Traje, n: number, camina = false, kp = n): Rejilla => cuadro(s, n, camina, kp)

export function mover(g: Rejilla, dx: number, dy: number): Rejilla {
  const o = vacio()
  g.forEach((f, y) =>
    f.forEach((ch, x) => {
      const X = x + dx
      const Y = y + dy
      if (ch !== '.' && X >= 0 && X < W && Y >= 0 && Y < H) (o[Y] as string[])[X] = ch
    }),
  )
  return o
}
export const filtrar = (g: Rejilla, fn: (x: number, y: number, ch: string) => boolean): Rejilla =>
  g.map((f, y) => f.map((ch, x) => (ch !== '.' && fn(x, y, ch) ? ch : '.')))
export const teñir = (g: Rejilla, c: string, fn: (x: number, y: number, ch: string) => boolean = () => true): Rejilla =>
  g.map((f, y) => f.map((ch, x) => (ch !== '.' && fn(x, y, ch) ? c : ch)))
export function poner(g: Rejilla, px: Px[]): Rejilla {
  const o = g.map(f => f.slice())
  for (const [x, y, ch] of px) if (x >= 0 && x < W && y >= 0 && y < H) (o[y] as string[])[x] = ch
  return o
}
export const encima = (a: Rejilla, b: Rejilla): Rejilla => a.map((f, y) => f.map((ch, x) => (b[y]?.[x] !== '.' ? (b[y]?.[x] ?? ch) : ch)))
export const hash = (x: number, y: number, s: number): number =>
  (((x + 1) * 73856093) ^ ((y + 1) * 19349663) ^ ((s + 1) * 83492791)) >>> 0
export const disolver = (g: Rejilla, p: number, semilla = 1): Rejilla => filtrar(g, (x, y) => (hash(x, y, semilla) % 100) / 100 < p)
export function contorno(g: Rejilla, c: string): Rejilla {
  const vecinos: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  return g.map((f, y) =>
    f.map((ch, x) => (ch === '.' ? '.' : vecinos.some(([a, b]) => (g[y + b]?.[x + a] ?? '.') === '.') ? c : '.')),
  )
}
export const polvo = (g: Rejilla): Rejilla => poner(g, [[0, 7, 'W'], [8, 7, 'W'], [0, 6, 'W'], [8, 6, 'W']])
export const D12 = (fn: (i: number) => Rejilla): Rejilla[] => Array.from({ length: CUADROS_POR_ESCENA }, (_, i) => fn(i))
export const estela = (g: Rejilla, copias: [dx: number, color: string][]): Rejilla =>
  copias.reduce((acc, [dx, col]) => encima(acc, teñir(mover(g, dx, 0), col)), vacio())
export const lluvia = (i: number): Px[] =>
  ([[1, (i * 2) % 8], [4, (i * 2 + 3) % 8], [7, (i * 2 + 6) % 8]] as [number, number][]).map(([x, y]) => [x, y, 'N'])
// The eyes (the dark pixels of row 3) moved d pixels sideways.
export function mirar(g: Rejilla, d: number): Rejilla {
  const o = g.map(f => f.slice())
  const fila = g[3] ?? []
  const ojos = o[3] as string[]
  const xs: number[] = []
  for (let x = 1; x < 8; x++) if (fila[x] === 'k') xs.push(x)
  for (const x of xs) ojos[x] = 'c'
  for (const x of xs) if (x + d >= 1 && x + d <= 7) ojos[x + d] = 'k'
  return o
}

// A blink, as the mock-up draws it: both eyes turn to body for a frame.
export const parpadear = (g: Grid): Grid => g.map((f, y) => (y === 3 ? `${f.slice(0, 2)}c${f.slice(3, 6)}c${f.slice(7)}` : f))

// The 24 frames of a phase: key frame i on frame 2i and its in-between (or key i again) on 2i + 1.
export const intercalar = (claves: Rejilla[], medio: (i: number) => Rejilla | null): Rejilla[] =>
  claves.flatMap((g, i) => [g, medio(i) ?? g])
// Key frame i of a phase, with 12 frames or with 24.
export const clave = <T>(cuadros: T[], i: number): T | undefined => cuadros[cuadros.length > CUADROS_POR_ESCENA ? i * 2 : i]

const texto = (g: Rejilla): Grid => g.map(f => f.join(''))

// Builds the scenes of the costumes in `costumes` that have both an entry and a work scene. A costume
// in `intermedios` gets 24 frames a phase; any other, the 12 key frames, as before.
export const armarEscenas = (
  costumes: Record<string, Traje>,
  entradas: Record<string, Animacion>,
  trabajo: Record<string, Animacion>,
  intermedios: Record<string, Intermedios> = {},
): Record<string, Escena> => {
  const out: Record<string, Escena> = {}
  for (const [id, entrada] of Object.entries(entradas)) {
    const s = costumes[id]
    const t = trabajo[id]
    if (!s || !t) continue
    const medios = intermedios[id]
    const e = entrada(s)
    const w = t(s)
    out[id] = medios
      ? { entrada: intercalar(e, i => medios.entrada(s, i)).map(texto), trabajo: intercalar(w, i => medios.trabajo(s, i)).map(texto) }
      : { entrada: e.map(texto), trabajo: w.map(texto) }
  }
  return out
}

// Which frame of its scene an agent shows `ms` into the clock: the entry for its first three
// seconds, then the work scene round and round. The redraw and the blit both ask here, so they agree.
// A phase lasts ESCENA_MS whatever its frames: 250 ms a frame with 12, 125 ms with 24. `soloClaves`
// keeps a 24-frame scene on its key frames (the even ones): 4 a second, for a crowded panel.
export type Cuadro = { fase: 'entrada' | 'trabajo'; n: number }
export const FRAME_MS = 250
export const ESCENA_MS = CUADROS_POR_ESCENA * FRAME_MS
export const cuadroDe = (a: { startedAt: number }, ms: number, cuadros = CUADROS_POR_ESCENA, soloClaves = false): Cuadro => {
  let n = Math.floor((Math.max(0, ms - a.startedAt) * cuadros) / ESCENA_MS)
  if (soloClaves && cuadros > CUADROS_POR_ESCENA) n -= n % 2
  return n < cuadros ? { fase: 'entrada', n } : { fase: 'trabajo', n: (n - cuadros) % cuadros }
}

// Whether work-scene frame n blinks: the last 250 ms of the scene, the last frame of 12 or the last two of 24.
export const parpadeaEn = (n: number, cuadros = CUADROS_POR_ESCENA): boolean =>
  n >= cuadros - cuadros / CUADROS_POR_ESCENA
