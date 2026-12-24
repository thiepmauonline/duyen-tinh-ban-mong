import { z } from 'zod'
import branchSource from './branches.txt?raw'
import source from './stories.txt?raw'
import { cast } from '../engine'

const condition = /^\?(\d+)=(\d+) /
type Rule = { beat: number; pick: number }
function splitRule(value: string) {
  const match = value.match(condition)
  return {
    rule: match ? { beat: +match[1], pick: +match[2] } : null,
    value: value.replace(condition, ''),
  }
}

const speaker = z.enum(['n', 'p', 'q'])
export type Speaker = z.infer<typeof speaker>
function stage(token: string) {
  const bg = Number(token.slice(0, -1))
  if (!Number.isInteger(bg) || bg < 0 || bg > 24) throw Error('Sai nền ' + token)
  return { bg, speaker: speaker.parse(token.at(-1)) }
}
function reaction(token: string) {
  if (token[1] !== ':') throw Error('Thiếu vai cho phản hồi ' + token)
  return { reply: speaker.parse(token[0]), result: token.slice(2) }
}

function parseBranches(lines: string[], ends: Beat['choices'], length: number) {
  const layers: Beat[][] = Array.from({ length }, () => [])
  for (const line of lines) {
    const [intro, ...choices] = line.split('|')
    const [depth, key, bg, ...text] = intro.split(' ')
    const layer = layers[+depth]
    if (layer.some((row) => row.key === key)) throw Error('Trùng cảnh ' + key)
    layer.push({
      key,
      ...stage(bg),
      text: text.join(' '),
      rule: null,
      choices: choices.map((choice) => {
        const [label, result, next] = choice.split('~')
        if (+depth === length - 1) {
          const end = ends[Number(result)]
          if (!end || next) throw Error('Sai kết thúc ' + choice)
          return { ...end, label, rule: null }
        }
        const target = next ?? result
        if (!target) throw Error('Thiếu đích đến ' + choice)
        const echo = next ? reaction(result) : { result: '', reply: null }
        return { label, ...echo, next: target, rule: null, ending: null }
      }),
    })
  }
  return layers
}
const branches = new Map(
  branchSource
    .trim()
    .replaceAll('\r', '')
    .split(/^# /m)
    .slice(1)
    .map((block) => {
      const [id, ...lines] = block.trim().split('\n')
      return [Number(id), lines] as const
    }),
)

function parse(block: string) {
  const [header, ...lines] = block.trim().split('\n')
  const [id, title, genre, bg, person, teaser] = header.split('|')
  const beats: Beat[][] = []
  for (const line of lines) {
    const { rule, value } = splitRule(line)
    const [intro, ...choices] = value.split('|')
    const space = intro.indexOf(' ')
    const beat = {
      ...stage(intro.slice(0, space)),
      text: intro.slice(space + 1),
      rule,
      choices: choices.map((choice) => {
        const [label, ...parts] = choice.split('~')
        const { rule, value } = splitRule(label)
        return {
          label: value,
          rule,
          ...reaction(parts.at(-1)!),
          ending: parts.length === 2 ? parts[0] : null,
        }
      }),
    }
    if (rule) beats.at(-1)!.unshift(beat)
    else beats.push([beat])
  }
  const ends = beats.at(-1)![0].choices
  const routes = branches.get(Number(id))
  if (!routes) throw Error('Thiếu nhánh truyện ' + id)
  return {
    id: Number(id),
    teaser,
    title,
    genre,
    bg: Number(bg),
    person: Number(person),
    beats: parseBranches(routes, ends, beats.length),
    legacy: beats,
    ends,
  }
}
type Beat = {
  speaker: Speaker
  key?: string
  bg: number
  text: string
  rule: Rule | null
  choices: {
    reply: Speaker | null
    next?: string
    label: string
    result: string
    ending: string | null
    rule: Rule | null
  }[]
}
export const stories = source.replaceAll('\r', '').trim().split(/^# /m).slice(1).map(parse)
export type Story = (typeof stories)[number]
export const profile = z.object({
  name: z.string().trim().min(1).max(24),
  route: z.union([z.literal(0), z.literal(1)]),
})
export type Profile = z.infer<typeof profile>
const run = profile.extend({
  legacy: z.literal(true).optional(),
  picks: z.array(z.number().int().min(0).max(3)).max(8),
})
export type Run = z.infer<typeof run>
export function names(story: Story, route: number) {
  const offset = route === 0 ? 0 : 4
  return [story.person + offset, ((story.person + 1) % 4) + offset]
}
export function speakerInfo(story: Story, player: Profile, role: Speaker) {
  const [p, q] = names(story, player.route)
  if (role === 'n') return { name: player.name + ' · Bạn', id: 8 + player.route * 4 }
  const id = role === 'p' ? p : q
  return { name: String(cast[id][0]), id }
}
export function words(value: string, story: Story, player: Profile) {
  const [p, q] = names(story, player.route)
  const keys: Record<string, string> = {
    name: player.name,
    p: String(cast[p][0]),
    q: String(cast[q][0]),
  }
  return value.replace(/\{(name|p|q)\}/g, (_, key) => keys[key])
}

// Rules refer to a choice on the original row, never the same button on an alternate row.
export function trace(story: Story, picks: number[], legacy = false) {
  let key = 'start'
  const path: Beat[] = []
  const matches = (rule: Rule | null) =>
    !rule || (picks[rule.beat] === rule.pick && path[rule.beat]?.rule === null)
  for (const rows of legacy ? story.legacy : story.beats) {
    const row = rows.find((r) => (r.key ? r.key === key : matches(r.rule)))
    if (!row) throw Error('Không tìm thấy cảnh ' + key)
    const current = { ...row, choices: row.choices.filter((c) => matches(c.rule)) }
    const pick = picks[path.length]
    path.push(current)
    if (pick === undefined) break
    const choice = current.choices[pick]
    if (!choice) throw Error('Lựa chọn không hợp lệ')
    if (choice.next) key = choice.next
  }
  return path
}
export function endingId(story: Story, ending: string | null) {
  const id = story.ends.findIndex((c) => c.ending === ending)
  if (id < 0) throw Error('Không tìm thấy kết thúc')
  return id
}
const entry = z.object({ run, found: z.array(z.number().int().min(0).max(3)) })
const shelf = z.object({
  version: z.literal(3),
  player: profile.optional(),
  recent: z.number().int().optional(),
  books: z.record(z.string(), entry),
})
export type Shelf = z.infer<typeof shelf>
export function restore(raw: unknown, previous?: Profile): Shelf {
  if (raw == null) return { version: 3, player: previous, books: {} }
  const data = shelf.extend({ version: z.union([z.literal(1), z.literal(2), z.literal(3)]) }).parse(raw)
  const state: Shelf = { ...data, version: 3 }
  for (const [key, item] of Object.entries(state.books)) {
    const story = stories[+key]
    if (!story || String(story.id) !== key) throw Error('Không tìm thấy truyện')
    // Story 10 already used the current paths in v2. Its first choice was identical in v1.
    const oldPath =
      story.id === 10
        ? data.version === 1 && item.run.picks.length > 1
        : data.version < 3 && item.run.picks.length > 0
    if (oldPath) item.run.legacy = true
    trace(story, item.run.picks, item.run.legacy)
    item.found = [...new Set(item.found)]
  }
  return state
}
export function saveRun(state: Shelf, story: Story, run: Run): Shelf {
  const found = new Set(state.books[story.id]?.found)
  if (run.picks.length === story.beats.length) {
    const last = trace(story, run.picks, run.legacy).at(-1)!
    found.add(endingId(story, last.choices[run.picks.at(-1)!].ending))
  }
  return {
    version: 3,
    player: state.player ?? { name: run.name, route: run.route },
    recent: story.id,
    books: { ...state.books, [story.id]: { run, found: [...found] } },
  }
}
export function surprise(state: Shelf, exclude?: number) {
  const pool = stories.filter((s) => s.id !== exclude)
  const fresh = pool.filter((s) => !state.books[s.id])
  const incomplete = pool.filter((s) => state.books[s.id]?.run.picks.length < s.beats.length)
  const candidates = fresh.length ? fresh : incomplete.length ? incomplete : pool
  return candidates[Math.floor(Math.random() * candidates.length)]
}
