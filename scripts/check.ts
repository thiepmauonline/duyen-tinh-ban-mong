import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {
  chapter,
  ends,
  cast,
  ending,
  allowed,
  apply,
  start,
  begin,
  openings,
  recordChoice,
  settleChapter,
  format,
  limit,
  following,
} from '../src/engine'
const read = (path: string) => JSON.parse(fs.readFileSync(path, 'utf8'))
const books = [0, 1].map((r) =>
  Array.from({ length: 15 }, (_, i) => chapter.parse(read('src/story/' + r + '-' + i + '.json'))),
)
const unique = [...new Map(books.flat(2).map((s) => [JSON.stringify(s), s])).values()]
const seen = new Set<string>(),
  chosen = new Set<string>(),
  paths = new Set<number>()
let seed = 73
function random(max: number) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return Math.floor((seed / 4294967296) * max)
}
const count = (a: typeof unique) =>
  a.reduce((n, s) => n + (s.choices.length ? 3 + s.choices.length : 1), 0)
const selections = unique.filter((s) => s.choices.length)
console.log({
  chapters: books[0].length,
  routes: books.length,
  scenes: unique.length,
  choicePoints: selections.length,
  choices: unique.flatMap((s) => s.choices).length,
  uniqueNodes: count(unique),
  characters: cast.length,
  conditional: unique.filter((s) => s.when).length,
  reading: unique.length - selections.length,
})
const nodes = new Set<(typeof unique)[number]>()
for (const [r, book] of books.entries()) {
  console.log('Route', r, 'nodes', count(book.flat()))
  for (const [ch, scenes] of book.entries()) {
    assert.equal(scenes.length * 4, limit({ ...start('Đào', r), ch }))
    for (const s of scenes) {
      for (const str of [s.text, s.speech, ...s.choices.flatMap((c) => [c.label, c.result])])
        for (const tag of str.matchAll(/\{\w+\}/g))
          assert.notEqual(format(start('A', r), tag[0]), '?', tag[0])
    }
  }
}
const shared = ['date', 'verified', 'clear', 'kept', 'repair', 'balance']
const plans = [
  [...shared, 'focus2', 'invest', 'tour', 'propose', 'married'],
  [...shared, 'focus2', 'duet', 'wait'],
  [...shared, 'focus1', 'wait'],
  [...shared, 'focus0', 'equal', 'house', 'school', 'propose', 'married'],
]
const targets = [22, 23, 5, 21]
let min = Infinity,
  max = 0
for (let i = 0; i < 9010; i++) {
  const g =
    i < 9000
      ? begin('Mây', i % 2, 8 + 4 * (i % 2), openings[Math.floor(i / 2) % 4])
      : start('Mây', i % 2, 8 + 4 * (i % 2), i % 3, i % 5)
  let total = 0
  for (const [ch, scenes] of books[g.route].entries()) {
    if (ch) settleChapter(g)
    g.ch = ch
    for (let pos = 0; pos < scenes.length;) {
      const s = scenes[pos]
      g.at = pos * 4
      nodes.add(s)
      if (s.choices.length) {
        total++
        const available = s.choices.filter((c) => allowed(g, c))
        assert(available.length, s.text)
        for (const c of available) seen.add(s.text + c.label)
        const plan = plans[i] ?? []
        const c = plan.length
          ? (available.find(
              (c) =>
                c.effects.some((e) => plan.includes(e)) &&
                !c.effects.some((e) => ['reunion', 'lie', 'switch'].includes(e)),
            ) ??
            available.find((c) => !c.effects.includes('reunion')) ??
            available[0])
          : available[random(available.length)]
        chosen.add(s.text + c.label)
        recordChoice(g, c.effects)
        c.effects.forEach((e) => apply(g, e))
      }
      const next = following(g, scenes)
      assert(next > pos && next <= scenes.length)
      pos = next
    }
  }
  if (plans[i]) assert.equal(ending(g), targets[i], JSON.stringify(g.flags))
  if (g.flags.journey) paths.add(ending(g))
  min = Math.min(min, total)
  max = Math.max(max, total)
}
const missed = books.flat(2).filter((s) => !nodes.has(s))
console.log({
  min,
  max,
  seen: seen.size,
  chosen: chosen.size,
  endings: paths.size,
  missing: ends.map((_, i) => i).filter((i) => !paths.has(i)),
  missed: missed.map((s) => s.text.slice(0, 55)),
})
for (const s of unique) for (const c of s.choices) assert(seen.has(s.text + c.label), c.label)
assert.equal(chosen.size, seen.size)
assert.equal(missed.length, 0)
assert.equal(paths.size, ends.length)
const assets = []
for (let i = -1; i < 49; i++) {
  let key = i < 0 ? 'cover' : i < 25 ? 'b' + i : i < 41 ? 'p' + (i - 25) : 's' + (i - 41)
  let path = '/' + key + '.webp'
  let { width, height, format } = await sharp('public' + path).metadata()
  assets.push({
    key,
    path,
    width,
    height,
    format,
    type: i < 0 ? 'cover' : i < 25 ? 'background' : i < 41 ? 'portrait' : 'sprite',
    source: 'ImageGen',
    license: 'Review before release',
    status: 'draft',
    fallback: 'CSS / Flower2',
  })
}
console.log('WebP', assets.length)
if (process.argv.includes('--write'))
  fs.writeFileSync('src/manifest.json', JSON.stringify(assets, null, 2))
else assert.deepEqual(read('src/manifest.json'), assets)
for (const [name, , story, bg] of ends) {
  assert(name && story && assets.some((a) => a.key === 'b' + bg))
}
