import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { AgentRun, Flow, Panel, Phase, PlannedTask } from '../types'
import { DEFAULT_COLOR, fade, mirror, paint, textCells, toCells } from './raster'
import type { Cells, Shift } from './raster'
import { armarEscenas, cuadroDe, FRAME_MS, parpadear, parpadeaEn } from './escenas'
import type { Cuadro, Escena } from './escenas'
import { ENTRADAS_CLASICO, TRABAJO_CLASICO } from './escenas-clasico'
import { ENTRADAS_CYBER, TRABAJO_CYBER } from './escenas-cyber'
import { INTERMEDIOS_CLASICO } from './intermedios-clasico'
import { INTERMEDIOS_CYBER } from './intermedios-cyber'

const flow = atom({ plugin: 'savvy-progress', key: 'flow' } as const, null)
const agents = atom({ plugin: 'savvy-progress', key: 'agents' } as const, [])
const panel = atom({ plugin: 'savvy-progress', key: 'panel' } as const, {
  isCompact: false,
  isDoneCollapsed: false,
  autoOpenedFor: '',
})
const now = atom({ plugin: 'savvy-progress', key: 'now' } as const, 0)

const TOOL = 'mcp__savvy-progress__progress'
const STEP_TOOL = 'mcp__savvy-progress__step'
// Added to the end of each savvy worker's brief. Their system prompt words step
// reporting as a condition ("if the step tool appears among your tools") and they
// skip it even with the tool listed; the same request in the brief is followed.
const STEP_BRIEF = `

Progress reporting: before any other work, call \`${STEP_TOOL}\` with \`total\` (your plan in 3-8 steps) and \`done: 0\`; call it again with \`done\` and a few-word \`note\` as each step finishes. It only draws a progress bar.`
// The same request for an agent that is not a savvy worker, under `reportSteps: any`:
// its tools may be a list that leaves the step tool out, so it is asked conditionally.
const STEP_BRIEF_ANY = `

Progress reporting: if \`${STEP_TOOL}\` is among your tools, call it before other work with \`total\` (your plan in 3-8 steps) and \`done: 0\`, then again with \`done\` and a few-word \`note\` as each step finishes. It only draws a progress bar.`
const PANE = 'savvy-agents'
// The width the panel asks for when docked beside a fullscreen transcript: a row
// crab, its lines and the stats beside the bar. A request; a width the person set wins.
const DOCK_COLUMNS = 56
const PHASES: readonly Phase[] = ['plan', 'design', 'delegate', 'review', 'close']
const TIERS: readonly string[] = ['fable', 'heavy', 'careful', 'medium', 'light']
// The tools' schemas are advice to the model, not a check: what a call may ask
// the band and the panel to draw is bounded here.
const MAX_TASKS = 200
const MAX_AFTER = 20
const MAX_TITLE = 120
const ACCENT = '#8f8cf4'
const DONE = '#5fbf8f'
// The cyberpunk style's accents (D1): neon pink while working, cyan once finished.
const NEON = '#ff2e88'
const NEON_DONE = '#00e5ff'
const ACCENT_CLASSIC = ACCENT
const DONE_CLASSIC = DONE
const accentOf = (f: { isFinished: boolean }): string =>
  estilo === 'cyberpunk' ? (f.isFinished ? NEON_DONE : NEON) : f.isFinished ? DONE_CLASSIC : ACCENT_CLASSIC

type ProgressInput = {
  title?: string
  total?: number
  done?: number
  phase?: Phase
  finished?: boolean
  tasks?: { title?: string; tier?: string; after?: number[] }[]
}

// ---------------------------------------------------------------------------
// Language: the `language` option, else Claude Code's `language` setting, else the
// process locale; English when nothing says Hebrew or Russian.

type Lang = 'en' | 'ru' | 'he' | 'es'

const STRINGS = {
  en: {
    pane: 'Agents',
    cost: 'Cost',
    tokens: 'Tokens',
    time: 'Time',
    collapse: 'Collapse',
    expand: 'Expand',
    running: 'Running',
    finished: 'Finished',
    planned: 'Planned',
    empty: 'No subagents yet.',
    round: 'round',
    failed: 'error',
    after: 'after',
    tokensWord: 'tokens',
    agentsCount: 'agents',
    isRunning: 'running',
    isFinished: 'finished',
    isPlanned: 'planned',
    opened: 'Agents panel opened.',
    closed: 'Agents panel closed.',
    done: 'Done',
    plan: 'Plan',
    design: 'Design',
    tasks: 'Tasks',
    review: 'Review',
    busy: 'running',
    ctx: 'ctx',
    tier: { light: 'light', medium: 'medium', careful: 'careful', heavy: 'heavy', fable: 'fable', other: 'other' },
    effort: { low: 'low', medium: 'medium', high: 'high', xhigh: 'xhigh', max: 'max' },
  },
  es: {
    pane: 'Agentes',
    cost: 'Costo',
    tokens: 'Tokens',
    time: 'Tiempo',
    collapse: 'Contraer',
    expand: 'Expandir',
    running: 'En curso',
    finished: 'Terminados',
    planned: 'Planeados',
    empty: 'Aún no hay subagentes.',
    round: 'ronda',
    failed: 'error',
    after: 'después de',
    tokensWord: 'tokens',
    agentsCount: 'agentes',
    isRunning: 'en curso',
    isFinished: 'terminado',
    isPlanned: 'planeado',
    opened: 'Panel de agentes abierto.',
    closed: 'Panel de agentes cerrado.',
    done: 'Listo',
    plan: 'Plan',
    design: 'Diseño',
    tasks: 'Tareas',
    review: 'Revisión',
    busy: 'en curso',
    ctx: 'ctx',
    tier: { light: 'light', medium: 'medium', careful: 'careful', heavy: 'heavy', fable: 'fable', other: 'otro' },
    effort: { low: 'low', medium: 'medium', high: 'high', xhigh: 'xhigh', max: 'max' },
  },
  ru: {
    pane: 'Агенты',
    cost: 'Стоимость',
    tokens: 'Токены',
    time: 'Время',
    collapse: 'Свернуть',
    expand: 'Развернуть',
    running: 'Работают',
    finished: 'Завершены',
    planned: 'Запланированы',
    empty: 'Субагентов пока нет.',
    round: 'раунд',
    failed: 'ошибка',
    after: 'после',
    tokensWord: 'токенов',
    agentsCount: 'агентов',
    isRunning: 'работает',
    isFinished: 'завершён',
    isPlanned: 'запланирована',
    opened: 'Панель агентов открыта.',
    closed: 'Панель агентов закрыта.',
    done: 'Готово',
    plan: 'План',
    design: 'Дизайн',
    tasks: 'Задачи',
    review: 'Ревью',
    busy: 'в работе',
    ctx: 'ctx',
    tier: { light: 'light', medium: 'medium', careful: 'careful', heavy: 'heavy', fable: 'fable', other: 'other' },
    effort: { low: 'low', medium: 'medium', high: 'high', xhigh: 'xhigh', max: 'max' },
  },
  he: {
    pane: 'סוכנים',
    cost: 'עלות',
    tokens: 'טוקנים',
    time: 'זמן',
    collapse: 'כיווץ',
    expand: 'הרחבה',
    running: 'פועלים',
    finished: 'הסתיימו',
    planned: 'מתוכננים',
    empty: 'עדיין אין סוכנים.',
    round: 'סבב',
    failed: 'שגיאה',
    after: 'אחרי',
    tokensWord: 'טוקנים',
    agentsCount: 'סוכנים',
    isRunning: 'פועל',
    isFinished: 'הסתיים',
    isPlanned: 'מתוכנן',
    opened: 'חלונית הסוכנים נפתחה.',
    closed: 'חלונית הסוכנים נסגרה.',
    done: 'הושלם',
    plan: 'תכנון',
    design: 'עיצוב',
    tasks: 'משימות',
    review: 'בדיקה',
    busy: 'בעבודה',
    ctx: 'הקשר',
    tier: { light: 'קל', medium: 'בינוני', careful: 'זהיר', heavy: 'כבד', fable: 'פייבל', other: 'אחר' },
    effort: { low: 'נמוך', medium: 'בינוני', high: 'גבוה', xhigh: 'גבוה מאוד', max: 'מקסימלי' },
  },
} as const

// Module scope is fine here: session.start sets it again on every (re)load.
let lang: Lang = 'en'
const tr = () => STRINGS[lang]

// Hebrew draws every row mirrored: crab and title on the right, numbers on the left.
const isRtl = () => lang === 'he'

// Tier and effort words as shown; anything unknown shows as it came.
const tierWord = (tier: string): string => (tr().tier as Record<string, string>)[tier] ?? tier
const effortWord = (effort: string): string => (tr().effort as Record<string, string>)[effort] ?? effort

const isRussian = (v: unknown): boolean => typeof v === 'string' && /^(ru|russian|рус)/i.test(v.trim())
const isHebrew = (v: unknown): boolean => typeof v === 'string' && /^(he|iw|hebrew|עברית)/i.test(v.trim())
const isSpanish = (v: unknown): boolean => typeof v === 'string' && /^(es|spanish|español|espanol)/i.test(v.trim())
const langOf = (v: unknown): Lang => (isHebrew(v) ? 'he' : isRussian(v) ? 'ru' : isSpanish(v) ? 'es' : 'en')

async function detectLang($: EngineInterface, option: unknown): Promise<Lang> {
  if (option === 'en' || option === 'ru' || option === 'he' || option === 'es') return option
  try {
    const settings = (await $.settings.read()) as Record<string, unknown>
    if (typeof settings.language === 'string' && settings.language.trim()) return langOf(settings.language)
  } catch {
    // No settings: fall through to the locale.
  }
  const locale = (await $.env.get('LC_ALL')) || (await $.env.get('LC_MESSAGES')) || (await $.env.get('LANG'))
  return langOf(locale)
}

const blank = (): Flow => ({
  title: 'savvy-flow',
  total: 0,
  done: 0,
  running: 0,
  phase: 'plan',
  isFinished: false,
  tasks: [],
})

const isNewFlow = (prev: Flow | null, input: ProgressInput): boolean =>
  !prev || prev.isFinished || (input.title !== undefined && clip(input.title.trim(), MAX_TITLE) !== prev.title)

// Only a known tier is kept: the name is later a key into the tier tables.
const tierName = (v: string): string => {
  const t = v.replace(/^savvy-/, '').trim().toLowerCase()
  return TIERS.includes(t) ? t : ''
}

const cleanTasks = (tasks: ProgressInput['tasks']): PlannedTask[] | undefined =>
  tasks
    ?.filter(t => t.title?.trim())
    .slice(0, MAX_TASKS)
    .map(t => ({
      title: (t.title ?? '').trim(),
      tier: tierName(t.tier ?? ''),
      after: (t.after ?? []).filter(n => Number.isInteger(n) && n > 0).slice(0, MAX_AFTER),
    }))

const merge = (prev: Flow | null, input: ProgressInput): Flow => {
  // A new title means a new flow: never carry counters over from an earlier one.
  const base = isNewFlow(prev, input) || !prev ? blank() : { ...blank(), ...prev }
  const tasks = cleanTasks(input.tasks) ?? base.tasks
  const total = Math.min(MAX_TASKS, Math.max(0, Math.round(input.total ?? (input.tasks ? tasks.length : base.total))))
  const done = Math.min(total || Infinity, Math.max(0, Math.round(input.done ?? base.done)))
  const phase = input.phase && PHASES.includes(input.phase) ? input.phase : base.phase
  return {
    ...base,
    title: clip(input.title?.trim() || base.title, MAX_TITLE),
    total,
    done,
    phase: input.finished ? 'close' : phase,
    isFinished: input.finished === true,
    tasks,
  }
}

const label = (f: Flow): string => {
  const s = tr()
  if (f.isFinished) return s.done
  if (f.phase === 'plan') return s.plan
  if (f.phase === 'design') return s.design
  const count = f.total ? `${f.done}/${f.total}` : `${f.running} ${s.busy}`
  return `${f.phase === 'review' ? s.review : s.tasks} ${count}`
}

const ratio = (f: Flow): number => (f.isFinished ? 1 : f.total ? f.done / f.total : 0)

// The running batch of agents: the last stretch in which, from one agent's start on, some
// agent was always running. Agents launched together, or one after another while others
// work, are one batch; it ends when all of them are done.
const currentBatch = (list: AgentRun[]): AgentRun[] => {
  let batch: AgentRun[] = []
  let end = -Infinity
  for (const a of [...list].sort((x, y) => x.startedAt - y.startedAt)) {
    if (a.startedAt > end) batch = []
    batch.push(a)
    end = Math.max(end, a.status === 'running' ? Infinity : (a.endedAt ?? a.startedAt))
  }
  return batch
}

// The band for a batch with no savvy flow (the `band: any` option): the batch as a flow
// delegating its tasks, done out of total.
const batchFlow = (batch: AgentRun[], title: string): Flow => ({
  title,
  total: batch.length,
  done: batch.filter(a => a.status !== 'running').length,
  running: batch.filter(a => a.status === 'running').length,
  phase: 'delegate',
  isFinished: false,
  tasks: [],
})

// Deterministic noise so the dither does not shimmer between redraws.
const noise = (x: number, y: number): number => {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return s - Math.floor(s)
}

// The whole row is one SVG: the desktop wraps sibling elements onto new lines,
// so title, bar, percent and the crab live in one drawing; only the count and
// the dismiss are Buttons beside it.
const H = 22
const BAR_H = 16
const CRAB_W = 26
// The crab's drawing grid is 30 units wide, props included.
const CRAB_BOX = 30
const CELL = 3
const FONT = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',sans-serif"

const xml = (s: string): string =>
  s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c)

const clip = (s: string, max: number): string => (s.length > max ? s.slice(0, Math.max(1, max - 1)) + '…' : s)

// CJK, fullwidth forms and emoji advance about 1em; at 0.56em a Chinese title was sized at half its width and the bar drew over it.
// 中日韩文字、全角标点和 emoji 约占 1em；按 0.56em 算时中文标题宽度被低估近一半，进度条会压到标题上。
const WIDE =
  /[\u1100-\u115F\u2E80-\u303E\u3041-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA960-\uA97F\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF01-\uFF60\uFFE0-\uFFE6\u{1F300}-\u{1FAFF}\u{20000}-\u{3FFFD}]/u

