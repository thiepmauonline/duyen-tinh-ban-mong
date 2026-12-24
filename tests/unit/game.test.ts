import { describe, it, expect } from 'vitest'
import {
  start,
  begin,
  openings,
  chapter,
  apply,
  test,
  allowed,
  ending,
  badges,
  step,
  migrate,
  format,
} from '../../src/engine'
import { AdService, DevelopmentAdProvider, LocalStorageProvider } from '../../src/services'
import data from '../../src/story/0-0.json'
const scenes = chapter.parse(data)
describe('Bản Mây', () => {
  it.each([0, 1])('đổi người tìm hiểu trên tuyến %i phải hỏi lại hai nhà', (route) => {
    const g = start('An', route)
    apply(g, 'verified')
    apply(g, 'hold')
    apply(g, 'switch')
    expect(g.focus).toBe(route * 4 + 1)
    expect(test(g, 'hold|verified')).toBe(false)
    apply(g, 'clear')
    apply(g, 'focus1')
    expect(test(g, 'clear')).toBe(true)
    apply(g, 'focus3')
    expect(test(g, 'clear')).toBe(false)
  })
  it('AND OR NOT và so sánh', () => {
    let g = start('Mây')
    expect(test(g, '!poor|money>=3&!date')).toBe(true)
    expect(test(g, 'date|money<2')).toBe(false)
  })
  it('không chi quá số dư', () =>
    expect(
      allowed(start('Mây'), {
        ...scenes.find((s) => s.choices.length)!.choices[0],
        effects: ['money-4'],
      }),
    ).toBe(false))
  it('giới hạn quan hệ', () => {
    let g = start('Mây')
    apply(g, 'trust+80')
    expect(g.r[0].trust).toBe(100)
  })
  it('My giữ giới hạn', () => {
    let g = start('Mây')
    for (let e of ['date', 'cheat', 'admit', 'repair']) apply(g, e)
    expect(g.flags.date).toBe(false)
  })
  it('từ chối khi ghen', () => {
    let g = start('Mây')
    apply(g, 'jealousy+32')
    apply(g, 'propose')
    expect(g.flags.engaged).toBe(false)
  })
  it('ký ức và thành tựu', () => {
    let g = start('Mây')
    apply(g, 'promise')
    expect(format(g, '{memory}')).toContain('hẹn')
    expect(badges(g)).toContain('Lời hứa năm ấy')
  })
  it('ưu tiên kết thúc', () => {
    let g = start('Mây')
    apply(g, 'married')
    expect(ending(g)).toBe(0)
    apply(g, 'strain')
    expect(ending(g)).toBe(12)
  })
  it('từ chối bản lưu lỗi', () => {
    expect(() => migrate({ version: 3 })).toThrow()
    expect(() => migrate({ version: 2, g: {} })).toThrow()
  })
  it('nâng từ v1', () => expect(migrate({ version: 1, g: start('A') }).checks).toHaveLength(1))
  it('từ chối mã thực thi trong hiệu ứng', () => {
    let a = structuredClone(data)
    a.find((s) => s.choices.length)!.choices[0].effects = ['alert(1)']
    expect(chapter.safeParse(a).success).toBe(false)
  })
  it('chơi chương, nhận tin, lưu và đọc', () => {
    let g = start('An')
    while (g.at < scenes.length * 4) g = step(g, scenes)
    expect(g.at).toBe(scenes.length * 4)
    expect(g.events).toHaveLength(9)
    expect(g.messages).toHaveLength(1)
    expect(g.flags.promise).toBe(true)
    const db = new Map()
    Object.defineProperty(globalThis, 'localStorage', {
      value: { getItem: (k: string) => db.get(k), setItem: (k: string, v: string) => db.set(k, v) },
      configurable: true,
    })
    let provider = new LocalStorageProvider()
    provider.set('test', { version: 4, g, checks: [] })
    expect(migrate(provider.get('test')).g).toEqual(g)
  })
  it.each(['cancelled', 'failed', 'shown', 'verified'] as const)('quảng cáo %s', async (result) => {
    let service = new AdService(new DevelopmentAdProvider(result))
    expect(await service.showRewarded()).toBe(result === 'verified')
    expect(await service.showRewarded()).toBe(false)
  })
})

import { pack, limit, nextChapter, following, title } from '../../src/engine'
import festival from '../../src/story/0-1.json'
import marriage from '../../src/story/1-12.json'
import last from '../../src/story/1-14.json'

