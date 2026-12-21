import { create } from 'zustand'
import { z } from 'zod'
import { storage } from './services'
import { migrate, pack, ends as endings, badges, ending, type Save } from './engine'
const settings = z.object({
  music: z.number(),
  fx: z.number(),
  speed: z.number(),
  on: z.boolean(),
  reduce: z.boolean(),
})
const album = z.object({
  ends: z.array(
    z
      .number()
      .int()
      .min(0)
      .max(endings.length - 1),
  ),
  badges: z.array(z.string()),
})
function read<T>(key: string, parse: (a: unknown) => T, fallback: T): T {
  try {
    let v = storage.get(key)
    return v === null ? fallback : parse(v)
  } catch {
    error = 'Không đọc được dữ liệu ' + key + '. Hãy thử nhập bản lưu khác.'
    return fallback
  }
}
let error = ''
export const load = (key: string) => read<Save | null>(key, migrate, null)
const save = load('auto'),
  prefs = read('prefs', settings.parse, {
    music: 46,
    fx: 55,
    speed: 24,
    on: false,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }),
  collection = read('album', album.parse, { ends: [], badges: [] })
export const useGame = create(() => ({ save, prefs, collection, error }))
export function write(k: string, v: unknown) {
  try {
    storage.set(k, k === 'auto' || k.startsWith('slot') ? pack(v as Save) : v)
  } catch {
    useGame.setState({ error: 'Không ghi được dữ liệu. Hãy xuất bản lưu trước khi đóng trang.' })
  }
}
export function configure(p: Partial<typeof prefs>) {
  let prefs = { ...useGame.getState().prefs, ...p }
  write('prefs', prefs)
  useGame.setState({ prefs })
}
export function commit(save: Save) {
  let c = useGame.getState().collection,
    g = save.g
  let ends = [...new Set([...c.ends, ...(g.flags.finished ? [ending(g)] : [])])]
  let collection = {
    ends,
    badges: [
      ...new Set([
        ...c.badges,
        ...badges(g),
        ...(ends.length === endings.length ? ['Khám phá mọi ngã rẽ'] : []),
      ]),
    ],
  }
  write('auto', save)
  write('album', collection)
  useGame.setState({ save, collection })
}
