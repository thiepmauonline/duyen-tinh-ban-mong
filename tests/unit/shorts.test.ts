import { describe, it, expect } from 'vitest'
import { stories, trace, restore, saveRun, surprise, words, names } from '../../src/shorts/engine'
import { cast } from '../../src/engine'

const player = { name: 'Mây', route: 1 } as const
describe('Thư viện Bản Mây', () => {
  it('giữ ID theo thứ tự và hai tuyến đều dùng nhân vật trưởng thành', () => {
    expect(stories.map((s) => s.id)).toEqual(Array.from({ length: 12 }, (_, i) => i))
    for (const story of stories) {
      expect(story.beats).toHaveLength(8)
      expect(story.ends).toHaveLength(4)
      expect(new Set(story.ends.map((c) => c.ending)).size).toBe(4)
      for (const route of [0, 1] as const) {
        for (const id of names(story, route)) expect(Number(cast[id][1])).toBeGreaterThanOrEqual(18)
        for (const [i, rows] of story.beats.entries())
          for (const row of rows) {
            expect(row.bg).toBeGreaterThanOrEqual(0)
            expect(row.bg).toBeLessThanOrEqual(24)
            expect(row.choices.length).toBeLessThanOrEqual(4)
            for (const c of row.choices) {
              expect(!!c.ending).toBe(i === 7)
              expect(!!c.reply).toBe(!!c.result)
              if (c.ending) expect(c.result.trim()).toBeTruthy()
              for (const value of [row.text, c.label, ...(c.reply ? [c.result] : [])]) {
                expect(value.trim()).toBeTruthy()
                expect(words(value, story, { ...player, route })).not.toMatch(/[{}~]/)
              }
            }
          }
      }
    }
  })
  it.each(stories)('duyệt mọi đường đi qua $title', (story) => {
    const visited = new Set<string>(),
      endings = new Set<string>()
    function visit(picks: number[]) {
      const beat = trace(story, picks).at(-1)!
      visited.add(beat.text)
      const destinations = beat.choices.map((c) => c.next ?? c.ending)
      if (new Set(destinations).size !== destinations.length) throw Error('Trùng nhánh ' + beat.text)
      if (beat.choices.length < 2) throw Error(beat.text)
      for (const [i, c] of beat.choices.entries()) {
        if (c.ending) endings.add(c.ending)
        else visit([...picks, i])
      }
    }
    visit([])
    expect(visited.size).toBe(story.beats.flat().length)
    expect(endings.size).toBe(4)
  })
  it('từ chối lời tỏ tình không dẫn tới nhánh bị bắt gặp hôn', () => {
    const story = stories[2]
    const early = trace(story, [1, 0, 0, 0, 0, 0, 0])
    const kiss = trace(story, [0, 0, 0, 0, 0, 0, 0])
    expect(early[4].text).not.toContain('nụ hôn')
    expect(early[7].choices).toHaveLength(3)
    expect(kiss[4].text).toContain('nụ hôn')
    expect(kiss[7].choices).toHaveLength(4)
  })
  it('khởi tạo từ bản dài cũ mà không ghi đè, không mất lượt khác khi chơi lại', () => {
    const state = restore(null, player)
    const one = saveRun(state, stories[0], { ...player, picks: Array(8).fill(0) })
    const two = saveRun(one, stories[1], { ...player, picks: [1] })
    const replay = saveRun(two, stories[0], { ...player, picks: [] })
    expect(restore(JSON.parse(JSON.stringify(replay)))).toEqual(replay)
    expect(replay.books[0].found).toEqual([0])
    expect(replay.books[1].run.picks).toEqual([1])
    expect(state.books).toEqual({})
    expect(surprise(replay).id).toBeGreaterThan(1)
  })
  it('từ chối bản lưu có lựa chọn không tồn tại', () => {
    expect(() =>
      restore({ version: 1, books: { 0: { found: [], run: { ...player, picks: [3] } } } }),
    ).toThrow()
  })
})