describe('Truyện liền mạch', () => {
  it('đi đường vòng bỏ cảnh ăn tối và ngược lại', () => {
    let g = start('An')
    while (g.at % 4 !== 2) g = step(g, scenes)
    const answer = (i: number) => step(step(g, scenes, i), scenes)
    expect(scenes[answer(0).at / 4].when).toBe('supper')
    expect(scenes[answer(1).at / 4].when).toBe('detour')
  })
  it('mốc mới giữ nguyên nhật ký và lựa chọn sau khi nén', () => {
    const first = start('An')
    let g = first
    while (g.at < limit(g)) g = step(g, scenes)
    const save = nextChapter({ version: 4, g, checks: [first] })
    expect(save.g.ch).toBe(1)
    expect(save.g.at).toBe(0)
    save.g = step(save.g, chapter.parse(festival))
    expect(migrate(JSON.parse(JSON.stringify(pack(save))))).toEqual(save)
    expect(save.checks[0].log).toEqual([])
    expect(save.checks[1].log).toHaveLength(g.log.length)
  })
  it('khôi phục đúng câu trả lời từ bản v2', () => {
    const old = { ...start('An'), at: 3 }
    const { g } = migrate({ version: 2, g: old, checks: [start('An')] })
    expect(scenes[Math.floor(g.at / 4)].text).toContain('khăn chàm')
    expect(g.at % 4).toBe(3)
    expect(scenes[step(g, scenes).at / 4].text).toContain('thùng hàng')
  })
  it('giữ kết thúc cũ sau nâng cấp', () => {
    const g = { ...start('An', 1), ch: 14, at: 16, flags: { finished: true } }
    const save = migrate({ version: 2, g, checks: [] })
    expect(save.g.at).toBe(last.length * 4)
    expect(save.g.flags.finished).toBe(true)
  })
  it('từ chối bản lưu vượt chương hoặc độ dài nhật ký', () => {
    const g = start('A')
    expect(() => migrate({ version: 3, g: { ...g, at: limit(g) + 4 } })).toThrow()
    expect(() => migrate({ version: 3, g, checks: [{ ...g, log: 9 }] })).toThrow()
  })
  it('thay lời dẫn đám cưới theo tình trạng và bỏ qua lễ của người khác', () => {
    const g = { ...start('An', 1), ch: 12 }
    const scenes = chapter.parse(marriage)
    const path = () => {
      let i = 0
      const result = []
      while (i < scenes.length) {
        g.at = i * 4
        result.push(scenes[i].text)
        i = following(g, scenes)
      }
      return result.join(' ')
    }
    expect(title(g)).toContain('Minh')
    expect(path()).toContain('Minh đứng dưới cổng')
    g.flags.engaged = true
    expect(title(g)).not.toContain('Minh')
    expect(path()).not.toContain('Minh đứng dưới cổng')
  })
  it('bốn manh mối có bốn đoạn kết khác nhau', () => {
    const book = chapter.parse(last)
    const flagsets = [
      ['empty', 'cut'],
      ['library', 'stamp'],
      ['lastbus', 'credit'],
      ['tape', 'post'],
    ]
    const paragraphs = flagsets.map((set) => {
      const g = start('An', 1)
      set.forEach((f) => apply(g, f))
      return book
        .filter((s) => s.when?.includes(set[0]) && test(g, s.when))
        .map((s) => s.text)
        .join('')
    })
    expect(paragraphs.every(Boolean)).toBe(true)
    expect(new Set(paragraphs).size).toBe(4)
  })
})
describe('Tương thích các ngã rẽ ở v2', () => {
  it.each([10, 11])('khách dự cưới ở bước %i không thành cô dâu', (at) => {
    const saved = migrate({ version: 2, g: { ...start('Xuân', 1), at, ch: 12, pick: 2 }, checks: [] })
    const book = chapter.parse(marriage)
    const scene = book[Math.floor(saved.g.at / 4)]
    expect(scene.who).toBe('14')
    expect(scene.choices[0].effects).toContain('guest')
    const next = step(saved.g, book, 0)
    expect(next.flags.married).toBeFalsy()
    if (at === 11) expect(saved.g.pick).toBe(0)
  })
  it('chặn tệp trỏ vào lựa chọn trên trang chỉ để đọc', () => {
    expect(() => migrate({ version: 3, g: { ...start('Mây'), at: 2 }, checks: [] })).toThrow()
  })
})

