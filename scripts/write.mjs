import fs from 'node:fs'
import assert from 'node:assert/strict'
fs.mkdirSync('src/story', { recursive: true })
const read = (file) =>
  fs
    .readFileSync('scripts/' + file + '.txt', 'utf8')
    .split('\n')
    .map((x) => x.trim())
    .filter((x) => x && !x.startsWith('#'))
function scene(line) {
  const [meta, speech = '', ...options] = line.split('|')
  const [route, bg, speaker, ...words] = meta.split(' ')
  const [who, when] = speaker.split(':')
  const text = words.join(' ')
  const choices = options.map((row) => {
    const [label, code, result] = row.split('~')
    const [effects, when] = code.split('?')
    assert(label && result, row)
    return { label, effects: effects.split(','), when, result }
  })
  return { route, body: { bg: +bg, who, when, text, speech, choices } }
}
const base = read('book').map(scene)
const index = []
for (let r = 0; r < 2; r++) {
  const route = String(r)
  const own = base.filter((x) => x.route === route).map((x) => x.body)
  const shared = base.filter((x) => x.route === '*').map((x) => x.body)
  assert.equal(own.length, 45)
  assert.equal(shared.length, 15)
  const extra = Array.from({ length: 15 }, () => Array.from({ length: 5 }, () => []))
  let ch = -1,
    pos = 0
  for (const line of [...read('novel'), ...read('side')]) {
    if (line.startsWith('@')) {
      const [c, p] = line.slice(1).split('.').map(Number)
      ch = c - 1
      pos = p
      continue
    }
    const [path, bg, who, when, ...words] = line.split(' ')
    if (path !== route && path !== '*') continue
    const pages = words.join(' ').split('^')
    for (const page of pages) {
      let speaker = who
      let body = page
      if (page.startsWith('>')) {
        const [id, ...rest] = page.slice(1).split(' ')
        speaker = id
        body = rest.join(' ')
      }
      const row = scene([path, bg, speaker, body].join(' ')).body
      assert(row.text, line)
      extra[ch][pos].push({ ...row, when: when === '-' ? undefined : when })
    }
  }
  const entries = []
  for (let i = 0; i < 15; i++) {
    const beats = own.slice(i * 3, i * 3 + 3)
    beats.splice(2, 0, shared[i])
    const scenes = [],
      legacy = []
    for (let j = 0; j < 5; j++) {
      scenes.push(...extra[i][j])
      legacy.push(scenes.length)
      if (j === 4) break
      const item = beats[j]
      if (j === 3 || (i === 7 && j === 2)) item.mail = true
      if (i === 7 && j === 2) item.reminder = true
      scenes.push(item)
    }
    assert(!scenes[0].when)
    const alternate = i === 12 ? 'guest' : i === 9 ? 'rekindle' : i === 11 ? 'afterletter' : null
    const replacement = alternate
      ? scenes.findIndex((s) => s.choices.some((c) => c.effects.includes(alternate)))
      : -1
    if (alternate) assert(replacement >= 0)
    entries.push({
      legacy,
      replacement,
      choices: scenes.map((s) => s.choices.length),
      count: scenes.length,
    })
    fs.writeFileSync('src/story/' + route + '-' + i + '.json', JSON.stringify(scenes, null, 2) + '\n')
  }
  index.push(entries)
}
fs.writeFileSync('src/structure.json', JSON.stringify(index) + '\n')