// Rough advance of system UI text, in em; good enough to size the title's slot.
const charEm = (ch: string): number =>
  WIDE.test(ch) ? 1 : /[\s.,:;'|!il1()[\]]/.test(ch) ? 0.3 : /[A-ZА-ЯЁmwшщжюМШЩЖЮ@%]/.test(ch) ? 0.72 : 0.56

const textWidth = (s: string, size: number): number => [...s].reduce((w, ch) => w + charEm(ch) * size, 0)

// Cuts `s` to fit `maxW` pixels, with an ellipsis when it had to cut.
const fitText = (s: string, size: number, maxW: number): string => {
  if (textWidth(s, size) <= maxW) return s
  let out = ''
  for (const ch of s) {
    if (textWidth(out + ch + '…', size) > maxW) break
    out += ch
  }
  return out + '…'
}

const rowSvg = (f: Flow, W: number, isWorking: boolean): string => {
  // The title takes what it needs, up to 40% of the row; the bar takes the rest.
  const title = fitText(f.title, 13, Math.max(60, W * 0.4))
  const BAR_X = Math.round(16 + textWidth(title, 13) + 12)
  const BAR_W = Math.max(60, W - BAR_X - 46 - CRAB_W)
  const color = accentOf(f)
  const y0 = (H - BAR_H) / 2
  const fillW = Math.round(BAR_W * ratio(f))
  const runW = f.total ? Math.round((BAR_W * Math.min(f.total, f.done + f.running)) / f.total) : 0
  const dots: string[] = []
  // Positions are worked out left to right; right to left mirrors each box
  // inside the bar (`bx`) and across the row (`rx`). Text is never mirrored.
  const rtl = isRtl()
  const bx = (x: number, w: number): number => (rtl ? BAR_W - x - w : x)
  const rx = (x: number, w: number): number => (rtl ? W - x - w : x)

  // Dithered fill: sparse at the start, dense toward the head.
  const cols = Math.floor(fillW / CELL)
  const rows = Math.floor(BAR_H / CELL)
  for (let c = 0; c < cols; c++) {
    const density = 0.35 + 0.6 * Math.pow(c / Math.max(1, cols), 1.2)
    for (let r = 0; r < rows; r++) {
      if (noise(c, r) < density) dots.push(`<rect class="t${Math.floor(noise(r, c) * 4)}" x="${bx(c * CELL + 1, 2)}" y="${r * CELL + 1}" width="2" height="2"/>`)
    }
  }
  // Handed to workers, not yet accepted: a faint second layer.
  const faint: string[] = []
  for (let c = cols; c < Math.floor(runW / CELL); c++) {
    for (let r = 0; r < rows; r++) {
      if (noise(c + 7, r + 3) < 0.2) faint.push(`<rect class="t${Math.floor(noise(r + 5, c) * 4)}" x="${bx(c * CELL + 1, 1.7)}" y="${r * CELL + 1}" width="1.7" height="1.7"/>`)
    }
  }

  const ticks: string[] = []
  for (let i = 1; i < f.total; i++) {
    const x = Math.round((BAR_W * i) / f.total)
    if (x > fillW + 4) ticks.push(`<rect x="${bx(x, 1.5)}" y="${BAR_H / 2 - 4}" width="1.5" height="8" rx="0.75"/>`)
  }

  const text = label(f)
  const pillW = Math.round(18 + text.length * 6.6)
  const pillX = bx(Math.max(0, Math.min(BAR_W - pillW, fillW - pillW)), pillW)
  const percent = `${Math.round(ratio(f) * 100)}%`
  // `direction="rtl"` puts Hebrew words and numbers in reading order; `start` is then the right edge.
  const titleAt = rtl ? `x="${W - 16}" direction="rtl" text-anchor="start"` : 'x="16"'
  const percentAt = rtl ? `x="${CRAB_W + 6}" y="${H / 2 + 4.5}"` : `x="${W - CRAB_W - 6}" y="${H / 2 + 4.5}" text-anchor="end"`
  const crabW = CRAB_BOX * 0.8

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<style>
.t{fill:#1f1f1f}.m{fill:#8a8a8a}.k{fill:#e4e4e2}.tk{fill:#b4b4b0}
@media (prefers-color-scheme: dark){.t{fill:#ececec}.m{fill:#9a9a9a}.k{fill:#2c2c2c}.tk{fill:#5a5a5a}}
/* Pixels twinkle in four out-of-phase groups; a finished bar settles to a slow glow. */
.t0,.t1,.t2,.t3{animation:tw ${f.isFinished ? 3.2 : 2.2}s ease-in-out infinite}
.t1{animation-duration:${f.isFinished ? 3.8 : 2.8}s;animation-delay:-.7s}.t2{animation-duration:${f.isFinished ? 4.4 : 1.9}s;animation-delay:-1.3s}.t3{animation-duration:${f.isFinished ? 3.5 : 3.3}s;animation-delay:-.4s}
@keyframes tw{0%,100%{opacity:1}50%{opacity:${f.isFinished ? 0.8 : 0.3}}}
@media (prefers-reduced-motion: reduce){.t0,.t1,.t2,.t3{animation:none}}
</style>
<defs><clipPath id="c"><rect x="0" y="0" width="${BAR_W}" height="${BAR_H}" rx="${BAR_H / 2}"/></clipPath></defs>
<circle cx="${rtl ? W - 5 : 5}" cy="${H / 2}" r="4" fill="${color}"/>
<text class="t" ${titleAt} y="${H / 2 + 4.5}" font-family="${FONT}" font-size="13" font-weight="500">${xml(title)}</text>
<g transform="translate(${rx(BAR_X, BAR_W)},${y0})">
<rect class="k" width="${BAR_W}" height="${BAR_H}" rx="${BAR_H / 2}"/>
<g clip-path="url(#c)">
<g fill="${color}">${dots.join('')}</g>
<g fill="${color}" opacity="0.45">${faint.join('')}</g>
<g class="tk">${ticks.join('')}</g>
</g>
<rect x="${pillX}" width="${pillW}" height="${BAR_H}" rx="${BAR_H / 2}" fill="${color}"/>
<text x="${pillX + pillW / 2}" y="${BAR_H / 2 + 4}" text-anchor="middle"${rtl ? ' direction="rtl"' : ''} font-family="${FONT}" font-size="11" font-weight="600" fill="#ffffff">${xml(text)}</text>
</g>
<text class="m" ${percentAt} font-family="${FONT}" font-size="12.5" font-variant-numeric="tabular-nums">${percent}</text>
${CRAB_CSS}${crab(rx(W - CRAB_W + 1, crabW), 0, bandMascot ? mascotOf() : 'other', false, isWorking, 0.8, rtl)}
</svg>`
}

// The terminal band as the desktop's, in one Raster row: a sparkle, then a dark track
// with a tick at each task boundary, the filled part a pill with the label on it, its
// ends rounded by half blocks. Colors as 0xRRGGBB.
const hex = (c: string): number => parseInt(c.replace('#', ''), 16)
const BAND_TRACK = 0x2c2c34
const BAND_TICK = 0x5a5a68
const BAND_TEXT = 0xffffff
const SPARKLES = ['⠁⡀⠄⠂', '⠂⠁⡀⠄']

const NEON_TRACK = 0x1a1024
const NEON_TICK = 0x5a2a4a
const RAIN = [0x00e5ff, 0x0a7f96]

const bandTrackCells = (f: Flow, width: number, tick: number): Cells => {
  const accent = hex(accentOf(f))
  const isNeon = estilo === 'cyberpunk'
  const trackColor = isNeon ? NEON_TRACK : BAND_TRACK
  const tickColor = isNeon ? NEON_TICK : BAND_TICK
  const cells: [number, number, number][] = []
  const put = (s: string, fg: number, bg = DEFAULT_COLOR) => {
    for (const ch of s) cells.push([ch.codePointAt(0) ?? 0x20, fg, bg])
  }
  put(SPARKLES[tick % 2] ?? '', accent)
  put(' ', accent)
  const w = Math.max(4, width - cells.length)
  const text = ` ${label(f)} `
  const filled = Math.min(w, Math.max(text.length + 2, Math.round(w * ratio(f))))
  const ticks = new Set(Array.from({ length: Math.max(0, f.total - 1) }, (_, i) => Math.round((w * (i + 1)) / f.total)))
  for (let x = 0; x < w; x++) {
    if (x === 0) put('▐', accent)
    else if (x < filled - 1) put(text[x - 1] ?? ' ', BAND_TEXT, accent)
    else if (x === filled - 1) put('▌', accent, trackColor)
    else if (ticks.has(x)) put('│', tickColor, trackColor)
    // Rain: two of every five cells carry a falling braille dot, a row a second.
    else if (isNeon && (x * 7) % 5 < 2) put(String.fromCodePoint(0x2800 + (BRAILLE_BIT[x & 1]?.[(tick + x * 3) % 4] ?? 0)), RAIN[x % 2] ?? 0x00e5ff, trackColor)
    else put(' ', tickColor, trackColor)
  }
  return textCells(cells, cells.length)
}

// The band's spinner: two braille cells, a 4 × 4 field of dots. A snake of four dots runs
// round its edge, a step a frame (FRAME_MS); standing, the whole edge is lit, faded.
const SPIN_PATH: [x: number, y: number][] = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1]]
const SPIN_LEN = 4
// Braille dot bits by column and row within a cell (dots 1-8).
const BRAILLE_BIT = [
  [0x01, 0x02, 0x04, 0x40],
  [0x08, 0x10, 0x20, 0x80],
]
const BAND_SPIN_KEY = 'band-spin'
// The band's mascot (D10): at the end of the band, three rows tall (D11), while agents work. The wizard in the
// classic style (D9), the servo skull in cyberpunk (D5). The `bandMascot` option turns it off.
const BAND_MASCOT_KEY = 'band-mascot'
const MASCOT_MIN_COLUMNS = 60
let bandMascot = false
// Whether the terminal band last drew the mascot: the clock repaints it only then.
let mascotShown = false
const mascotOf = (): string => (estilo === 'cyberpunk' ? 'cyber-calavera' : 'savvy-mago')
// In the terminal the band's mascot is drawn by hand at four pixels tall, two rows (D11: JD found the 9 × 8
// skull too big, then the 7 × 6 one; two rows it is). Halving a sprite would blur it, so these are new
// drawings. The desktop keeps the full crab size.
const BAND_MASCOT = { columns: 9, rows: 2 }
type MascotMini = { rows: string[]; frames: [x: number, y: number, ch: string][][]; palette: Record<string, string> }
// The servo skull's hover cycle, one FRAME_LOOP (twelve frames, 3 s): the fins flap between the two
// rows every half second, so the motion shows at this size; the optic glints, the fins flash cyan (a
// thrust), the teeth click shut and the optic dims (a blink).
// A function, as mascotMini below: FRAME_LOOP is declared further down the module.
const skullFrames = (): [x: number, y: number, ch: string][][] => Array.from({ length: FRAME_LOOP }, (_, k) => {
  const isUp = Math.floor(k / 2) % 2 === 1
  const fin = k === 6 || k === 7 ? 'n' : 's'
  const out: [number, number, string][] = isUp ? [[0, 2, '.'], [8, 2, '.'], [0, 1, fin], [8, 1, fin]] : [[0, 2, fin], [8, 2, fin]]
  if (k === 3 || k === 4) out.push([5, 1, 'w'])
  if (k === 8) out.push([3, 3, 'h'], [5, 3, 'h'])
  if (k === 10 || k === 11) out.push([5, 1, 'R'], [6, 1, 'R'])
  return out
})
// A function, not a constant: the palettes it uses are declared further down the module.
const mascotMini = (): Record<Estilo, MascotMini> => ({
  // The wizard: starred hat, staff with an orb; the orb glows, the star twinkles and it steps.
  clasico: {
    palette: { c: CLAY, k: INK, p: '#B382FF', Z: '#F5C542', y: '#F5C542', L: '#DBFF69', d: '#7A4A26', w: '#F8F6F1' },
    rows: ['...pZp...', '.Lppppp..', '.dckckc..', '.d.c.c...'],
    frames: [[], [[1, 1, 'Z']], [[1, 1, 'w'], [4, 0, 'y'], [3, 3, '.'], [4, 3, 'c']], [[1, 1, 'Z'], [5, 3, '.'], [6, 3, 'c']]],
  },
  // The servo skull: a rounded cranium, a dark socket and the red optic, the nose, the teeth, and a
  // stabilizer fin each side. It hovers: see skullFrames.
  cyberpunk: {
    palette: { ...CYBER_PALETTE, h: '#E8E2CF', R: '#8C1C1C' },
    rows: ['..hhhhh..', '.hkkhrrh.', 'shhhkhhhs', '..hkhkh..'],
    frames: skullFrames(),
  },
})
// The band mascot's cells for a frame, in a style (the current one by default). Exported for the tests:
// the test engine applies a blit to what it mounted without going through the `ui.blit` hook, so the
// animation is tested on the frames themselves.
export const mascotCells = (frame: number | null, style: Estilo = estilo): Cells => {
  const m = mascotMini()[style]
  const rows = m.rows.map(r => [...r])
  for (const [x, y, ch] of frame === null ? [] : (m.frames[frame % m.frames.length] ?? [])) {
    const row = rows[y]
    if (row && x < row.length) row[x] = ch
  }
  return toCells(paint(f => stamp(f, 0, 0, rows.map(r => r.join('')), m.palette), BAND_MASCOT.columns, BAND_MASCOT.rows * 2))
}
// The band's own id, as its render hook last saw it: what a blit names to repaint the spinner.
let bandRequestId = ''

const spinnerCells = (step: number | null): Cells => {
  const lit = step === null ? SPIN_PATH : Array.from({ length: SPIN_LEN }, (_, i): [number, number] => SPIN_PATH[(step + i) % SPIN_PATH.length] ?? [0, 0])
  const bits = [0, 0]
  for (const [x, y] of lit) bits[x >> 1] = (bits[x >> 1] ?? 0) | (BRAILLE_BIT[x & 1]?.[y] ?? 0)
  const color = step === null ? hex('#7a4a3a') : hex(CLAY)
  return textCells(bits.map((b): [number, number, number] => [0x2800 + b, color, DEFAULT_COLOR]), 2)
}

const barText = (f: Flow, width: number): string => {
  const filled = Math.round(width * ratio(f))
  return '█'.repeat(filled) + '░'.repeat(Math.max(0, width - filled))
}

// ---------------------------------------------------------------------------
// Agents panel: every subagent of the session, plus the tasks the flow planned.

const TIER_COLOR: Record<string, string> = {
  fable: '#7F77DD',
  heavy: '#D85A30',
  careful: '#BA7517',
  medium: '#378ADD',
  light: '#1D9E75',
  other: '#888780',
}

// What each savvy tier runs on, for planned tasks that have no run yet.
const colorOf = (tier: string): string => TIER_COLOR[tier] ?? '#888780'

const TIER_MODEL: Record<string, [model: string, effort: string]> = {
  fable: ['Fable', 'high'],
  heavy: ['Opus', 'xhigh'],
  careful: ['Opus', 'high'],
  medium: ['Opus', 'medium'],
  light: ['Opus', 'low'],
}

// "Opus · xhigh", with the effort word in the panel's language; '' for an unknown tier.
const tierModel = (tier: string): string => {
  const m = TIER_MODEL[tier]
  return m ? `${m[0]} · ${effortWord(m[1])}` : ''
}

// "Opus 5.5 · low" for a run, or just the model when no effort was seen.
const runModel = (a: AgentRun): string => (a.effort ? `${modelName(a.model)} · ${effortWord(a.effort)}` : modelName(a.model))

// USD per million tokens: input, output, cache read, cache write. The first row that
// matches a model id wins, so a release sits above its family.
// The engine reports tokens, not money, so the panel's cost is an estimate. It reports
// one cache-write count with no split by lifetime; writes are priced at the 1-hour
// rate (2x input), which is what Claude Code writes on a subscription.
type Price = [input: number, output: number, cacheRead: number, cacheWrite: number]

const PRICES: [RegExp, Price][] = [
  [/(fable|mythos)-5-1/, [10, 50, 0.25, 20]],
  [/fable|mythos/, [10, 50, 1, 20]],
  [/opus-5-5/, [4, 20, 0.2, 8]],
  [/opus/, [5, 25, 0.5, 10]],
  [/sonnet-5-5/, [2, 10, 0.1, 4]],
  [/sonnet-5/, [2, 10, 0.2, 4]],
  [/sonnet/, [3, 15, 0.3, 6]],
  [/haiku-5-5/, [0.1, 0.5, 0.01, 0.2]],
  [/haiku/, [1, 5, 0.1, 2]],
]

// Haiku 5.5 is priced by prompt length: a request whose prompt (input, cache reads and
// cache writes together) is over 100,000 tokens pays these prices instead.
const HAIKU_LONG_PROMPT = 100_000
const HAIKU_LONG: Price = [0.5, 2.5, 0.05, 1]

type Usage = {
  input_tokens: number
  output_tokens: number
  cache_read_input_tokens: number
  cache_creation_input_tokens: number
}

const priceOf = (model: string, prompt: number): Price => {
  const id = model.toLowerCase()
  if (prompt > HAIKU_LONG_PROMPT && /haiku-5-5/.test(id)) return HAIKU_LONG
  return PRICES.find(([re]) => re.test(id))?.[1] ?? [4, 20, 0.2, 8]
}

// `isRequest` says the usage is one model request, which is what a prompt-length price
// is set by; a turn's sum is priced at the model's ordinary prices.
const costOf = (model: string, u: Usage, isRequest: boolean): number => {
  const prompt = isRequest ? (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) : 0
  const [i, o, r, w] = priceOf(model, prompt)
  return (
    ((u.input_tokens || 0) * i +
      (u.output_tokens || 0) * o +
      (u.cache_read_input_tokens || 0) * r +
      (u.cache_creation_input_tokens || 0) * w) /
    1e6
  )
}

// Haiku 4.5 and the Claude 3 models have a 200K window; the rest, Haiku 5.5 included, 1M.
const windowOf = (model: string): number => (/haiku-4|claude-3/i.test(model) ? 200_000 : 1_000_000)

// `savvy-careful`, or `savvy-flow:savvy-careful` when the agents ship in a plugin.
const tierOf = (type: string): string => {
  const bare = type.replace(/^[^:]*:/, '')
  const t = bare.replace(/^savvy-/, '').toLowerCase()
  return Object.hasOwn(TIER_COLOR, t) && bare.startsWith('savvy-') ? t : 'other'
}

// The `costumes` option: `type=costume` pairs, comma-separated, naming the costume (a
// tier, or `explore`) an agent type wears ahead of the rule below. A plugin prefix on
// the type (`plugin:agent`) is ignored. Module scope is fine: register sets it on every load.
let agentTiers = new Map<string, string>()
const agentTiersOf = (v: unknown): Map<string, string> =>
  new Map(
    (typeof v === 'string' ? v : '')
      .split(',')
      .map(pair => pair.split('=').map(s => s.trim()))
      .filter((kv): kv is [string, string] => kv.length === 2 && !!kv[0] && !!kv[1])
      .map(([k, c]) => [k.replace(/^[^:]*:/, ''), c.toLowerCase()]),
  )

// The tier a run reads as: the `costumes` option's for its type, its savvy tier, else the one its model and effort match
// (TIER_MODEL): Fable is fable; on another model xhigh or max is heavy, high careful,
// medium medium, low light. With no effort seen, other.
const runTier = (a: AgentRun): string => {
  const mapped = agentTiers.get(a.type.replace(/^[^:]*:/, ''))
  if (mapped && Object.hasOwn(TIER_COLOR, mapped)) return mapped
  const savvy = tierOf(a.type)
  if (savvy !== 'other') return savvy
  if (/fable|mythos/i.test(a.model)) return 'fable'
  const effort = (a.effort ?? '').toLowerCase()
  if (effort === 'xhigh' || effort === 'max') return 'heavy'
  if (effort === 'high') return 'careful'
  if (effort === 'medium') return 'medium'
  if (effort === 'low') return 'light'
  return 'other'
}

const modelName = (id: string): string => {
  const m = /(fable|mythos|opus|sonnet|haiku)-(\d+)(?:-(\d{1,2})(?!\d))?/i.exec(id)
  const [, family = '', major = '', minor] = m ?? []
  if (!family) return id.replace(/^claude-/, '').replace(/\[.*\]$/, '') || '—'
  return `${family.charAt(0).toUpperCase()}${family.slice(1).toLowerCase()} ${major}${minor ? '.' + minor : ''}`
}

const norm = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const fmtTokens = (n: number): string =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${Math.round(n)}`

const fmtCost = (usd: number): string => `$${usd < 10 ? usd.toFixed(2) : usd.toFixed(1)}`

const fmtTime = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

const elapsed = (a: AgentRun, at: number): number => (a.endedAt ?? Math.max(at, a.startedAt)) - a.startedAt

type Planned = PlannedTask & { n: number }

const plannedOf = (f: Flow | null, list: AgentRun[]): Planned[] => {
  if (!f || f.isFinished) return []
  const started = new Set(list.map(a => norm(a.description)))
  return (f.tasks ?? []).map((t, i) => ({ ...t, n: i + 1 })).filter(t => !started.has(norm(t.title)))
}

const totals = (list: AgentRun[], at: number) => {
  const cost = list.reduce((s, a) => s + a.costUsd, 0)
  const tokens = list.reduce((s, a) => s + a.tokens, 0)
  const start = Math.min(...list.map(a => a.startedAt))
  const end = Math.max(...list.map(a => a.endedAt ?? Math.max(at, a.startedAt)))
  return { cost, tokens, time: list.length ? end - start : 0 }
}

// --- desktop drawings: each row is one SVG, as the band above the prompt is.

// The pane's backdrop: a dotted grid as tall as the content laid over it; the
// row SVGs are transparent, so it shows through between their marks.
const GRID_STEP = 16
// A Text or Button row on the desktop is about 20px; the grid errs taller.
const LINE_H = 24
// The engine refuses an Svg taller than 4096px, so a long grid is stacked from
// tiles of at most this height; a multiple of GRID_STEP keeps the dots aligned.
const GRID_TILE = 4096
const gridTiles = (H: number) => Array.from({ length: Math.ceil(H / GRID_TILE) }, (_, i) => Math.min(GRID_TILE, H - i * GRID_TILE))
const gridSvg = (W: number, H: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<style>.d{fill:#d9d8d4}@media (prefers-color-scheme: dark){.d{fill:#3a3a38}}</style>
<defs><pattern id="g" width="${GRID_STEP}" height="${GRID_STEP}" patternUnits="userSpaceOnUse"><circle class="d" cx="${GRID_STEP / 2}" cy="${GRID_STEP / 2}" r="1"/></pattern></defs>
<rect width="${W}" height="${H}" fill="url(#g)"/>
</svg>`

const PANE_CSS = `<style>
.t{fill:#1f1f1f}.s{fill:#6b6b68}.m{fill:#9a9a96}.k{fill:#ecebe8}.ln{stroke:#e4e4e1}.tile{fill:#f4f3f0}
@media (prefers-color-scheme: dark){.t{fill:#ececec}.s{fill:#a8a8a4}.m{fill:#7d7d79}.k{fill:#2c2c2b}.ln{stroke:#333331}.tile{fill:#262625}}
.live{animation:p 1.6s ease-in-out infinite}@keyframes p{50%{opacity:.3}}
@media (prefers-reduced-motion: reduce){.live{animation:none}}
</style>`

// Pixel Clawd from DockCrab (Clawdy): a 24×18 crab on a 30×28 grid, one costume per tier.
// The body keeps the brand clay; the tier's color lives in the costume's accent.
const CLAY = '#D97757'
const INK = '#1F1E1D'

// `cls` puts a pixel in a named group: `bd` (the default) is the body and its
// costume, `la`/`lb` the leg pairs, anything else a prop with its own motion.
type Fill = (x: number, y: number, w: number, h: number, c: string, cls?: string) => void

const stamp = (f: Fill, x: number, y: number, rows: string[], map: Record<string, string>, cls?: string): void =>
  rows.forEach((row, dy) => [...row].forEach((ch, dx) => map[ch] && f(x + dx, y + dy, 1, 1, map[ch] ?? '', cls)))

// `armCls` lets a raised claw travel with the prop it holds.
const crabBody = (f: Fill, armFront = 0, armCls?: string): void => {
  f(7, 10, 16, 12, CLAY)
  f(3, 14, 4, 4, CLAY)
  f(23, 14 + armFront, 4, 4, CLAY, armCls)
  f(9, 12, 2, 2, INK)
  f(19, 12, 2, 2, INK)
  f(7, 22, 2, 4, CLAY, 'la')
  f(17, 22, 2, 4, CLAY, 'la')
  f(11, 22, 2, 4, CLAY, 'lb')
  f(21, 22, 2, 4, CLAY, 'lb')
}

// Pure CSS, run by the compositor: no redraws. Periods divide one second, so the
// once-a-second redraw of a running row restarts them in phase. Every crab walks;
// each costume adds its prop's own motion on top.
const CRAB_CSS = `<style>
.run .la{animation:st .5s steps(1) infinite}.run .lb{animation:st .5s steps(1) infinite -.25s}
.run .bd{animation:bob .5s steps(1) infinite -.125s}
.run g{transform-box:fill-box}
@keyframes st{50%{transform:translateY(-1px)}}@keyframes bob{50%{transform:translateY(1px)}}
.c-fable.run{animation:float 1s ease-in-out infinite}
.c-fable.run .la,.c-fable.run .lb,.c-fable.run .bd{animation:none}
.c-fable.run .ant{animation:blink 1s steps(1) infinite}
.c-fable.run .star{animation:blink .5s steps(1) infinite -.25s}
@keyframes float{50%{transform:translateY(-2px)}}@keyframes blink{50%{opacity:.15}}
.c-heavy.run .it{animation:scan 1s steps(1) infinite}
.c-heavy.run .gl{animation:blink 1s steps(1) infinite -.5s}
@keyframes scan{25%{transform:translate(-1px,1px)}50%{transform:translate(-2px,2px)}75%{transform:translate(-1px,1px)}}
.c-careful.run .it{transform-origin:100% 100%;animation:twist .5s ease-in-out infinite}
@keyframes twist{50%{transform:rotate(-35deg)}}
.c-medium.run .pan{transform-origin:0 50%;animation:tilt 1s ease-in-out infinite}
.c-medium.run .egg{animation:flip 1s ease-in-out infinite}
@keyframes tilt{20%,40%{transform:rotate(-12deg)}}@keyframes flip{30%{transform:translateY(-5px) scaleY(-1)}60%{transform:translateY(0)}}
.c-light.run .la{animation-duration:.25s}.c-light.run .lb{animation-duration:.25s;animation-delay:-.125s}
.c-light.run .flag{transform-origin:0 50%;animation:wave .25s steps(1) infinite}
@keyframes wave{50%{transform:skewY(-12deg) scaleX(.85)}}
.c-explore.run .it{transform-origin:50% 100%;animation:fence .5s ease-in-out infinite}
@keyframes fence{50%{transform:rotate(25deg)}}
@media (prefers-reduced-motion: reduce){.run,.run g{animation:none!important}}
</style>`

const COSTUMES: Record<string, (f: Fill, t: string) => void> = {
  // Fable: astronaut in a glass dome; floats instead of walking, the antenna and the star blink.
  fable: (f, t) => {
    crabBody(f)
    f(6, 7, 18, 1, '#E6E8EE'); f(5, 8, 1, 14, '#E6E8EE'); f(24, 8, 1, 14, '#E6E8EE'); f(6, 22, 18, 1, '#C9CCD2')
    f(6, 8, 18, 14, 'rgba(169,214,245,.32)'); f(8, 9, 2, 1, '#fff'); f(8, 10, 1, 2, '#fff')
    f(14, 4, 2, 3, '#C9CCD2'); f(14, 2, 2, 2, t, 'ant'); f(13, 18, 4, 2, t)
    f(27, 3, 1, 3, '#F5C542', 'star'); f(26, 4, 3, 1, '#F5C542', 'star')
  },
  // Heavy: detective with a deerstalker; the magnifier sweeps and glints.
  heavy: (f, t) => {
    crabBody(f, -4, 'it')
    stamp(f, 6, 3, ['......bbbbbb......', '....bbcbbcbbbb....', '...bbbbbbbbbbbb...', '..bcbbcbbcbbcbbb..', '.bbbbbbbbbbbbbbbb.', 'dddddddddddddddddd'], { b: '#7A4A26', c: '#A0703F', d: '#5A3519' })
    f(6, 9, 18, 1, t)
    stamp(f, 23, 1, ['.kkk.', 'k...k', 'k...k', 'k...k', '.kkk.'], { k: '#3A3A3C' }, 'it')
    f(24, 2, 3, 3, 'rgba(169,214,245,.7)', 'it'); f(25, 6, 1, 4, '#7A4A26', 'it'); f(24, 2, 1, 1, '#fff', 'gl')
  },
  // Careful: engineer in a hard hat; the wrench turns a bolt.
  careful: (f, t) => {
    crabBody(f)
    stamp(f, 6, 4, ['.....yyyyyyyy.....', '...yyyyyhhyyyyy...', '..yyyyyyhhyyyyyy..', '..yyyyyyhhyyyyyy..', '.yyyyyyyhhyyyyyyy.', 'dddddddddddddddddd'], { y: '#F5C542', h: '#FBE08A', d: '#C99A1E' })
    f(13, 5, 4, 2, t)
    stamp(f, 0, 10, ['.s.s', 'sss.', '.s..', '.s..'], { s: '#8E929A' }, 'it')
  },
  // Medium: chef, the toque traced from DockCrab's Sprites.chefHat; tosses the omelette.
  medium: (f, t) => {
    crabBody(f, -4, 'pan')
    stamp(f, 6, 0, ['........lll.......', '.......lllll......', '.wwwwgwwwwwwgwwwww', 'wwwwwwwwwwwwwwwwww', 'wwwwwwwwwwwwwwwwww', 'wwwwwgwwwwwggwwwww', '.wwwwgwwwwwggwwwww', '.dddbbbbbbbbbbbbb.', '.dddbbbbbbbbbbbbb.', '.dddbbbbbbbbbbbbb.'], { w: '#F4F3EE', l: '#F7F6F2', g: '#D2D1C8', b: t, d: '#B45F43' })
    f(22, 8, 7, 2, '#4A4A48', 'pan'); f(26, 10, 1, 1, '#4A4A48', 'pan'); f(24, 7, 3, 1, '#F5B731', 'egg')
  },
  // Light: racer in a helmet; runs at double pace, the checkered flag flutters.
  light: (f, t) => {
    crabBody(f, -4)
    stamp(f, 6, 5, ['....rrrrrrrrrr....', '..rrrrrrwwrrrrrr..', '.rrrrrrrwwrrrrrrr.', '.rrrrrrrwwrrrrrrr.', '.rrrrrrrwwrrrrrrr.', '.kkkkkkkkkkkkkkkkr'], { r: t, w: '#F8F6F1', k: INK })
    f(25, 1, 1, 9, '#8E929A')
    stamp(f, 26, 1, ['wkwk', 'kwkw', 'wkwk'], { w: '#F8F6F1', k: INK }, 'flag')
  },
  // Explore: pirate scouting the code; the cutlass fences.
  explore: f => {
    crabBody(f)
    stamp(f, 5, 3, ['.kk..............kk.', '.kkk....kkkk....kkk.', '..kkkkkkkwwkkkkkkk..', '..kkkkkkkkkkkkkkkk..', '.gggggggggggggggggg.'], { k: '#55514C', w: '#F8F6F1', g: '#F5C542' })
    f(7, 11, 11, 1, INK); f(18, 11, 4, 3, INK)
    f(27, 6, 1, 9, '#C9CCD2', 'it'); f(26, 15, 3, 1, '#7A4A26', 'it')
  },
  other: f => crabBody(f),
}

const costumeOf = (type: string): string => (type === 'Explore' ? 'explore' : tierOf(type))

// A run's costume: Explore is the pirate; otherwise the tier it reads as (runTier),
// so an agent that is not a savvy worker dresses for its model and effort.
const runCostume = (a: AgentRun): string => {
  const type = a.type.replace(/^[^:]*:/, '')
  const mapped = agentTiers.get(type) ?? CREWS[estilo][type]
  if (mapped && Object.hasOwn(MINI_COSTUMES, mapped)) return mapped
  return a.type === 'Explore' ? 'explore' : runTier(a)
}

// What a run is drawn as: its costume, except a failed run in the cyberpunk style, which becomes the
// servo skull (D5). In the classic style a failed run keeps its costume and crouches.
const isSkull = (a: AgentRun): boolean => estilo === 'cyberpunk' && a.status === 'failed'
const drawnCostume = (a: AgentRun): string => (isSkull(a) ? 'cyber-calavera' : runCostume(a))

const CRAB_SCALE = 1.1

// Body and props nest inside `bd` so a prop rides the bob and adds its own motion;
// legs stay outside it and step on their own. `mirror` flips the crab inside its
// own box (x .. x + CRAB_BOX * scale) so it faces left.
const crab = (x: number, y: number, costume: string, dim = false, isWalking = false, scale = CRAB_SCALE, mirror = false): string => {
  const groups = new Map<string, string[]>([['bd', []]])
  const f: Fill = (cx, cy, w, h, c, cls = 'bd') => {
    if (!groups.has(cls)) groups.set(cls, [])
    groups.get(cls)?.push(`<rect x="${cx}" y="${cy}" width="${w}" height="${h}" fill="${c}"/>`)
  }
  const draw = COSTUMES[costume] ?? ((g: Fill) => crabBody(g))
  draw(f, colorOf(costume))
  const group = (cls: string) => `<g class="${cls}">${(groups.get(cls) ?? []).join('')}</g>`
  const props = [...groups.keys()].filter(k => k !== 'bd' && k !== 'la' && k !== 'lb')
  const body = `<g class="bd">${(groups.get('bd') ?? []).join('')}${props.map(group).join('')}</g>`
  const place = mirror ? `translate(${x + CRAB_BOX * scale},${y}) scale(${-scale},${scale})` : `translate(${x},${y}) scale(${scale})`
  return `<g transform="${place}" opacity="${dim ? 0.45 : 1}" shape-rendering="crispEdges"><g class="c-${costume}${isWalking ? ' run' : ''}">${body}${group('la')}${group('lb')}</g></g>`
}

// --- terminal drawings: the same crabs as pixel art, two pixels to a Raster cell.

// The `terminalCrabs` option: a crab beside each agent (`row`), the running agents'
// crabs side by side at full size above the list (`stage`), or text only (`off`).
type CrabMode = 'row' | 'stage' | 'off'
// Module scope is fine here: register sets it again on every (re)load.
let crabMode: CrabMode = 'row'
const crabModeOf = (v: unknown): CrabMode => (v === 'stage' || v === 'off' ? v : 'row')

const CRAB_GRID_H = 28
// A row crab is a small crab drawn for the terminal, 9 × 8 pixels in 4 rows, as tall
// as an agent's four lines: two rows of hat, then a body 7 wide with one-pixel eyes
// and arms, then legs two pixels long. A small mark beside the text, not a block.
const MINI_W = 9
const MINI_H = 8
const ROW_CRAB = { columns: MINI_W, rows: MINI_H / 2 }
const STAGE_CRAB = { columns: CRAB_BOX, rows: CRAB_GRID_H / 2 }
// Blank lines between two agents in the terminal.
const ROW_GAP = 2
// Columns a row needs beside its crab before the crab is worth drawing.
const ROW_TEXT_MIN = 24

// Frames a quarter second each, numbered off the clock so a redraw and a blit agree. The
// count runs over 12 (3 seconds): legs step every frame, a work cycle takes 2 or 4, and
// a crab that blinks does so on the last of the 12. FRAME_MS comes from the scenes engine (./escenas).
const FRAME_LOOP = 12
const frameAt = (ms: number): number => Math.floor(ms / FRAME_MS) % FRAME_LOOP
// The scenes' tick («Cuadrilla fluida»): 8 a second, for the 24-frame scenes. Each tick asks for the
// next one at the next multiple of ESCENA_TIC_MS (plus TIC_MARGEN_MS), not every ESCENA_TIC_MS: a
// period of 125 ms drifts to about 127 and loses a frame every few seconds (measured 2026-12-08).
const ESCENA_TIC_MS = 125
const TIC_MARGEN_MS = 4
// What each blit key shows now, so a tick repaints only what changed. A redraw empties it: the
// next tick repaints everything once, over whatever frame the redraw drew.
const pintado = new Map<string, string>()

// The full crab's walk: the leg pairs lift in turn. No bob: one pixel of bob in
// half-block cells reads as a jump.
const walk =
  (k: number): Shift =>
  cls =>
    cls === 'la' ? -(k % 2) : cls === 'lb' ? (k % 2) - 1 : 0

// The mini crabs, one per costume, each the full crab's costume redrawn at this size:
// the hat in the two rows above the body, the prop beside it. `frames` are the pixels
// each of the two frames changes while it works (the prop's motion: a blink, a swing);
// `walks` false keeps the legs still (the astronaut floats). Walking, the leg pairs
// lift in turn, a pixel shorter rather than gone: a one-pixel leg lifted would vanish
// and read as a flicker.
// A costume of 8 rows draws its own legs (a prop that stands on the floor); `palette`
// replaces the shared one; `blinks` false keeps the eyes open (a visor, an eyepatch).
type MiniCostume = {
  rows: string[]
  frames?: [x: number, y: number, ch: string][][]
  walks?: false
  blinks?: false
  palette?: Record<string, string>
}

const MINI_PALETTE: Record<string, string> = {
  c: CLAY, k: INK, K: '#55514C', w: '#F8F6F1', G: '#E6E8EE', g: '#C9CCD2', y: '#F5C542', Y: '#C99A1E',
  b: '#7A4A26', B: '#5A3519', l: '#A9D6F5', s: '#8E929A', P: '#4A4A48', Z: '#F5C542',
  p: TIER_COLOR.fable ?? '#7F77DD', r: TIER_COLOR.light ?? '#1D9E75', u: TIER_COLOR.medium ?? '#378ADD', a: TIER_COLOR.careful ?? '#BA7517',
}
// The astronaut and the pirate in their scenes: the shared palette plus the flame, the dust and the sand
// of «Cuadrilla en escena». `b` stays brown here (the mock-up's blue `b` is not used by these two).
const SCENE_MINI_PALETTE: Record<string, string> = { ...MINI_PALETTE, o: '#F08A24', W: '#CFD3D0', E: '#B89B62', e: '#D9C08C' }
const MINI_HATLESS = ['.........', '.........']
const MINI_BODY = ['.ccccccc.', '.ckccckc.', 'ccccccccc', '.ccccccc.']
const MINI_LEGS = '.c.c.c.c.'
const MINI_LIFTED = ['...c...c.', '.c...c...']

// Exported for the tests.
export const MINI_COSTUMES: Record<string, MiniCostume> = {
  other: { rows: [...MINI_HATLESS, ...MINI_BODY] },
  // Astronaut: the dome around the body, the antenna; floats, the star blinks.
  fable: {
    rows: ['....p...Z', '.GGGGGGG.', 'GcccccccG', 'GckccckcG', 'ccccccccc', 'GccppcccG'],
    frames: [[], [[8, 0, '.']], [], [[8, 0, '.']]],
    walks: false,
    palette: SCENE_MINI_PALETTE,
  },
  // Detective: deerstalker; the magnifier glints.
  heavy: { rows: ['..bbbbb.s', '.BBBBBBBl', '.ccccccc.', '.ckccckc.', 'ccccccccb', '.ccccccc.'], frames: [[], [[8, 1, 'w']]] },
  // Engineer: hard hat; the wrench turns.
  careful: { rows: ['..yyyyy..', '.YYYaYYY.', '.ccccccc.', '.ckccckc.', 'sccccccc.', '.ccccccc.'], frames: [[], [[0, 4, 'c'], [0, 3, 's']]] },
  // Chef: toque and band; the omelette leaves the pan.
  medium: { rows: ['.ww.w.ww.', '.wwwwwww.', '.uuuuuuu.', '.ckccckc.', 'ccccccPPP', '.ccccccc.'], frames: [[], [[8, 3, 'y']]] },
  // Racer: helmet and visor; the flag flutters.
  light: { rows: ['..rrwrr.w', '.rrrwrrrs', '.ccccccc.', '.kkkkkkk.', 'ccccccccs', '.ccccccc.'], frames: [[], [[8, 0, 'K']]] },
  // Pirate: tricorn, band and eyepatch; the cutlass rises.
  // The eyepatch stays: the pirate does not blink (as approved in docs/diseno/cuadrilla-en-escena.html).
  explore: {
    rows: ['.K.KKK.K.', '.KKKKKKK.', '.ZZZZZZZ.', '.ckcckkc.', 'ccccccccs', '.ccccccc.'],
    frames: [[], [[8, 4, 'c'], [8, 3, 's']], [], [[8, 4, 'c'], [8, 3, 's']]],
    blinks: false,
    palette: SCENE_MINI_PALETTE,
  },
}

// The savvy crew (fork only): the same agent types dressed in the line of the author's
// costumes, each with its own four-frame work cycle.
const SAVVY_PALETTE: Record<string, string> = {
  c: CLAY, k: INK, K: '#4A4A48', w: '#F8F6F1', W: '#CFD3D0', s: '#8E929A', d: '#7A4A26', D: '#5A3519',
  o: '#F08A24', O: '#C46A12', l: '#A1D81A', L: '#DBFF69', t: '#1B7489', T: '#125160',
  b: '#2F6FD0', B: '#9CC3F5', y: '#F5C542', Z: '#F5C542', r: '#E5483F', R: '#A6322C', m: '#FF795A', M: '#C9563C', p: '#B382FF',
  e: '#D9C08C', E: '#B89B62', Y: '#C99A1E',
  // «Cuadrilla en escena»: the safari's bush, the robot's green antenna, the safari's shadow.
  G: '#16872E', g: '#39FF14', P: '#4E1D80',
}
const SAVVY_CREW: Record<string, MiniCostume> = {
  // Safari explorer (explorador): pith helmet, binoculars; looks out, they glint, looks back.
  'savvy-safari': {
    palette: SAVVY_PALETTE,
    rows: ['...eee...', '.EEEEEEE.', '.ccccccc.', '.ckccckcK', 'ccccccccc', '.ccccccc.'],
    frames: [[], [[2, 3, 'c'], [3, 3, 'k'], [6, 3, 'c'], [7, 3, 'k']], [[2, 3, 'c'], [3, 3, 'k'], [6, 3, 'c'], [7, 3, 'k'], [8, 3, 'B']], [[8, 3, 'B']]],
  },
  // Robot (ejecutor): tin helmet, lime visor; a light scans the visor, the antenna blinks.
  'savvy-robot': {
    palette: SAVVY_PALETTE,
    rows: ['....r....', '..sssss..', '.sssssss.', '.cLLLLLc.', 'ccccccccc', '.ccccccc.'],
    frames: [[[2, 3, 'w']], [[4, 3, 'w'], [4, 0, 'K']], [[6, 3, 'w']], [[4, 3, 'w'], [4, 0, 'K']]],
    blinks: false,
  },
  // Referee (revisor): grey cap, striped shirt, whistle; shows the yellow card, blows, squints, shows the red.
  'savvy-arbitro': {
    palette: SAVVY_PALETTE,
    rows: ['.........', '..KKKKK..', '.ccccccc.', '.ckccckc.', 'ccccscccc', '.kwkwkwk.'],
    frames: [[], [[8, 3, 'y'], [8, 2, 'y']], [[5, 4, 'w'], [6, 4, 'W']], [[8, 3, 'r'], [8, 2, 'r'], [2, 3, 'c'], [3, 3, 'k'], [6, 3, 'c'], [7, 3, 'k']]],
  },
  // Wizard (consejero): starred hat, staff in hand; the orb glows and the star twinkles.
  'savvy-mago': {
    palette: SAVVY_PALETTE,
    rows: ['...pZp...', 'Lppppppp.', 'dccccccc.', 'dckccckc.', 'ccccccccc', 'dccccccc.'],
    frames: [[], [[0, 1, 'Z']], [[0, 1, 'w'], [4, 0, 'y']], [[0, 1, 'Z']]],
  },
  // Captain (Plan): captain's cap, spyglass; raises it, looks through, lowers it.
  'savvy-capitan': {
    palette: SAVVY_PALETTE,
    rows: ['..wwwww..', '.kkkZkkk.', '.ccccccc.', '.ckccckc.', 'ccccccccY', '.ccccccc.'],
    frames: [[], [[8, 3, 'Y']], [[8, 3, 'Y'], [8, 2, 'y'], [2, 3, 'c'], [3, 3, 'k'], [6, 3, 'c'], [7, 3, 'k']], [[8, 3, 'Y']]],
  },
  // Lighthouse keeper (claude-code-guide): yellow rain hat, pipe, lantern; the lantern lights the way, the pipe smokes.
  'savvy-farero': {
    palette: SAVVY_PALETTE,
    rows: ['..yyyyy..', '.YYYYYYYY', '.ccccccc.', 'dckccckc.', 'ccccccccs', '.cccccccy'],
    frames: [[], [[8, 5, 'w'], [8, 6, 'y'], [0, 2, 'W']], [[0, 1, 'W']], [[8, 5, 'Y'], [0, 0, 'W']]],
  },
  // Superhero (general-purpose): mask, emblem, red cape; the cape flutters.
  'savvy-heroe': {
    palette: SAVVY_PALETTE,
    rows: ['.........', '..kkkkk..', 'rcccccccr', 'rkwkckwkr', 'ccccccccc', 'rccZZcccr'],
    frames: [[], [[0, 5, '.'], [8, 5, '.'], [0, 3, 'R'], [8, 3, 'R']], [[0, 5, '.'], [8, 5, '.'], [0, 2, 'R'], [8, 2, 'R']], [[0, 5, '.'], [8, 5, '.'], [0, 3, 'R'], [8, 3, 'R']]],
    blinks: false,
  },
  // Judge (juez): curled wig, black robe with white bands, gavel; raises it, strikes (a spark), looks sideways.
  'savvy-juez': {
    palette: SAVVY_PALETTE,
    rows: ['.wWwWwWw.', 'wWwWwWwWw', 'WcccccccW', '.ckccckc.', 'ccccccccc', '.kkkwkkk.'],
    frames: [[[8, 2, 'd'], [8, 3, 'D']], [[8, 1, 'd'], [8, 2, 'D']], [[8, 4, 'D'], [8, 5, 'd'], [8, 6, 'y']], [[8, 2, 'd'], [8, 3, 'D'], [2, 3, 'c'], [3, 3, 'k'], [6, 3, 'c'], [7, 3, 'k']]],
  },
  // Viking (rompedor): horned helmet, orange beard, axe; raises it, brings it down and splits the log.
  'savvy-vikingo': {
    palette: SAVVY_PALETTE,
    rows: ['w.......w', '.wsssssw.', '.ccccccc.', '.ckccckc.', 'ccooooocc', '.cooooocc'],
    frames: [[[8, 2, 's'], [8, 3, 'd'], [8, 6, 'd']], [[8, 1, 's'], [8, 2, 'd'], [8, 3, 'd'], [8, 6, 'd']], [[8, 4, 'd'], [8, 5, 's'], [8, 6, 'y']], [[8, 2, 's'], [8, 3, 'd'], [8, 6, 'E'], [8, 7, 'e']]],
  },
}
Object.assign(MINI_COSTUMES, SAVVY_CREW)

// The cyber crew (fork only, «Cuadrilla Neón»): the method's agent types in cyberpunk gear,
// each with a four-frame work cycle. Rows and frames as approved in docs/diseno/cuadrilla-neon.html.
const CYBER_PALETTE: Record<string, string> = {
  c: CLAY, k: INK, w: '#F8F6F1', s: '#8E929A', S: '#5C606A', m: '#FF2E88', M: '#9E1257', n: '#00E5FF', N: '#0A7F96',
  y: '#FCEE0A', g: '#39FF14', p: '#9D4EDD', P: '#4E1D80', r: '#FF3B3B', o: '#FF8A00',
}
const CYBER_CREW: Record<string, MiniCostume> = {
  // Netrunner (explorador): hood and visor; a glint runs the visor and a packet goes down the cable.
  'cyber-netrunner': {
    palette: CYBER_PALETTE, blinks: false,
    rows: ['..PPPPP..', '.PpppppP.', '.PcccccP.', '.cnnnnnc.', 'ccccccccN', '.cccccccN'],
    frames: [[[2, 3, 'w']], [[4, 3, 'w'], [8, 4, 'n']], [[6, 3, 'w'], [8, 5, 'n']], [[8, 6, 'N'], [8, 5, 'n']]],
  },
  // Cyborg arm (ejecutor): pink crest, chrome arm; raises it and strikes a spark off the floor.
  'cyber-brazo': {
    palette: CYBER_PALETTE,
    rows: ['....m....', '...mMm...', '.ccccccc.', '.ckccckc.', 'scccccccc', '.ccccccc.'],
    frames: [[[0, 3, 's']], [[0, 2, 's'], [0, 3, 's'], [0, 4, '.']], [[0, 4, '.'], [0, 5, 's'], [0, 6, 'y'], [0, 7, 'o']], [[0, 5, 's']]],
  },
  // Blade runner (revisor, D17): dark hair, tan trench coat, the empathy meter beside him; walks in
  // under the rain, puts the lens to his eye and the needle climbs from green to red.
  'cyber-blade-runner': {
    palette: { ...CYBER_PALETTE, E: '#B89B62', R: '#8C1C1C' },
    rows: ['.........', '..kkkkk..', '.ccccccc.', '.ckccckc.', 'ccccccccS', '.EEcEcEES'],
    frames: [[], [], [], []],
  },
  // AI oracle (consejero): purple hood and robe; a hologram orb flickers above.
  'cyber-oraculo': {
    palette: CYBER_PALETTE,
    rows: ['....n....', '.PPPPPPP.', 'PcccccccP', 'PckccckcP', 'ccccccccc', '.ppppppp.'],
    frames: [[], [[4, 0, 'w'], [3, 0, 'N'], [5, 0, 'N']], [[4, 0, '.']], [[4, 0, 'N']]],
  },
  // Fixer (Plan): dark shades; opens a cyan holomap and the shades glint.
  'cyber-fixer': {
    palette: CYBER_PALETTE, blinks: false,
    rows: ['.........', '..kkkkk..', '.ccccccc.', '.kkkckkk.', 'ccccccccN', '.cccccccN'],
    frames: [[], [[8, 3, 'n']], [[8, 2, 'n'], [8, 3, 'n'], [2, 3, 'y']], [[8, 3, 'n'], [8, 4, 'n']]],
  },
  // Neon guide (claude-code-guide): cyan cap, a neon sign on a pole; it flickers and sparks.
  'cyber-guia': {
    palette: CYBER_PALETTE,
    rows: ['......mmm', '..nnnnn.s', '.NNNNNNNs', '.ckccckcs', 'ccccccccs', '.ccccccc.'],
    frames: [[], [[6, 0, 'M'], [7, 0, 'M'], [8, 0, 'M']], [], [[6, 0, 'w']]],
  },
  // Neo-Tokyo motorcyclist (general-purpose, D16): black helmet, grey goggles with cyan lenses, red
  // suit with a white stripe; skids in with smoke and sparks, then revs in place.
  'cyber-motorista': {
    palette: { ...CYBER_PALETTE, R: '#8C1C1C', W: '#CFD3D0' },
    rows: ['.........', '.kkkkkkk.', '.SnSSSnS.', '.ckccckc.', 'rrrrrrrrr', '.rrrwrrr.'],
    frames: [[], [[2, 2, 'w']], [[6, 2, 'w']], []],
  },
  // Chrome crab (fork): all metal, legs too, the exact copy of the session; a shine runs over it, the eyes flash.
  'cyber-cromo': {
    palette: { ...CYBER_PALETTE, c: '#AEB4BC', W: '#E2E6EA', S: '#6B7079' }, blinks: false,
    rows: ['.........', '..SSSSS..', '.cWcccSc.', '.cncccnc.', 'ccccccccc', '.cSSSSSc.'],
    frames: [[[2, 2, 'w']], [[4, 2, 'w'], [3, 4, 'w']], [[6, 2, 'w'], [5, 4, 'w'], [4, 5, 'W']], [[2, 3, 'w'], [6, 3, 'w']]],
  },
  // Optical camouflage (Explore): searches unseen; turns to an outline, vanishes but for the eyes, comes back by halves.
  'cyber-camuflaje': {
    palette: CYBER_PALETTE, blinks: false,
    rows: ['.........', '...NNN...', '.ccccccc.', '.ckccckc.', 'ccccccccc', '.ccccccc.'],
    frames: [[], [[0, 4, 'N'], [1, 2, 'N'], [1, 3, 'N'], [1, 4, '.'], [1, 5, 'N'], [2, 2, 'N'], [2, 3, 'n'], [2, 4, '.'], [2, 5, 'N'], [3, 2, 'N'], [3, 3, '.'], [3, 4, '.'], [3, 5, 'N'], [4, 2, 'N'], [4, 3, '.'], [4, 4, '.'], [4, 5, 'N'], [5, 2, 'N'], [5, 3, '.'], [5, 4, '.'], [5, 5, 'N'], [6, 2, 'N'], [6, 3, 'n'], [6, 4, '.'], [6, 5, 'N'], [7, 2, 'N'], [7, 3, 'N'], [7, 4, '.'], [7, 5, 'N'], [8, 4, 'N'], [1, 6, 'N'], [3, 6, 'N'], [5, 6, 'N'], [7, 6, 'N'], [1, 7, '.'], [3, 7, '.'], [5, 7, '.'], [7, 7, '.'], [3, 1, '.'], [4, 1, '.'], [5, 1, '.']], [[0, 4, '.'], [1, 2, '.'], [1, 3, '.'], [1, 4, '.'], [1, 5, '.'], [2, 2, '.'], [2, 3, 'n'], [2, 4, '.'], [2, 5, '.'], [3, 2, '.'], [3, 3, '.'], [3, 4, '.'], [3, 5, '.'], [4, 2, '.'], [4, 3, '.'], [4, 4, '.'], [4, 5, '.'], [5, 2, '.'], [5, 3, '.'], [5, 4, '.'], [5, 5, '.'], [6, 2, '.'], [6, 3, 'n'], [6, 4, '.'], [6, 5, '.'], [7, 2, '.'], [7, 3, '.'], [7, 4, '.'], [7, 5, '.'], [8, 4, '.'], [1, 6, '.'], [3, 6, '.'], [5, 6, '.'], [7, 6, '.'], [1, 7, '.'], [3, 7, '.'], [5, 7, '.'], [7, 7, '.'], [3, 1, '.'], [4, 1, '.'], [5, 1, '.']], [[5, 2, 'N'], [5, 3, '.'], [5, 4, '.'], [5, 5, 'N'], [6, 2, 'N'], [6, 3, 'n'], [6, 4, '.'], [6, 5, 'N'], [7, 2, 'N'], [7, 3, 'N'], [7, 4, '.'], [7, 5, 'N'], [8, 4, 'N'], [5, 6, 'N'], [7, 6, 'N'], [5, 7, '.'], [7, 7, '.'], [5, 1, '.']]],
  },
  // Aristocrat judge (juez): curled wig, lace ruff, red robe with a gold button, a red bionic eye;
  // raises the gavel, strikes (a spark), the eye flares.
  'cyber-juez': {
    palette: { ...CYBER_PALETTE, W: '#CFD3D0', d: '#7A4A26', D: '#5A3519', h: '#E8E2CF', R: '#8C1C1C', Z: '#F5C542' }, blinks: false,
    rows: ['.wWwWwWw.', 'wWwWwWwWw', 'WcccccccW', '.ckcccrS.', 'ccchhhccc', '.RrrZrrR.'],
    frames: [[[8, 2, 'd'], [8, 3, 'D']], [[8, 1, 'd'], [8, 2, 'D']], [[8, 4, 'D'], [8, 5, 'd'], [8, 6, 'y']], [[8, 2, 'd'], [8, 3, 'D'], [6, 3, 'w'], [7, 3, 'r']]],
  },
  // Central optic (rompedor): chrome skull plate, one big red optic and two side lights; the iris
  // narrows, the chrome fist smashes a cyan code block, the optic flares and the block breaks.
  'cyber-maelstrom-ojo': {
    palette: { ...CYBER_PALETTE, K: '#2B2B3A', R: '#8C1C1C' }, blinks: false,
    rows: ['.........', '..SSSSS..', '.cSSrSSc.', '.rcrwrcr.', 'ccccrcccc', '.KKKKKKKn'],
    frames: [[], [[8, 4, '.'], [8, 3, 's'], [4, 3, 'r'], [3, 3, 'R'], [5, 3, 'R']], [[3, 3, 'w'], [5, 3, 'w'], [4, 2, 'w'], [4, 4, 'w'], [8, 5, 'y'], [8, 6, 'o']], [[8, 5, '.'], [8, 6, 'N'], [8, 7, 'n'], [1, 3, 'w'], [7, 3, 'w']]],
  },
  // Servo skull (D5): floats with a red optic in the socket. Not a crew member: it takes the place of a
  // failed agent in the cyberpunk style, and (R4) floats at the tip of the band. Eight rows: no legs added.
  'cyber-calavera': {
    palette: { ...CYBER_PALETTE, h: '#E8E2CF' }, blinks: false, walks: false,
    rows: ['..hhhhh..', '.hhhhhhhs', '.hkkhrrh.', '.hkkhrrhS', '.hhhkhhhS', '..hkhkh..', '..SsSsS..', '...nNn...'],
    frames: [[[6, 2, 'w']], [[5, 3, 'w'], [3, 7, 'N'], [4, 7, 'n'], [5, 7, 'N']], [[5, 2, 'w'], [6, 2, 'w'], [5, 3, 'w'], [6, 3, 'w']], []],
  },
}
Object.assign(MINI_COSTUMES, CYBER_CREW)

// The costumes that enter and work in a scene («Cuadrilla en escena»), by id: twelve frames of
// entry and twelve of work each, or 24 for a costume with in-between frames («Cuadrilla fluida»),
// built once here. Only the terminal's mini crab plays them; the desktop and the stage keep the
// still crew. Exported for the tests.
export const ESCENAS: Record<string, Escena> = {
  ...armarEscenas(MINI_COSTUMES, ENTRADAS_CYBER, TRABAJO_CYBER, INTERMEDIOS_CYBER),
  ...armarEscenas(MINI_COSTUMES, ENTRADAS_CLASICO, TRABAJO_CLASICO, INTERMEDIOS_CLASICO),
}
// The palette each costume draws with, the same miniCrab uses. Exported for the tests.
export const paletaDe = (costume: string): Record<string, string> =>
  (MINI_COSTUMES[costume] ?? MINI_COSTUMES.other)?.palette ?? MINI_PALETTE

// The style that dresses the method's agent types: classic (savvy crew) or cyberpunk (cyber
// crew). `/estilo` writes it to ~/.claude/estilo-cierre.txt, the same file the closing template
// and the status line read; anything else there, or no file, is classic. The `costumes` option
// still wins over the crew.
type Estilo = 'clasico' | 'cyberpunk'
const ESTILO_MS = 2000
const CREWS: Record<Estilo, Record<string, string>> = {
  // By how often each type runs (D7): the astronaut and the pirate, the favourites, where they show most.
  clasico: {
    'general-purpose': 'fable', revisor: 'savvy-arbitro', explorador: 'explore', ejecutor: 'savvy-robot',
    fork: 'savvy-heroe', Plan: 'savvy-capitan', Explore: 'savvy-safari', 'claude-code-guide': 'savvy-farero',
    consejero: 'savvy-mago', juez: 'savvy-juez', rompedor: 'savvy-vikingo',
  },
  cyberpunk: {
    explorador: 'cyber-netrunner', ejecutor: 'cyber-brazo', revisor: 'cyber-blade-runner', consejero: 'cyber-oraculo',
    Plan: 'cyber-fixer', 'claude-code-guide': 'cyber-guia', 'general-purpose': 'cyber-motorista',
    fork: 'cyber-cromo', Explore: 'cyber-camuflaje', juez: 'cyber-juez', rompedor: 'cyber-maelstrom-ojo',
  },
}
// Module scope is fine here: session.start reads the file again on every (re)load.
let estilo: Estilo = 'clasico'
const estiloOf = (v: unknown): Estilo => (typeof v === 'string' && v.trim().toLowerCase() === 'cyberpunk' ? 'cyberpunk' : 'clasico')
const leerEstilo = async ($: EngineInterface): Promise<Estilo> => {
  const home = (await $.env.get('USERPROFILE').catch(() => undefined)) || (await $.env.get('HOME').catch(() => undefined))
  if (!home) return 'clasico'
  const texto = await $.fs.read(`${home.replace(/\\/g, '/')}/.claude/estilo-cierre.txt`).catch(() => null)
  return estiloOf(texto)
}

// On the desktop the crew is the mini costume at three times its size, its legs in the
// walk's two groups (`la`, `lb`) so the desktop's CSS walks them as the other crabs.
const CREW_SCALE = 3
for (const [id, c] of [...Object.entries(SAVVY_CREW), ...Object.entries(CYBER_CREW)]) {
  COSTUMES[id] = f => {
    const rows = [...c.rows]
    if (rows.length === MINI_BODY.length + 2) rows.push(MINI_LEGS, MINI_LEGS)
    const palette = c.palette ?? MINI_PALETTE
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const color = palette[ch]
        if (!color) return
        const isLeg = y >= rows.length - 2 && ch === 'c'
        const cls = isLeg ? (x === 1 || x === 5 ? 'la' : 'lb') : 'bd'
        f(1 + x * CREW_SCALE, 4 + y * CREW_SCALE, CREW_SCALE, CREW_SCALE, color, cls)
      }),
    )
  }
}

// The eyes are the body's second row (row 3); a blink turns each lone eye pixel to body.
// An eye with a dark neighbour is a visor or a patch, and stays.
const EYE_ROW = 3
const blink = (rows: string[][]): void => {
  const row = rows[EYE_ROW]
  if (!row) return
  const eyes = row.map((ch, x) => ch === 'k' && row[x - 1] !== 'k' && row[x + 1] !== 'k')
  eyes.forEach((isEye, x) => {
    if (isEye) row[x] = 'c'
  })
}

// A failed agent's crab crouches a pixel, eyes low, with a drop of sweat beside it.
const SWEAT: [x: number, y: number, ch: string] = [8, 2, '~']

// `frame` a scene frame (Cuadro) draws that frame of the costume's scene as it is: its legs are
// the frame's own, and it blinks only in the work scene's last 250 ms (parpadeaEn).
const miniCrab = (f: Fill, costume: string, frame: number | Cuadro | null, isFailed = false): void => {
  const c = MINI_COSTUMES[costume] ?? MINI_COSTUMES.other ?? { rows: [] }
  const palette = { ...(c.palette ?? MINI_PALETTE), '~': '#9CC3F5' }
  const escena = ESCENAS[costume]
  if (frame !== null && typeof frame === 'object') {
    const g = escena?.[frame.fase][frame.n]
    if (g) {
      const blinks = frame.fase === 'trabajo' && parpadeaEn(frame.n, escena?.trabajo.length) && c.blinks !== false
      stamp(f, 0, 0, blinks ? parpadear(g) : g, palette)
      return
    }
    frame = frame.n
  }
  let rows = c.rows.map(r => [...r])
  if (rows.length === MINI_BODY.length + 2) rows.push([...MINI_LEGS], [...MINI_LEGS])
  const cycle = c.frames ?? []
  for (const [x, y, ch] of frame === null || !cycle.length ? [] : (cycle[frame % cycle.length] ?? [])) {
    const row = rows[y]
    if (row && x < row.length) row[x] = ch
  }
  const feet = rows[rows.length - 1]
  if (frame !== null && c.walks !== false && feet)
    for (const x of frame % 2 ? [3, 7] : [1, 5]) if (feet[x] === 'c') feet[x] = '.'
  if (frame === FRAME_LOOP - 1 && c.blinks !== false) blink(rows)
  if (isFailed) {
    rows = [[...'.'.repeat(MINI_W)], ...rows.slice(0, -1)]
    const [x, y, ch] = SWEAT
    const row = rows[y]
    if (row && row[x] === '.') row[x] = ch
  }
  stamp(f, 0, 0, rows.map(r => r.join('')), palette)
}

// Planned tasks' crabs are drawn faded, as the desktop draws them at 45% opacity: mixed
// toward a dark terminal's background, which most are.
const FADE = 0.45
const FADE_GROUND = 0x1e1e1e

const cellCache = new Map<string, Cells>()

// `frame` null: standing still. A scene frame (Cuadro) only reaches the mini crab: crabFrame gives
// it there and nowhere else.
const crabCells = (costume: string, frame: number | Cuadro | null, isMini: boolean, isFaded = false, isFailed = false): Cells => {
  const frameId = frame !== null && typeof frame === 'object' ? `${frame.fase}${frame.n}` : `${frame}`
  const id = `${costume}|${frameId}|${isMini}|${isFaded}|${isFailed}|${isRtl()}`
  const hit = cellCache.get(id)
  if (hit) return hit
  const draw = COSTUMES[costume] ?? ((g: Fill) => crabBody(g))
  const step = frame !== null && typeof frame === 'object' ? frame.n : frame
  let p = isMini
    ? paint(f => miniCrab(f, costume, frame, isFailed), MINI_W, MINI_H)
    : paint(f => draw(f, colorOf(costume)), CRAB_BOX, CRAB_GRID_H, step === null ? undefined : walk(step))
  if (isFaded) p = fade(p, FADE, FADE_GROUND)
  if (isRtl()) p = mirror(p)
  const cells = toCells(p)
  cellCache.set(id, cells)
  return cells
}

const crabKey = (a: AgentRun): string => `crab-${a.id}`

// The frame a running agent's crab shows `ms` into the clock. A mini crab whose costume has a scene
// plays it from the agent's start (cuadroDe), with its scene's frames (12 or 24); any other crab
// follows the shared clock, as before. The redraw and the blit both ask here, so they paint the same
// frame. The start is rounded down to the scene tick, so every scene's frames change on the tick's
// beat. With more than MAX_FLUIDOS agents running, a 24-frame scene keeps to its key frames.
const MAX_FLUIDOS = 12
const crabFrame = (a: AgentRun, costume: string, isMini: boolean, ms: number, running = 0): number | Cuadro => {
  const escena = ESCENAS[costume]
  if (!isMini || !escena) return frameAt(ms)
  const startedAt = a.startedAt - (((a.startedAt % ESCENA_TIC_MS) + ESCENA_TIC_MS) % ESCENA_TIC_MS)
  return cuadroDe({ startedAt }, ms, escena.trabajo.length, running > MAX_FLUIDOS)
}

const statusMark = (x: number, y: number, status: string, color: string): string => {
  if (status === 'running') return `<circle class="live" cx="${x}" cy="${y}" r="3.5" fill="${color}"/>`
  if (status === 'done') return `<path d="M${x - 5} ${y}l3.5 3.5 6.5-7" fill="none" stroke="#3B9C5F" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
  if (status === 'failed') return `<path d="M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8" stroke="#D0453F" stroke-width="1.8" stroke-linecap="round"/>`
  return `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#9a9a96" stroke-width="1.4"/><path d="M${x} ${y - 2.5}v2.8l1.8 1.2" fill="none" stroke="#9a9a96" stroke-width="1.4" stroke-linecap="round"/>`
}

// Panel rows are laid out left to right; in Hebrew each box mirrors across the
// row (`mx`) and text hugs the mirrored side. `words` text may hold Hebrew and
// takes `direction="rtl"` (whose `start` is the right edge); numbers stay
// left to right so "≈$0.25" keeps its order.
const mx = (W: number, x: number, w = 0): number => (isRtl() ? W - x - w : x)

// Text that starts at x: left-aligned, or right-aligned at the mirrored x.
const startText = (W: number, x: number, y: number, words = true): string =>
  !isRtl()
    ? `x="${x}" y="${y}"`
    : `x="${W - x}" y="${y}"${words ? ' direction="rtl" text-anchor="start"' : ' text-anchor="end"'}`

// Text that ends at x: right-aligned, or left-aligned at the mirrored x.
const endText = (W: number, x: number, y: number, words = false): string =>
  !isRtl() ? `x="${x}" y="${y}" text-anchor="end"` : `x="${W - x}" y="${y}"${words ? ' direction="rtl" text-anchor="end"' : ''}`

const crabWidth = (scale: number): number => Math.round(CRAB_BOX * scale * 100) / 100

// A panel crab at x in a row of width W: on the mirrored side and facing left in Hebrew.
const rowCrab = (W: number, x: number, y: number, costume: string, dim = false, isWalking = false): string =>
  crab(mx(W, x, crabWidth(CRAB_SCALE)), y, costume, dim, isWalking, CRAB_SCALE, isRtl())

const svg = (W: number, H: number, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${PANE_CSS}${CRAB_CSS}${body}</svg>`

// The pane's own title already says "Agents": the header names the flow, if any.
const headerSvg = (W: number, title: string, t: ReturnType<typeof totals>): string => {
  const s = tr()
  const gap = 6
  const tw = (W - gap * 2) / 3
  const top = title ? 28 : 0
  const tile = (i: number, k: string, v: string) =>
    `<rect class="tile" x="${mx(W, i * (tw + gap), tw)}" y="${top}" width="${tw}" height="40" rx="8"/>
<text class="s" ${startText(W, i * (tw + gap) + 9, top + 16)} font-family="${FONT}" font-size="11">${k}</text>
<text class="t" ${startText(W, i * (tw + gap) + 9, top + 33, false)} font-family="${FONT}" font-size="15" font-weight="600" font-variant-numeric="tabular-nums">${v}</text>`
  return svg(
    W,
    headerHeight(title),
    `${title ? `<text class="t" ${startText(W, 0, 15)} font-family="${FONT}" font-size="14" font-weight="600">${xml(fitText(title, 14, W))}</text>` : ''}
${tile(0, s.cost, '≈' + fmtCost(t.cost))}${tile(1, s.tokens, fmtTokens(t.tokens))}${tile(2, s.time, fmtTime(t.time))}`,
  )
}

const headerHeight = (title: string): number => (title ? 72 : 44)

// The task's own progress when the worker reports steps; a finished run is full.
const progressOf = (a: AgentRun): number | null => {
  if (a.status === 'done') return 1
  if (a.stepTotal) return Math.min(1, (a.stepDone ?? 0) / a.stepTotal)
  return null
}

// Steps done as shown: a finished agent counts all of them, since it may end without
// reporting the last; a running or failed one shows what it reported.
const stepsDone = (a: AgentRun): number => (a.status === 'done' && a.stepTotal ? a.stepTotal : (a.stepDone ?? 0))

const ctxOf = (a: AgentRun): number => (a.contextMax ? Math.min(100, Math.round((a.contextTokens / a.contextMax) * 100)) : 0)

const agentSvg = (W: number, a: AgentRun, at: number): string => {
  const s = tr()
  const savvy = tierOf(a.type)
  const tier = runTier(a)
  const color = colorOf(tier)
  const ctx = ctxOf(a)
  const textW = W - 42 - 22
  const meta = [runModel(a)]
  if (a.round > 1) meta.push(`${s.round} ${a.round}`)
  if (a.status === 'failed') meta.push(s.failed)
  const barW = textW
  const progress = progressOf(a)
  const stats = `${s.ctx} ${ctx}% · ${fmtTokens(a.contextTokens)}  ≈${fmtCost(a.costUsd)}  ${fmtTime(elapsed(a, at))}`
  const steps = a.stepTotal ? `${stepsDone(a)}/${a.stepTotal}${a.stepNote ? ' · ' + a.stepNote : ''}` : ''
  const stepsW = Math.max(0, barW - textWidth(stats, 11) - 12)
  // Without reported steps the bar falls back to the context, drawn grey.
  const fillW = Math.round(barW * (progress ?? ctx / 100))
  return svg(
    W,
    66,
    `${rowCrab(W, 0, 14, drawnCostume(a), false, a.status === 'running')}
<text class="t" ${startText(W, 42, 18)} font-family="${FONT}" font-size="13" font-weight="600">${xml(fitText(a.description || a.type, 13, textW))}</text>
<text ${startText(W, 42, 34)} font-family="${FONT}" font-size="11"><tspan fill="${color}">${xml(savvy === 'other' ? a.type : tierWord(savvy))}</tspan><tspan class="s">  ${xml(meta.join('  ·  '))}</tspan></text>
${steps && stepsW > 30 ? `<text class="t" ${startText(W, 42, 49)} font-family="${FONT}" font-size="11" font-variant-numeric="tabular-nums">${xml(fitText(steps, 11, stepsW))}</text>` : ''}
<text class="s" ${endText(W, 42 + barW, 49, true)} font-family="${FONT}" font-size="11" font-variant-numeric="tabular-nums">${stats}</text>
<rect class="k" x="${mx(W, 42, barW)}" y="55" width="${barW}" height="4" rx="2"/><rect${progress === null ? ' class="m"' : ''} x="${mx(W, 42, fillW)}" y="55" width="${fillW}" height="4" rx="2"${progress === null ? '' : ` fill="${color}"`}/>
${statusMark(mx(W, W - 8), 16, a.status, color)}
<line class="ln" x1="0" y1="65.5" x2="${W}" y2="65.5"/>`,
  )
}

const plannedSvg = (W: number, p: Planned): string => {
  const tier = p.tier in TIER_COLOR ? p.tier : 'other'
  const color = colorOf(tier)
  const textW = W - 42 - 22
  const meta = [tierModel(tier)]
  if (p.after.length) meta.push(`${tr().after} ${p.after.join(', ')}`)
  return svg(
    W,
    46,
    `${rowCrab(W, 0, 6, tier, true)}
<text class="s" ${startText(W, 42, 18)} font-family="${FONT}" font-size="13" font-weight="600">${xml(fitText(`${p.n}. ${p.title}`, 13, textW))}</text>
<text ${startText(W, 42, 34)} font-family="${FONT}" font-size="11"><tspan fill="${color}">${xml(tierWord(tier))}</tspan><tspan class="m">  ${xml(meta.filter(Boolean).join('  ·  '))}</tspan></text>
${statusMark(mx(W, W - 8), 16, 'planned', color)}
<line class="ln" x1="0" y1="45.5" x2="${W}" y2="45.5"/>`,
  )
}

const compactSvg = (W: number, list: AgentRun[], planned: Planned[], t: ReturnType<typeof totals>): string => {
  const icons = [
    ...list.filter(a => a.status === 'running').map(a => ({ k: runCostume(a), c: colorOf(runTier(a)), s: 'running', dim: false })),
    ...list.filter(a => a.status !== 'running').map(a => ({ k: drawnCostume(a), c: colorOf(runTier(a)), s: a.status, dim: false })),
    ...planned.map(p => ({ k: p.tier in TIER_COLOR ? p.tier : 'other', c: colorOf(p.tier), s: 'planned', dim: true })),
  ]
  const fit = Math.max(1, Math.floor((W - 150) / 36))
  const shown = icons.slice(0, fit)
  const more = icons.length - shown.length
  const body = shown
    .map((ic, i) => rowCrab(W, i * 36, 0, ic.k, ic.dim, ic.s === 'running') + (ic.s === 'running' ? `<circle class="live" cx="${mx(W, i * 36 + 32)}" cy="4" r="3" fill="${ic.c}"/>` : ''))
    .join('')
  const x = shown.length * 36 + (more ? 4 : 0)
  return svg(
    W,
    32,
    `${body}${more ? `<text class="s" ${startText(W, x, 21, false)} font-family="${FONT}" font-size="12">+${more}</text>` : ''}
<text class="s" ${endText(W, W, 21)} font-family="${FONT}" font-size="12" font-variant-numeric="tabular-nums">≈${fmtCost(t.cost)} · ${fmtTokens(t.tokens)} · ${fmtTime(t.time)}</text>`,
  )
}

// --- terminal drawing: the same rows in text.

// The terminal's progress bar, three eighths of a cell tall as the desktop's is a thin
// strip under the text: the filled part and the rest.
const thinBar = (pct: number, width: number): [string, string] => {
  const filled = Math.max(0, Math.min(width, Math.round((width * pct) / 100)))
  return ['▃'.repeat(filled), '▃'.repeat(width - filled)]
}
const BAR_REST = '#3c3c3a'

const STATUS_GLYPH: Record<string, string> = { running: '●', done: '✓', failed: '✗', planned: '◷' }

// Opens the agents pane, or closes it when it is up; true when it ends up open.
async function togglePane($: EngineInterface): Promise<boolean> {
  const isOpen = (await $.ui.panes()).some(p => p.id === PANE)
  if (isOpen) {
    await $.ui.close({ id: PANE })
    return false
  }
  const at = await $.clock.now()
  await update($, now, () => at)
  await $.ui.open({ id: PANE, title: tr().pane, columns: DOCK_COLUMNS })
  return true
}

async function autoOpen($: EngineInterface, key: string): Promise<void> {
  const p = await read($, panel)
  if (p.autoOpenedFor === key) return
  await update($, panel, prev => ({ ...prev, autoOpenedFor: key }))
  void $.ui.open({ id: PANE, title: tr().pane, columns: DOCK_COLUMNS })
}

export const register: Register = (on, options) => {
  crabMode = crabModeOf(options.terminalCrabs)
  // Off by default (D13): JD kept the one-row band with no character after trying 4, 3 and 2 rows.
  bandMascot = options.bandMascot === 'on'
  agentTiers = agentTiersOf(options.costumes)
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    lang = await detectLang($, options.language)
    estilo = await leerEstilo($)
    await $.tool.register({
      name: 'progress',
      description:
        'Report /savvy-flow progress to the progress bar above the prompt and the agents panel. ' +
        'Call it after presenting the plan (title, total, tasks, phase "delegate"), each time a task is accepted (done), ' +
        'when switching phase or re-planning (tasks), and once at the end with finished: true. Fields left out keep their previous value. ' +
        'For the main session only: a call from a subagent is ignored (workers report with `step`).',
      inputSchema: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short name of the overall task, a few words.' },
          total: { type: 'integer', minimum: 0, description: 'Number of planned worker tasks.' },
          done: { type: 'integer', minimum: 0, description: 'Number of tasks accepted after review.' },
          phase: { type: 'string', enum: [...PHASES] },
          finished: { type: 'boolean', description: 'True once the flow is closed.' },
          tasks: {
            type: 'array',
            description:
              'The planned worker tasks in order, numbered from 1. Each title must equal the Agent tool `description` the task will be delegated with, so the panel can match runs to tasks.',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'A few words; reused verbatim as the Agent description.' },
                tier: { type: 'string', enum: [...TIERS] },
                after: { type: 'array', items: { type: 'integer' }, description: 'Numbers of the tasks this one waits for.' },
              },
              required: ['title', 'tier'],
            },
          },
        },
      },
    })
    await $.tool.register({
      name: 'step',
      description:
        'For savvy-flow workers: report progress on your own task to the agents panel. ' +
        'Right after reading the brief, call it with `total` (your plan in 3-8 steps) and `done: 0`; ' +
        'call it again as each step finishes. Cheap and silent: it only draws a bar.',
      inputSchema: {
        type: 'object',
        properties: {
          done: { type: 'integer', minimum: 0, description: 'Steps finished so far.' },
          total: { type: 'integer', minimum: 1, description: 'Steps planned; may change if the plan changes.' },
          note: { type: 'string', description: 'The step in progress, a few words.' },
        },
        required: ['done'],
      },
      // In every agent's tool list, not behind ToolSearch: workers do not go looking for it.
      isDeferred: false,
    })
    await $.command.register({
      name: 'agents-info',
      description: 'Show or hide the panel of subagents: running, finished and planned, with model, context, cost and time',
    })

    // Rereads the style `/estilo` writes; a change redraws the panel and the band.
    $.clock.every(ESTILO_MS, () => {
      void (async () => {
        const leido = await leerEstilo($)
        if (leido === estilo) return
        estilo = leido
        const at = await $.clock.now()
        await update($, now, () => at)
      })().catch(() => undefined)
    })
    // Ticks the running agents' clocks; quiet when nothing runs.
    $.clock.every(1000, () => {
      void (async () => {
        const list = await read($, agents)
        if (!list.some(a => a.status === 'running')) return
        const at = await $.clock.now()
        await update($, now, () => at)
      })()
    })
    // Walks the running agents' terminal crabs: each frame blitted into its Raster, no redraw, and
    // only when its frame changed. The band's mascot and spinner keep their 250 ms frames. Where none
    // is mounted (the desktop, a closed panel) the blit is denied.
    const blitSiCambia = async (requestId: string, key: string, id: string, cells: () => Cells['cells']): Promise<void> => {
      if (pintado.get(key) === id) return
      const r = await $.ui.blit({ requestId, key, cells: cells() }).catch(() => undefined)
      if (r && !r.deny) pintado.set(key, id)
    }
    const tic = async (): Promise<void> => {
      let ms = 0
      try {
        ms = await $.clock.now()
        // The band's mascot moves all the time it shows, agents running or not.
        if (mascotShown && bandRequestId) {
          const f = frameAt(ms)
          await blitSiCambia(bandRequestId, BAND_MASCOT_KEY, `${f}`, () => mascotCells(f).cells)
        }
        const list = await read($, agents)
        const running = list.filter(a => a.status === 'running')
        if (!running.length) return
        if (bandRequestId) {
          const paso = Math.floor(ms / FRAME_MS) % SPIN_PATH.length
          await blitSiCambia(bandRequestId, BAND_SPIN_KEY, `${paso}`, () => spinnerCells(paso).cells)
        }
        if (crabMode === 'off') return
        const isMini = crabMode === 'row'
        for (const a of running) {
          const costume = runCostume(a)
          const frame = crabFrame(a, costume, isMini, ms, running.length)
          const id = `${costume}|${typeof frame === 'object' ? `${frame.fase}${frame.n}` : frame}|${isMini}`
          await blitSiCambia(PANE, crabKey(a), id, () => crabCells(costume, frame, isMini).cells)
        }
      } finally {
        $.clock.after(ESCENA_TIC_MS - (ms % ESCENA_TIC_MS) + TIC_MARGEN_MS, () => void tic().catch(() => undefined))
      }
    }
    void tic().catch(() => undefined)
    return started
  })

  on('command.run', { command: 'agents-info' }, async ($, e) => {
    // `/agents-info open` opens the panel, or brings it forward from behind another tab, without toggling it.
    if ((e.args ?? '').trim() === 'open') {
      const at = await $.clock.now()
      await update($, now, () => at)
      await $.ui.open({ id: PANE, title: tr().pane, columns: DOCK_COLUMNS })
      return { text: tr().opened }
    }
    const isOpen = await togglePane($)
    return { text: isOpen ? tr().opened : tr().closed }
  })

  on('tool.call', { tool: TOOL }, async ($, e) => {
    // The flow is the main session's: a call from a worker's loop carries its agentId
    // and changes nothing, or any subagent could rename, finish or reset the flow.
    if (e.agentId) return { result: 'ignored: only the main session reports the flow' }
    const input = e as unknown as ProgressInput
    const prev = await read($, flow)
    if (isNewFlow(prev, input) && input.title !== undefined) {
      // A new flow starts with a clean list; agents still running stay.
      await update($, agents, list => list.filter(a => a.status === 'running'))
    }
    const next = await update($, flow, p => merge(p, input))
    if (next && input.tasks?.length) await autoOpen($, next.title)
    return { result: `ok: ${label(next ?? blank())}` }
  })

  // A worker's own progress: the call runs in the worker's loop, so agentId names it.
  on('tool.call', { tool: STEP_TOOL }, async ($, e) => {
    const input = e as unknown as { done?: number; total?: number; note?: string }
    const agentId = e.agentId
    if (!agentId) return { result: 'ignored: only subagents report steps' }
    let matched = false
    await update($, agents, list =>
      list.map(a => {
        if (a.agentId !== agentId) return a
        matched = true
        const total = Math.max(0, Math.round(input.total ?? a.stepTotal ?? 0))
        const done = Math.max(0, Math.round(input.done ?? a.stepDone ?? 0))
        return { ...a, stepTotal: total, stepDone: total ? Math.min(total, done) : done, stepNote: input.note?.trim() || undefined }
      }),
    )
    return { result: matched ? 'ok' : `ignored: no panel row for agent ${agentId}` }
  })

  // Safety net: worker launches move the faint layer even if the orchestrator forgets to report.
  on('tool.call', { tool: 'Agent' }, async ($, e, next) => {
    const type = String(e.subagent_type ?? '')
    if (!type.startsWith('savvy-')) return next(e)

    await update($, flow, prev => {
      const base = prev && !prev.isFinished ? { ...blank(), ...prev } : blank()
      return { ...base, running: base.running + 1, phase: base.phase === 'plan' ? 'delegate' : base.phase }
    })
    try {
      return await next(e)
    } finally {
      await update($, flow, prev => (prev ? { ...prev, running: Math.max(0, prev.running - 1) } : prev))
    }
  })

  on('agent.spawn', async ($, e, next) => {
    const isSavvy = e.subagentType.startsWith('savvy-')
    const brief = isSavvy ? STEP_BRIEF : options.reportSteps === 'any' ? STEP_BRIEF_ANY : ''
    const isUnbriefed = brief !== '' && !e.prompt.includes(STEP_TOOL)
    const started = await next(isUnbriefed ? { ...e, prompt: e.prompt + brief } : e)
    if (started.deny !== undefined) return started

    const at = await $.clock.now()
    await update($, agents, list => {
      const round = 1 + list.filter(a => norm(a.description) === norm(e.description) && e.description).length
      const run: AgentRun = {
        id: started.agentId ?? e.tool_use_id,
        agentId: started.agentId,
        type: e.subagentType,
        description: e.description,
        model: started.model,
        status: 'running',
        startedAt: at,
        contextTokens: 0,
        contextMax: windowOf(started.model),
        tokens: 0,
        costUsd: 0,
        steps: 0,
        round,
      }
      return [...list.filter(a => a.id !== run.id), run].slice(-200)
    })
    await update($, now, () => at)
    if (e.subagentType.startsWith('savvy-')) {
      const f = await read($, flow)
      await autoOpen($, f && !f.isFinished ? f.title : 'savvy-flow')
    } else if (options.autoOpen === 'any') {
      await autoOpen($, 'any-agent')
    } else if (options.autoOpen === 'always') {
      // Each batch opens it: an agent that starts with no other running begins one. A
      // panel the person closes mid-batch stays closed until the next batch.
      const others = (await read($, agents)).filter(a => a.status === 'running' && a.id !== (started.agentId ?? e.tool_use_id))
      if (!others.length) await autoOpen($, `batch-${started.agentId ?? e.tool_use_id}`)
    }
    return started
  })

  // Each model request of a subagent: live context, tokens and cost.
  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)
    const agentId = e.agentId
    const usage = result.usage
    if (!agentId || !usage) return result

    const model = usage.model || e.model
    await update($, agents, list =>
      list.map((a): AgentRun =>
        a.agentId !== agentId
          ? a
          : {
              ...a,
              model,
              effort: typeof e.effort === 'string' ? e.effort : a.effort,
              status: 'running',
              endedAt: undefined,
              contextTokens:
                (usage.input_tokens || 0) +
                (usage.cache_read_input_tokens || 0) +
                (usage.cache_creation_input_tokens || 0) +
                (usage.output_tokens || 0),
              contextMax: windowOf(model),
              tokens:
                a.tokens +
                (usage.input_tokens || 0) +
                (usage.output_tokens || 0) +
                (usage.cache_read_input_tokens || 0) +
                (usage.cache_creation_input_tokens || 0),
              costUsd: a.costUsd + costOf(model, usage, true),
              steps: a.steps + 1,
            },
      ),
    )
    return result
  })

  on('turn.complete', async ($, e, next) => {
    const agentId = e.agentId
    if (agentId) {
      const at = await $.clock.now()
      await update($, agents, list =>
        list.map((a): AgentRun => {
          if (a.agentId !== agentId) return a
          // A run whose steps went unseen still gets the turn's own sum.
          const fallback = a.steps === 0 && e.usage
          return {
            ...a,
            status: e.reason === 'answer' ? 'done' : 'failed',
            endedAt: at,
            ...(fallback && e.usage
              ? {
                  model: e.usage.model || a.model,
                  tokens:
                    e.usage.input_tokens +
                    e.usage.output_tokens +
                    e.usage.cache_read_input_tokens +
                    e.usage.cache_creation_input_tokens,
                  costUsd: costOf(e.usage.model || a.model, e.usage, false),
                }
              : {}),
          }
        }),
      )
      await update($, now, () => at)
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    pintado.clear()
    const s = tr()
    const ui = $.ui.resolve(e)
    const { Box, Text, Button } = ui
    const list = await read($, agents)
    const f = await read($, flow)
    const p: Panel = await read($, panel)
    const at = Math.max(await read($, now), ...list.map(a => a.startedAt), 0)

    const running = list.filter(a => a.status === 'running').reverse()
    const finished = list.filter(a => a.status !== 'running').reverse()
    const planned = plannedOf(f, list)
    const t = totals(list, at)
    // The pane's title says "Agents"; inside, only the flow's own name.
    const title = f && !f.isFinished ? f.title : ''

    const toggleCompact = (
      <Button
        key="compact"
        label={p.isCompact ? s.expand : s.collapse}
        plain
        onPress={() => update($, panel, prev => ({ ...prev, isCompact: !prev.isCompact }))}
      />
    )
    const toggleDone = (
      <Button
        key="done"
        label={`${p.isDoneCollapsed ? (isRtl() ? '◂' : '▸') : '▾'} ${s.finished} · ${finished.length}`}
        plain
        onPress={() => update($, panel, prev => ({ ...prev, isDoneCollapsed: !prev.isDoneCollapsed }))}
      />
    )
    const isEmpty = list.length === 0 && planned.length === 0
    const summary = `≈${fmtCost(t.cost)}, ${fmtTokens(t.tokens)} ${s.tokensWord}, ${fmtTime(t.time)}`

    if (e.surface === 'desktop' && 'Svg' in ui) {
      const { Svg } = ui
      const W = Math.max(240, Math.min(900, (e.props.bodyColumns || 40) * 8 - 8))
      const section = (key: string, text: string) => (
        <Text key={key} dimColor>
          {text}
        </Text>
      )

      // In Hebrew the column hugs the right edge: section heads and buttons right-aligned.
      const align = isRtl() ? 'flex-end' : undefined
      if (p.isCompact) {
        return (
          <Box flexDirection="column" gap={1} alignItems={align}>
            <Svg source={compactSvg(W, list, planned, t)} alt={`${list.length} ${s.agentsCount}, ${summary}`} width={W} height={32} />
            {toggleCompact}
          </Box>
        )
      }
      const shownDone = p.isDoneCollapsed ? 0 : finished.length
      const lines = 1 + (isEmpty ? 1 : 0) + (running.length > 0 ? 1 : 0) + (finished.length > 0 ? 1 : 0) + (planned.length > 0 ? 1 : 0)
      const gridH = headerHeight(title) + lines * LINE_H + (running.length + shownDone) * 66 + planned.length * 46
      return (
        <Box flexDirection="column">
          {/* The grid sizes the pane; the content is placed over it, as an
              absolute Box paints over the siblings before it. */}
          {gridTiles(gridH).map((tileH, i) => (
            <Svg key={`grid-${i}`} source={gridSvg(W, tileH)} alt="dotted grid" width={W} height={tileH} />
          ))}
          <Box flexDirection="column" position="absolute" top={0} left={0} right={0} alignItems={align}>
            <Svg source={headerSvg(W, title, t)} alt={title ? `${title}: ${summary}` : summary} width={W} height={headerHeight(title)} />
            {toggleCompact}
            {isEmpty && <Text dimColor>{s.empty}</Text>}
            {running.length > 0 && section('h-run', `${s.running} · ${running.length}`)}
            {running.map(a => (
              <Svg key={a.id} source={agentSvg(W, a, at)} alt={`${a.description}: ${modelName(a.model)}, ${s.isRunning}`} width={W} height={66} />
            ))}
            {finished.length > 0 && toggleDone}
            {!p.isDoneCollapsed &&
              finished.map(a => (
                <Svg key={a.id} source={agentSvg(W, a, at)} alt={`${a.description}: ${modelName(a.model)}, ${s.isFinished}`} width={W} height={66} />
              ))}
            {planned.length > 0 && section('h-plan', `${s.planned} · ${planned.length}`)}
            {planned.map(pl => (
              <Svg key={`plan-${pl.n}`} source={plannedSvg(W, pl)} alt={`${pl.n}. ${pl.title}: ${s.isPlanned}`} width={W} height={46} />
            ))}
          </Box>
        </Box>
      )
    }

    // Terminal: the same content in text rows, with pixel crabs where the
    // surface has a Raster and the panel has room for them.
    const cols = Math.max(24, e.props.bodyColumns || 40)
    const Raster = e.surface === 'terminal' && 'Raster' in ui ? ui.Raster : null
    const hasRowCrabs = Raster !== null && crabMode === 'row' && cols >= ROW_CRAB.columns + 1 + ROW_TEXT_MIN
    const stageFits = Math.floor((cols + 1) / (STAGE_CRAB.columns + 1))
    const hasStage = Raster !== null && crabMode === 'stage' && stageFits > 0 && running.length > 0
    const textCols = hasRowCrabs ? cols - ROW_CRAB.columns - 1 : cols
    // The bar spans the text column, as the desktop's spans the row.
    const barW = Math.max(6, textCols - (hasRowCrabs ? 0 : 2))
    const crabOf = (a: AgentRun, size: typeof ROW_CRAB) => {
      const costume = drawnCostume(a)
      const isMini = size === ROW_CRAB
      const frame = a.status === 'running' ? crabFrame(a, costume, isMini, at, running.length) : null
      return (
        Raster && (
          <Raster
            key={crabKey(a)}
            columns={size.columns}
            rows={size.rows}
            cells={crabCells(costume, frame, isMini, false, a.status === 'failed' && !isSkull(a)).cells}
          />
        )
      )
    }
    const row = (a: AgentRun) => {
      // As the desktop draws a row: the tier word in its color (for an agent that is
      // not a savvy worker, its type, in the color of its model and effort), the model
      // muted, the task's steps, and a bar in the tier's color.
      const savvy = tierOf(a.type)
      const tier = runTier(a)
      const color = colorOf(tier)
      const ctx = ctxOf(a)
      const progress = progressOf(a)
      const n = list.indexOf(a) + 1
      const [filled, rest] = thinBar(progress === null ? ctx : progress * 100, barW)
      const steps = a.stepTotal ? `${stepsDone(a)}/${a.stepTotal}${a.stepNote ? ' · ' + a.stepNote : ''}` : ''
      const stats = `${s.ctx} ${ctx}% · ${fmtTokens(a.contextTokens)}  ≈${fmtCost(a.costUsd)}`
      const indent = hasRowCrabs ? '' : '  '
      const lines = (
        <Box flexDirection="column" flexGrow={1}>
          <Box flexDirection="row" justifyContent="space-between" gap={1}>
            <Text wrap="truncate-end">
              {!hasRowCrabs && <Text color={color}>▣ </Text>}
              <Text bold>
                {n}. {a.description || a.type}
              </Text>
              <Text color={a.status === 'failed' ? 'red' : a.status === 'done' ? 'green' : color}> {STATUS_GLYPH[a.status]}</Text>
            </Text>
            <Text dimColor>{fmtTime(elapsed(a, at))}</Text>
          </Box>
          <Text wrap="truncate-end">
            {indent}
            <Text color={color}>{savvy === 'other' ? a.type : tierWord(savvy)}</Text>
            <Text dimColor>
              {'  '}
              {runModel(a)}
              {a.round > 1 ? ` · ${s.round} ${a.round}` : ''}
            </Text>
          </Text>
          <Box flexDirection="row" justifyContent="space-between" gap={2}>
            <Text wrap="truncate-end">
              {indent}
              {steps}
            </Text>
            <Text dimColor>{stats}</Text>
          </Box>
          <Text wrap="truncate-end">
            {indent}
            <Text color={a.status === 'failed' ? 'red' : progress === null ? TIER_COLOR.other : color}>{filled}</Text>
            <Text color={BAR_REST}>{rest}</Text>
          </Text>
        </Box>
      )
      if (!hasRowCrabs)
        return (
          <Box key={a.id} marginBottom={ROW_GAP}>
            {lines}
          </Box>
        )
      return (
        <Box key={a.id} flexDirection={isRtl() ? 'row-reverse' : 'row'} gap={1} marginBottom={ROW_GAP}>
          {crabOf(a, ROW_CRAB)}
          {lines}
        </Box>
      )
    }

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" justifyContent="space-between">
          <Text bold wrap="truncate-end">
            {title}
          </Text>
          {toggleCompact}
        </Box>
        <Text dimColor>
          ≈{fmtCost(t.cost)} · {fmtTokens(t.tokens)} {s.tokensWord} · {fmtTime(t.time)}
        </Text>
        {hasStage && !p.isCompact && (
          <Box flexDirection={isRtl() ? 'row-reverse' : 'row'} gap={1} marginTop={1}>
            {running.slice(0, stageFits).map(a => (
              <Box key={`stage-${a.id}`} flexDirection="column" width={STAGE_CRAB.columns}>
                {crabOf(a, STAGE_CRAB)}
                <Text color={colorOf(tierOf(a.type))} wrap="truncate-end">
                  {a.description || a.type}
                </Text>
              </Box>
            ))}
          </Box>
        )}
        {p.isCompact ? (
          <Text wrap="truncate-end">
            {[...running, ...finished].map(a => (
              <Text key={a.id} color={colorOf(tierOf(a.type))}>
                {STATUS_GLYPH[a.status]}{' '}
              </Text>
            ))}
            {planned.map(pl => (
              <Text key={`plan-${pl.n}`} dimColor>
                ◷{' '}
              </Text>
            ))}
          </Text>
        ) : (
          <Box flexDirection="column" marginTop={1}>
            {isEmpty && <Text dimColor>{s.empty}</Text>}
            {running.length > 0 && (
              <Box marginBottom={1}>
                <Text dimColor>
                  {s.running} · {running.length}
                </Text>
              </Box>
            )}
            {running.map(row)}
            {finished.length > 0 && <Box marginBottom={p.isDoneCollapsed ? 0 : 1}>{toggleDone}</Box>}
            {!p.isDoneCollapsed && finished.map(row)}
            {planned.length > 0 && (
              <Box marginBottom={1}>
                <Text dimColor>
                  {s.planned} · {planned.length}
                </Text>
              </Box>
            )}
            {planned.map(pl => {
              const tier = pl.tier in TIER_COLOR ? pl.tier : 'other'
              const lines = (
                <Box flexDirection="column" flexGrow={1}>
                  <Text dimColor wrap="truncate-end">
                    {!hasRowCrabs && <Text color={colorOf(tier)}>▢ </Text>}
                    {pl.n}. {pl.title} ◷
                  </Text>
                  <Text wrap="truncate-end">
                    {hasRowCrabs ? '' : '  '}
                    <Text color={colorOf(tier)}>{tierWord(tier)}</Text>
                    <Text dimColor>
                      {'  '}
                      {tierModel(tier)}
                      {pl.after.length ? ` · ${s.after} ${pl.after.join(', ')}` : ''}
                    </Text>
                  </Text>
                </Box>
              )
              // A planned task's crab stands faded in its tier's costume, as on the desktop.
              return Raster && hasRowCrabs ? (
                <Box key={`plan-${pl.n}`} flexDirection={isRtl() ? 'row-reverse' : 'row'} gap={1} marginBottom={ROW_GAP}>
                  <Raster key={`crab-plan-${pl.n}`} columns={ROW_CRAB.columns} rows={ROW_CRAB.rows} cells={crabCells(tier, null, true, true).cells} />
                  {lines}
                </Box>
              ) : (
                <Box key={`plan-${pl.n}`} marginBottom={1}>
                  {lines}
                </Box>
              )
            })}
          </Box>
        )}
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    pintado.clear()
    const reported = await read($, flow)
    const list = await read($, agents)
    // With no savvy flow, `band: any` draws the running batch of agents instead.
    const batch = reported === null && options.band === 'any' ? currentBatch(list) : []
    const isBatch = batch.some(a => a.status === 'running')
    const f = reported ?? (isBatch ? batchFlow(batch, tr().pane) : null)
    if (f === null || e.props.hasSurvey) {
      mascotShown = false
      return next(e)
    }
    // Draw this row with the other mods' bands beneath it. Claude Code's own placeholder ({ type: 'engine' }) is
    // never nested: the desktop drops a band that nests it.
    const drawn = await Promise.resolve(next(e)).catch(() => null)
    const below = drawn && typeof drawn === 'object' && (drawn as { type?: string }).type !== 'engine' ? drawn : null

    const ui = $.ui.resolve(e)
    const { Box, Text, Button } = ui
    const crew = isBatch ? batch.length : list.length + plannedOf(f, list).length
    const isWorking = list.some(a => a.status === 'running')
    const crewButton = (
      <Button key="savvy-agents" label={`×${crew}`} plain onPress={() => void togglePane($)} />
    )
    const percent = `${Math.round(ratio(f) * 100)}%`
    const dismiss = (
      <Button
        key="savvy-dismiss"
        label="✕"
        plain
        role="dismiss"
        onPress={() => update($, flow, () => null)}
      />
    )

    // The terminal's element table is completed with an `Svg` that draws nothing: test the surface too.
    if (e.surface !== 'terminal' && 'Svg' in ui) {
      mascotShown = false
      const { Svg } = ui
      // About 8 CSS px per reported column; the rest is the count, the dismiss
      // and their gaps. No floor above the slot: a row wider than it would wrap.
      const width = Math.max(180, Math.min(1600, (e.props.bodyColumns || 100) * 8 - 96))
      return (
        <Box flexDirection="column">
          <Box flexDirection={isRtl() ? 'row-reverse' : 'row'} alignItems="center" gap={1}>
            <Svg source={rowSvg(f, width, isWorking)} alt={`${f.title}: ${label(f)}, ${percent}`} width={width} height={H} />
            {crewButton}
            {!isBatch && dismiss}
          </Box>
          {below}
        </Box>
      )
    }

    const cols = e.props.bodyColumns
    const titleW = Math.max(8, Math.min(30, f.title.length + 2, Math.floor(cols / 3)))
    const width = Math.max(6, Math.min(40, cols - titleW - 32))
    // Where the terminal has a Raster: the desktop's band, cell by cell.
    if (e.surface === 'terminal' && 'Raster' in ui) {
      const { Raster } = ui
      const nowMs = await read($, now)
      const hasMascot = bandMascot && cols >= MASCOT_MIN_COLUMNS
      mascotShown = hasMascot
      const trackW = Math.max(12, cols - titleW - 22 - (hasMascot ? BAND_MASCOT.columns + 1 : 0))
      const track = bandTrackCells(f, trackW, Math.floor(nowMs / 1000))
      bandRequestId = e.requestId
      const spin = spinnerCells(isWorking ? Math.floor((await read($, now)) / FRAME_MS) % SPIN_PATH.length : null)
      const row = (
        <Box flexDirection="row" gap={1}>
          <Box width={titleW} flexShrink={0}>
            <Text color={accentOf(f)}>● </Text>
            <Text bold wrap="truncate-end">
              {f.title}
            </Text>
          </Box>
          <Raster key="band-track" columns={track.columns} rows={1} cells={track.cells} />
          <Text dimColor>{percent}</Text>
          <Raster key={BAND_SPIN_KEY} columns={spin.columns} rows={1} cells={spin.cells} />
          {crewButton}
          {!isBatch && dismiss}
        </Box>
      )
      const mascot = mascotCells(frameAt(nowMs))
      return (
        <Box flexDirection="column">
          {hasMascot ? (
            <Box flexDirection="row" alignItems="center" gap={1}>
              {row}
              <Raster key={BAND_MASCOT_KEY} columns={BAND_MASCOT.columns} rows={BAND_MASCOT.rows} cells={mascot.cells} />
            </Box>
          ) : (
            row
          )}
          {below}
        </Box>
      )
    }
    return (
      <Box flexDirection="column">
        <Box flexDirection="row" gap={2}>
          <Box width={titleW} flexShrink={0}>
            <Text color={accentOf(f)}>● </Text>
            <Text wrap="truncate-end">{f.title}</Text>
          </Box>
          <Text color={accentOf(f)}>{barText(f, width)}</Text>
          <Text bold>{label(f)}</Text>
          <Text dimColor>{percent}</Text>
          <Text color={CLAY}>▣</Text>
          {crewButton}
          {!isBatch && dismiss}
        </Box>
        {below}
      </Box>
    )
  })
}