import female from '../../src/story/1-0.json'
import spring from '../../src/story/0-3.json'
import { recordChoice, settleChapter } from '../../src/engine'
describe('Mở đầu và ký ức', () => {
  it.each([0, 1])('bốn mở đầu, mỗi lựa chọn có một ký ức riêng trên tuyến %i', (route) => {
    const book = chapter.parse(route ? female : data)
    const memories = new Set<string>()
    for (const opening of openings) {
      const first = begin('An', route, 8 + route * 4, opening)
      let g = first
      while (g.at % 4 !== 2) g = step(g, book)
      expect(book[Math.floor(g.at / 4)].when).toBe(opening.key)
      for (let i = 0; i < 4; i++) {
        const answer = step(g, book, i)
        expect(first.scores).toEqual([0, 0, 0, 0, 0])
        expect(answer.scores.some(Boolean)).toBe(true)
        expect(migrate(pack({ version: 4, g: answer, checks: [first] })).g).toEqual(answer)
        expect(book[step(answer, book).at / 4].speech).toContain('chờ cơm')
        const memory = spring.find((s) => s.when === opening.key)!
        memories.add(format(answer, memory.text))
      }
    }
    expect(memories.size).toBe(16)
  })
  it('giữ phản hồi, mốc chương và kết thúc v3', () => {
    const old = { ...start('An'), at: 23, pick: 1, scores: undefined }
    const result = migrate({ version: 3, g: old, checks: [{ ...old, at: 0, log: 0, events: 0 }] })
    expect(result.g.at).toBe(39)
    expect(result.g.pick).toBe(1)
    expect(result.checks[0].at).toBe(0)
    expect(result.checks[0].scores).toEqual([0, 0, 0, 0, 0])
    for (const [ch, count] of [
      [3, 22],
      [14, 26],
    ]) {
      const g = migrate({
        version: 3,
        g: { ...old, ch, at: count * 4, flags: { finished: ch === 14 } },
      }).g
      expect(g.at).toBe(limit(g))
    }
  })
  it('thay đổi xu hướng qua nhiều chương', () => {
    const g = begin('An', 0, 8, openings[0])
    recordChoice(g, ['supper', 'family+6'])
    settleChapter(g)
    expect(test(g, 'homely')).toBe(true)
    recordChoice(g, ['independent'])
    settleChapter(g)
    expect(test(g, 'bold')).toBe(true)
  })
})

import fog from '../../src/story/0-8.json'
import rain from '../../src/story/1-8.json'
import home from '../../src/story/0-13.json'
import { line, cast } from '../../src/engine'

describe('Tình cảm và lựa chọn', () => {
  it('đưa câu hỏi thẳng đến đáp án và giữ đúng một tin nhắn, kể cả mốc thoại cũ', () => {
    const at = scenes.findIndex((s) => s.mail) * 4
    const g = { ...start('Mai'), at }
    const prompt = step(g, scenes)
    expect(prompt.at).toBe(at + 2)
    expect(prompt.messages).toHaveLength(1)
    expect(prompt.log).toHaveLength(2)
    const restored = step({ ...g, at: at + 1, log: [prompt.log[0]] }, scenes)
    expect(restored).toEqual(prompt)
  })
  it.each([0, 1])('nghi ngờ không phải phản bội, hôn người khác được nhớ trên tuyến %i', (route) => {
    const scenes = chapter.parse(route ? rain : fog)
    const g = { ...start('An', route), ch: 8, flags: { date: true } }
    const suspicion = step(step(g, scenes), scenes, 0)
    expect(suspicion.flags.cheat).toBeFalsy()
    expect(format(suspicion, '{mist}')).toContain(cast[g.focus][0])
    const at = scenes.findIndex((s) => s.choices.some((c) => c.effects.includes('cheat'))) * 4
    const affair = step(step({ ...suspicion, at }, scenes), scenes, 2)
    const meeting = step(affair, scenes)
    const answer = step(step(meeting, scenes), scenes, 2)
    expect(answer.flags.stolenkiss).toBe(true)
    expect(line(answer, scenes[meeting.at / 4])).toContain(cast[g.focus][0])
    const caught = step(answer, scenes)
    expect(line(caught, scenes[caught.at / 4])).toContain('hôn nhau')
    expect(format(caught, '{confront}')).toContain('định kể')
    expect(format(caught, '{recall}')).toContain('nhắm mắt')
    expect(format(caught, '{reveal}')).not.toContain('{')
    expect(allowed({ ...g, flags: {} }, scenes[at / 4].choices[2])).toBe(false)
  })
  it('tha thứ và tiếp tục hôn nhân là hai quyết định riêng', () => {
    const book = chapter.parse(home)
    const at = book.findIndex((s) => s.when === 'married&strain') * 4
    const g = step(
      { ...start('An'), ch: 13, at, flags: { married: true, date: true, strain: true } },
      book,
    )
    const results = [0, 1, 2, 3].map((i) => step(g, book, i))
    expect(results.map(ending)).toEqual([20, 12, 13, 13])
    expect(results[3].flags.peace).toBe(true)
    expect(results[2].flags.peace).toBeFalsy()
    expect(results[3].flags.date).toBe(false)
    expect(results[3].flags.married).toBe(false)
    expect(format(results[3], '{bowls}')).not.toBe(format(results[2], '{bowls}'))
  })
})