describe('Yêu nhầm bạn thân', () => {
  const story = stories[10]
  it('mỗi đáp án dẫn sang tình huống và bộ lựa chọn khác, ba tuyến không nhập lại', () => {
    const roots = new Map<string, number>()
    function explore(picks: number[]) {
      const row = trace(story, picks).at(-1)!
      if (picks.length) {
        expect(roots.get(row.text) ?? picks[0]).toBe(picks[0])
        roots.set(row.text, picks[0])
      }
      const choices = row.choices.map((_, i) => [...picks, i])
      if (picks.length === 7) {
        expect(new Set(row.choices.map((c) => c.ending)).size).toBe(choices.length)
        return
      }
      const next = choices.map((path) => trace(story, path).at(-1)!)
      expect(new Set(next.map((n) => n.text)).size).toBe(choices.length)
      expect(
        new Set(
          next.map((n) =>
            n.choices
              .map((c) => c.label)
              .sort()
              .join('|'),
          ),
        ).size,
      ).toBe(choices.length)
      choices.forEach(explore)
    }
    explore([])
  })
  it('nhớ kết thúc theo nội dung thay vì vị trí nút', () => {
    const first = saveRun(restore(null), story, { ...player, picks: Array(8).fill(0) })
    expect(first.books[10].found).toEqual([3])
    const second = saveRun(first, story, { ...player, picks: [1, 0, 0, 0, 0, 0, 0, 0] })
    expect(second.books[10].found).toEqual([3, 0])
    expect(restore(JSON.parse(JSON.stringify(second)))).toEqual(second)
  })
  it('nâng lượt v1 giữ nhật ký, lựa chọn và kết thúc, chơi lại chuyển sang nhánh mới', () => {
    const picks = [2, 1, 0, 1, 1, 1, 0, 3]
    for (let i = 0; i <= 8; i++) {
      const state = restore({
        version: 1,
        books: { 10: { run: { ...player, picks: picks.slice(0, i) }, found: [3] } },
      })
      expect(state.version).toBe(3)
      const run = restore(JSON.parse(JSON.stringify(state))).books[10].run
      const path = trace(story, run.picks, run.legacy)
      if (i >= 2) expect(path[1].text).toContain('Rạp đã hết khách')
      if (i === 8) expect(path[7].choices[3].ending).toBe('Hết tập rồi')
      const again = saveRun(state, story, { ...player, picks: [2] })
      expect(again.books[10].found).toEqual([3])
      expect(again.books[10].run.legacy).toBeUndefined()
      expect(trace(story, [2]).at(-1)!.text).toContain('micro')
    }
  })
})

it.each([1, 2])('giữ các lượt v%i đúng phiên bản khi nâng thư viện', (version) => {
  for (const story of stories) {
    const legacy = story.id !== 10 || version === 1
    const picks = Array(8).fill(0)
    const prior = trace(story, picks, legacy)
    const state = restore({
      version,
      books: { [story.id]: { run: { ...player, picks }, found: [0, 1] } },
    })
    const item = restore(JSON.parse(JSON.stringify(state))).books[story.id]
    expect(trace(story, item.run.picks, item.run.legacy)).toEqual(prior)
    const fresh = saveRun(state, story, { ...player, picks: [] }).books[story.id]
    expect(fresh.run.legacy).toBeUndefined()
    expect(fresh.found).toEqual([0, 1])
  }
})

it('hủy hẹn sẽ không còn tuyến hẹn riêng với người bị hủy', () => {
  const story = stories[7]
  function endings(picks: number[]): string[] {
    return trace(story, picks)
      .at(-1)!
      .choices.flatMap((c, i) => c.ending ?? endings([...picks, i]))
  }
  expect(endings([0, 1])).not.toContain(story.ends[0].ending)
  expect(endings([1, 1])).not.toContain(story.ends[1].ending)
})
