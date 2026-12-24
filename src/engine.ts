import { z } from 'zod'
import structure from './structure.json'
import titles from './titles.json'
import mail from './messages.json'
import cast from './cast.json'
import ends from './endings.json'
export { cast, ends }
const n = z.number().int(),
  id = n.min(0).max(cast.length - 1)
const relation = z.object({
  affection: n,
  trust: n,
  respect: n,
  jealousy: n,
  familiarity: n,
  resentment: n,
  approval: n,
})
const vars = z.object({ money: n.nonnegative(), skill: n, health: n, mood: n, family: n, rep: n })
const core = z.object({
  name: z.string().trim().min(1).max(24),
  route: n.min(0).max(1),
  look: n.min(8).max(15),
  origin: n.min(0).max(2),
  scores: z
    .array(n.nonnegative())
    .length(5)
    .default(() => [0, 0, 0, 0, 0]),
  trait: n.min(0).max(4),
  focus: id,
  ch: n.min(0).max(14),
  at: n.min(0).max(10000),
  pick: n.min(0).max(4),
  v: vars,
  r: z.array(relation).length(cast.length),
  flags: z.record(z.string(), z.boolean()),
  log: z.array(z.string()),
  events: z.array(z.object({ ch: n, label: z.string(), who: id, bg: n.min(0).max(24) })),
  messages: z.array(
    z.object({
      chapter: n.min(0).max(14).default(0),
      who: id,
      text: z.string(),
      reply: z.string(),
      read: z.boolean(),
    }),
  ),
  answer: z.string(),
  seconds: n.nonnegative().default(0),
})
export type Game = z.infer<typeof core>
export const schema = z.object({ version: z.literal(4), g: core, checks: z.array(core).max(15) })
export type Save = z.infer<typeof schema>
export const limit = (g: Game) => structure[g.route][g.ch].count * 4
// Store checkpoint history as prefix lengths. All checkpoints precede the active branch.
export function pack(save: Save) {
  return {
    version: 4,
    g: save.g,
    checks: save.checks.map(({ log, events, ...state }) => ({
      ...state,
      log: log.length,
      events: events.length,
    })),
  }
}
export function migrate(raw: unknown) {
  const source = z
    .object({
      version: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
      g: core,
      checks: z.array(z.unknown()).max(15).optional(),
    })
    .parse(raw)
  const checks = (source.checks ?? [source.g]).map((item) => {
    const v = z.object({ log: z.unknown(), events: z.unknown() }).passthrough().parse(item)
    for (const key of ['log', 'events'] as const) {
      if (typeof v[key] === 'number') {
        const length = n.min(0).max(source.g[key].length).parse(v[key])
        v[key] = source.g[key].slice(0, length)
      }
    }
    return core.parse(v)
  })
  const result = schema.parse({ version: 4, g: source.g, checks })
  for (const state of [result.g, ...result.checks]) {
    if (source.version === 3) {
      // v3 scene counts, before the insertions at 1.0 and the ends of 4 and 15.
      const oldCount =
        state.ch === 0
          ? [28, 26][state.route]
          : state.ch === 3
            ? 22
            : state.ch === 14
              ? 26
              : limit(state) / 4
      if (state.at > oldCount * 4) throw Error('Vị trí bản lưu v3 không hợp lệ')
      if (
        (state.ch === 0 && state.at >= 5 * 4) ||
        ([3, 14].includes(state.ch) && state.at === oldCount * 4)
      )
        state.at = state.ch === 0 ? state.at + 16 : limit(state)
    } else if (source.version < 3) {
      if (state.at > 16) throw Error('Bản lưu cũ không hợp lệ')
      const { legacy, replacement } = structure[state.route][state.ch]
      const anchor = Math.floor(state.at / 4)
      const part = state.at % 4
      let pos = legacy[anchor]
      if (anchor === 2 && replacement >= 0) {
        const f = state.flags
        if (state.ch === 12 && !f.engaged && !f.married && !f.cancel) {
          pos = replacement
          if (part === 3) state.pick -= 2
        } else if (state.ch === 9 && (part === 3 ? state.pick === 2 : !f.date)) {
          pos = replacement
          if (part === 3) state.pick = 1
        } else if (state.ch === 11 && part !== 3 && !f.date) {
          pos = replacement
        }
      }
      state.at = state.at === 0 ? 0 : pos * 4 + part
    }
    const count = structure[state.route][state.ch].choices[Math.floor(state.at / 4)]
    if (
      state.at % 4 !== 0 &&
      (!count || (state.at % 4 === 3 && (state.pick < 0 || state.pick >= count)))
    )
      throw Error('Phản hồi không hợp lệ')
    if (
      Math.floor(state.focus / 4) !== state.route ||
      state.at > limit(state) ||
      (state.flags.finished && (state.at !== limit(state) || state.ch !== 14))
    )
      throw Error('Trạng thái không hợp lệ')
  }
  return result
}
export const openings = [
  {
    key: 'bus',
    title: 'Chuyến xe cuối năm',
    hint: 'Ba năm xa nhà. Bố vừa đọc được điều tôi vẫn giấu mẹ.',
    bg: 6,
  },
  {
    key: 'vow',
    title: 'Lời hẹn năm cũ',
    hint: 'Hai mùa hoa lỡ hẹn. Một quả pao bay về phía tôi.',
    bg: 2,
  },
  {
    key: 'craft',
    title: 'Giấc mơ dang dở',
    hint: 'Tôi vừa mua vé đi xa thì tổ dệt ngỏ lời giữ tôi lại.',
    bg: 13,
  },
  {
    key: 'envelope',
    title: 'Lá thư chưa mở',
    hint: 'Trong lớp áo chàm, một lá thư đã nằm chờ tôi hai năm.',
    bg: 3,
  },
] as const

export function begin(name: string, route: number, look: number, opening: (typeof openings)[number]) {
  const g = start(name, route, look)
  g.flags = { journey: true, [opening.key]: true }
  g.v.money = 5
  g.v.skill = 6
  for (const person of g.r) person.trust = 50
  return g
}

// Record actions once per choice. Resolve the dominant tendency at chapter boundaries
// so a decision cannot trigger a second mutually exclusive scene in the same chapter.
const tendencies = [
  [
    'askmist',
    'earlytruth',
    'lonely',
    'conflicted',
    'tellhome',
    'sorrypao',
    'fearwax',
    'readmom',
    'honest',
    'confide',
    'speak',
    'told',
    'sorry',
    'vulnerable',
    'confess',
    'admit',
    'lasttruth',
    'real',
    'grateful',
  ],
  [
    'loom',
    'filmpao',
    'retrywax',
    'stall',
    'demo',
    'mentor',
    'studio',
    'changejob',
    'footfall',
    'workroom',
    'study',
    'shop',
    'invest',
    'contest',
    'director',
    'school',
    'nextgen',
  ],
  [
    'flirt',
    'photocrush',
    'firstkiss',
    'weddingkiss',
    'holdhands',
    'playpao',
    'replyink',
    'promise',
    'duet',
    'scarf',
    'wish',
    'letter',
    'petal',
    'diary',
    'date',
    'kept',
    'ring',
    'propose',
    'album',
    'remember',
  ],
  [
    'boldask',
    'letgo',
    'restday',
    'gowax',
    'readsolo',
    'solo',
    'boundary',
    'space',
    'independent',
    'limits',
    'soloaway',
    'ownnight',
    'brave',
    'decide',
    'separate',
    'pause',
  ],
  [
    'together',
    'waitpao',
    'showwax',
    'readboth',
    'supper',
    'seed',
    'trip',
    'pendant',
    'earrings',
    'weekly',
    'motherroom',
    'earlyhome',
    'homefilm',
    'parents',
  ],
]
export function recordChoice(g: Game, effects: string[]) {
  if (!g.flags.journey) return
  tendencies.forEach((keys, i) => {
    if (effects.some((e) => keys.includes(e))) g.scores[i] += 2
    else if (i === 4 && effects.some((e) => e.startsWith('family+'))) g.scores[i]++
    else if (i === 1 && effects.some((e) => e.startsWith('skill+'))) g.scores[i]++
  })
}

export function title(g: Game) {
  const f = g.flags
  if (g.ch === 7) return f.date ? 'Khoảng cách giữa hai người' : 'Những cuộc gọi nhỡ'
  if (g.ch === 8) return f.date ? 'Người thứ ba' : 'Lời mời ngày mưa'
  if (g.ch === 11) return f.date ? 'Lời cầu hôn' : 'Trước tuổi ba mươi'
  if (g.ch === 12) return f.engaged || f.cancel ? 'Ngày mình hẹn cưới' : 'Đám cưới của Minh'
  if (g.ch === 13)
    return f.married || f.divorce ? 'Sau ngày cưới' : f.cancel ? 'Sau lần lỡ hẹn' : 'Một mái nhà riêng'
  return titles[g.ch]
}
export function tendency(g: Game) {
  const best = Math.max(...g.scores)
  return g.scores[g.trait] === best ? g.trait : g.scores.indexOf(best)
}
export function settleChapter(g: Game) {
  if (!g.flags.journey) return
  g.trait = tendency(g)
  g.scores = g.scores.map((x) => Math.floor(x * 0.8))
}
export function nextChapter(save: Save): Save {
  const old = save.g
  if (old.at !== limit(old) || old.ch >= 14) throw Error('Không thể chuyển chương')
  const g = { ...old, ch: old.ch + 1, at: 0, pick: 0 }
  settleChapter(g)
  return { ...save, g, checks: [...save.checks, g] }
}
const condition = z
  .string()
  .regex(/^!?[a-z]+(?:(?:>=|<=|=|!=|>|<)\d+)?(?:[&|]!?[a-z]+(?:(?:>=|<=|=|!=|>|<)\d+)?)*$/)
const effect = z
  .string()
  .regex(
    /^(?:[a-z]+[0-3]?|(?:money|skill|health|mood|family|rep|affection|trust|respect|jealousy|familiarity|resentment|approval)[+-]\d+)$/,
  )
export const chapter = z
  .array(
    z
      .object({
        bg: n.min(0).max(24),
        who: z.string().refine((x) => ['F', 'X', 'O', 'N'].includes(x) || !!cast[+x]),
        text: z.string().min(1),
        speech: z.string(),
        when: condition.optional(),
        mail: z.boolean().optional(),
        reminder: z.boolean().optional(),
        choices: z
          .array(
            z.object({
              label: z.string().min(1),
              effects: z.array(effect).nonempty(),
              when: condition.optional(),
              result: z.string().min(1),
            }),
          )
          .max(5),
      })
      .refine((s) =>
        s.choices.length === 0 ? !s.speech : !!s.speech && s.choices.length >= 2 && s.who !== 'N',
      ),
  )
  .min(1)
  .refine((scenes) => !scenes[0].when)
export type Scene = z.infer<typeof chapter>[number]
export function start(name: string, route = 0, look = 8 + 4 * route, origin = 0, trait = 0): Game {
  return core.parse({
    name,
    route,
    look,
    origin,
    trait,
    focus: route * 4,
    ch: 0,
    at: 0,
    pick: 0,
    v: {
      money: [3, 9, 5][origin],
      skill: origin === 2 ? 12 : trait === 1 ? 10 : 2,
      health: 85,
      mood: trait === 2 ? 90 : 65,
      family: trait === 4 ? 80 : 50,
      rep: trait === 3 ? 65 : 40,
    },
    r: cast.map((_, i) => ({
      affection: i === route * 4 ? 45 : 20,
      trust: trait === 0 ? 55 : 46,
      respect: 42,
      jealousy: 0,
      familiarity: i === route * 4 ? 60 : 10,
      resentment: 0,
      approval: 40,
    })),
    flags: { poor: origin === 0 },
    log: [],
    events: [],
    messages: [],
    answer: '',
  })
}
export function test(g: Game, c = 'always'): boolean {
  if (c === 'always') return true
  const dynamic: Record<string, boolean> = {
    first: g.focus % 4 === 0,
    second: g.focus % 4 === 1,
    third: g.focus % 4 === 2,
    ex: g.focus % 4 === 3,
    sincere: g.trait === 0,
    driven: g.trait === 1,
    romantic: g.trait === 2,
    bold: g.trait === 3,
    homely: g.trait === 4,
    stable: g.origin === 1,
    away: g.origin === 2,
    man: g.route === 0,
    woman: g.route === 1,
  }
  return c.split('|').some((group) =>
    group.split('&').every((term) => {
      if (term.startsWith('!')) return !test(g, term.slice(1))
      const [, key, op, x] = term.match(/^([a-z]+)([!<>=]+)?(\d+)?$/)!
      const a = g.v[key as keyof typeof g.v] ?? g.r[g.focus][key as keyof Game['r'][number]],
        b = +x
      return op
        ? (
            {
              '>': a > b,
              '<': a < b,
              '=': a === b,
              '!=': a !== b,
              '>=': a >= b,
              '<=': a <= b,
            } as Record<string, boolean>
          )[op]
        : (dynamic[key] ?? !!g.flags[key])
    }),
  )
}
export const priority = [
  13, 10, 20, 12, 8, 2, 21, 22, 0, 1, 11, 7, 4, 3, 9, 6, 23, 18, 5, 24, 25, 26, 27, 28, 29, 14, 15, 16,
  19, 17,
]
export const ending = (g: Game) => priority.find((i) => test(g, String(ends[i][1]))) ?? 17
export const age = (g: Game) => 22 + [0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 4, 5, 10][g.ch]
export function status(g: Game) {
  let f = g.flags
  return f.married
    ? 'Đã kết hôn'
    : f.engaged
      ? 'Đính hôn'
      : f.date
        ? 'Đang yêu'
        : f.divorce
          ? 'Đã ly hôn'
          : 'Độc thân'
}
export function actor(g: Game, s: Scene) {
  return s.who === 'N'
    ? -1
    : s.who === 'O'
      ? g.route * 4 + ((g.focus + 1) % 4)
      : s.who === 'F'
        ? g.focus
        : s.who === 'X'
          ? g.route * 4 + 3
          : +s.who
}
export function format(g: Game, str: string) {
  let f = g.flags,
    b = g.route * 4
  const focus = String(cast[g.focus][0])
  const other = String(cast[b + ((g.focus + 1) % 4)][0])
  let a: Record<string, string> = {
    luvoice: [
      '“Cứ đến đoạn khó nói nhất là nhìn thẳng vào máy. Em chẳng bao giờ phải quay lại lần hai.”',
      '“Lúc em còn đang lo hết pin, đã có người hỏi em định quay bộ tiếp theo ở đâu rồi.”',
      '“Em quay cả hội xuân. Có người chỉ nhờ em giữ đúng ba giây hai bàn tay chạm nhau.”',
      '“Hễ em bảo mọi người đứng yên là có người hỏi ngay, sao lại phải đứng yên?”',
      '“Cứ vừa vào khuôn hình là ngoái lại đếm xem nhà mình đã đủ mặt chưa.”',
    ][tendency(g)],
    busmemory: f.tellhome
      ? '“Hôm con kể chuyện, bố ho nhiều quá. Mẹ tưởng bố mới là người mất việc.”'
      : f.together
        ? '“Bố con đọc thuộc cả bài tập ở bến xe. Đến chữ chúng con thì mẹ biết hai người đã bàn nhau rồi.”'
        : f.loom
          ? 'Cạnh hình vẽ là số điện thoại người thợ sửa máy. Mẹ đã gọi hỏi học phí giúp tôi.'
          : 'Mẹ bảo hôm ấy bố dặn cả nhà để tôi ngủ. Rồi chính ông cứ đi qua đi lại xem tôi đã tỉnh chưa.',
    paomemory: f.sorrypao
      ? '“Em hết giận rồi. Nhưng anh chị trong bản vẫn hỏi người yêu em đâu.”'
      : f.playpao
        ? 'Bố đi ngang, lấy tay đậy miệng gùi. Cả hai đứa cười gập người.'
        : f.filmpao
          ? 'Em mở đoạn phim tôi quay. Suốt mười giây đầu, em cứ nhìn tôi cười.'
          : 'Hôm hội, tôi đến trước cả tiếng gà. Lù đã ngồi trên bậc đá, giấu hai củ khoai nóng trong tay áo.',
    waxmemory: f.retrywax
      ? 'Nét cuối tôi tự vẽ lại thẳng nhất. Chị Thu lấy ngón tay dò theo, gật gù.'
      : f.gowax
        ? 'Chị gửi đúng một tấm ảnh cận cảnh, chú thích “Hoa văn chưa đi xa lắm”.'
        : f.fearwax
          ? 'Chị đặt cổ tay áo mình cạnh tấm vải. Nhìn hai hàng nét run run, tôi bỗng muốn thử lần nữa.'
          : 'Mẹ chỉ vào một vệt tròn. “Chỗ này con làm rơi sáp phải không?” Tôi quên mất ai dạy chị Thu ngày trước.',
    inkmemory: f.readboth
      ? 'Lần này bố đọc hết một mạch. Mẹ vỗ tay như hồi tôi mới biết đánh vần.'
      : f.readsolo
        ? 'Tôi tự nối được đến sợi thứ ba thì chạy đi tìm mẹ khoe.'
        : f.readmom
          ? 'Tôi hỏi sao mẹ còn thuộc. Mẹ lấy ra cả xấp giấy nháp. “Mẹ viết đi viết lại suốt một tuần mà.”'
          : 'Mẹ lấy lá thư trả lời của tôi ra. Chỗ tôi viết “Con cũng hết giận rồi”, giấy đã mềm vì gấp mở.',
    name: g.name,
    adult: g.route ? 'cô' : 'chú',
    focus,
    first: String(cast[b][0]),
    second: String(cast[b + 1][0]),
    third: String(cast[b + 2][0]),
    ex: String(cast[b + 3][0]),
    other,
    proof: f.verified ? 'Những cái tên dần tách bạch.' : 'Vẫn còn hai khoảng trống.',
    memory: f.promise
      ? 'Lời hẹn buổi đầu năm chợt trở về, rõ như tiếng gõ cửa.'
      : 'Tôi chợt nhớ sự vụng về của mình ngày ấy.',
    schedule: f.married
      ? 'Điện thoại của ' + focus + ' sáng lên. Lại úp xuống.'
      : 'Lịch trực lại thay đổi. Tôi và người ấy đều mệt.',
    invite: f.conflicted
      ? other + ' lại nhắn. Tôi vẫn rung động. “Đi riêng với mình nhé?”'
      : other + ' nhắn “Tối nay, chỉ hai đứa thôi nhé?”',
    mist: f.checkmist
      ? 'Lúc gặp lại, tôi mới để ý hai người chỉ giống nhau ở nụ cười.'
      : f.askmist
        ? 'Trong ảnh vừa gửi, người tôi nhìn nhầm đứng ngay cạnh ' + focus + '.'
        : f.hidemist
          ? 'Lù gửi ảnh đôi khách lạ vừa nãy. Tôi đoán sai. Suýt nữa thì giận oan cả ngày.'
          : f.jealouscall
            ? 'Lù gọi từ phòng dựng. ' + focus + ' ngồi cạnh em, mắt đỏ hoe.'
            : 'Mưa đã tạnh.',
    reveal: f.stolenkiss
      ? 'Chiếc ô vẫn nằm ngoài cửa quán. ' + focus + ' đã thấy chúng tôi hôn nhau.'
      : f.confess
        ? 'Tôi kể hết cuộc hẹn giấu kín. Đầu dây bên kia rất lâu không có tiếng trả lời.'
        : f.doublelie
          ? '“Mình chia tay rồi à?” ' + focus + ' đưa tôi xem tin nhắn của ' + other + '.'
          : f.lie || f.secret || f.cheat
            ? 'Cuộc gặp giấu kín cuối cùng cũng lộ ra.'
            : 'Chúng tôi vẫn tránh nói điều mình thực sự muốn.',
    confront: f.stolenkiss
      ? 'Nếu lúc đó mình không tới, cậu có định kể không?'
      : f.cheat || f.lie
        ? 'Còn điều gì mình phải nghe từ người khác nữa không?'
        : 'Có bao giờ cậu muốn chọn người khác không?',
    afterdate: f.stolenkiss
      ? 'Đêm ấy, tôi phơi chiếc ô bên bếp. Sáng ra vẫn chẳng có ai đến lấy.'
      : 'Đêm đó không ai chúc tôi ngủ ngon.',
    bowls: f.peace
      ? 'Tôi gói một chiếc gửi người cũ. Chúc cả hai ăn ngon, ở hai mái nhà.'
      : 'Để hôm nào có bạn tới chơi.',
    recall: f.stolenkiss
      ? '“Cứ nhắm mắt là mình lại thấy hai người.”'
      : f.cheat
        ? '“Mình vẫn chưa quên bữa tối ấy.”'
        : f.forgot
          ? '“Tôi vẫn nhớ hôm chờ đến nửa đêm.”'
          : f.kept
            ? '“Cảm ơn cuộc gọi đêm ấy.”'
            : f.replied
              ? '“Tôi vẫn giữ tin nhắn cậu gửi.”'
              : 'Người ấy cười rất khẽ.',
    status: f.date ? 'Chúng tôi vẫn đang yêu.' : 'Tôi đến với tư cách một người bạn.',
    answer: f.engaged
      ? 'Tôi cứ mỉm cười trên đường về.'
      : f.date
        ? 'Chúng tôi vẫn còn nhiều điều phải nói.'
        : 'Tối ấy tôi về nhà sớm.',
    wedding: f.engaged ? 'Đến lượt tôi đứng dưới cổng hoa.' : 'Hôm nay là đám cưới của Minh.',
    secret: f.lie ? '“Tôi chưa quên lần cậu nói dối.”' : 'Một bông hoa rơi khỏi cổng cưới.',
    home: f.married
      ? 'Cuộc sống vợ chồng bận hơn tôi nghĩ.'
      : 'Tôi cùng cả nhóm dọn nhà sinh hoạt chung.',
    echo: f.scarf
      ? 'Mảnh khăn chàm đã phai màu.'
      : f.ticket
        ? 'Tôi vẫn còn giữ cuống vé ấy.'
        : 'Mười năm trôi qua như một cái chớp mắt.',
  }
  return str.replace(/\{(\w+)\}/g, (_, k) => a[k] ?? '?')
}
export function allowed(g: Game, c: Scene['choices'][number]) {
  return test(g, c.when) && c.effects.every((e) => !e.startsWith('money-') || g.v.money >= +e.slice(6))
}
export function apply(g: Game, e: string) {
  let f = g.flags,
    r = g.r[g.focus]
  const m = e.match(/^([a-z]+)([+-]\d+)$/)
  if (m) {
    let obj: Record<string, number> = m[1] in g.v ? g.v : r
    obj[m[1]] = Math.max(0, Math.min(m[1] === 'money' ? Infinity : 100, obj[m[1]] + Number(m[2])))
    if (g.flags.journey && m[1] === 'money' && !f.house && g.v.money <= 3) f.poor = true
    return
  }
  if (e.startsWith('focus') || e === 'switch') {
    const previous = g.focus
    g.focus = g.route * 4 + (e === 'switch' ? (g.focus + 1) % 4 : +e.at(-1)!)
    if (previous !== g.focus) {
      f.clear = f.hold = f.kin = f.verified = false
    }
    return
  }
  if (e === 'heal') f.strain = false
  if (e === 'single') {
    if (f.date) f['past' + g.focus] = true
    f.date = f.engaged = f.married = false
    return
  }
  if (e === 'date' && r.trust < 35) {
    g.answer = '“Tôi chưa thể tin cậu.”'
    return
  }
  if (e === 'repair') {
    if (f.cheat || f.lie || r.trust < 40) {
      f.forgiven = !!f.date && !!f.admit && r.trust >= 20 && !(g.focus === 0 && f.cheat)
      if (!f.forgiven) {
        f.date = false
        g.answer = '“Tôi không thể tiếp tục. Mong cậu tôn trọng điều đó.”'
      } else {
        apply(g, 'trust+28')
        g.answer = '“Mình thử lại. Từng ngày một thôi.”'
      }
    } else g.answer = '“Mình còn có thể cùng đi một đoạn dài.”'
  }
  if (e === 'wait' || e === 'independent' || (e === 'reunion' && f.date)) g.answer = ''
  if (e === 'propose') {
    f.engaged = r.trust >= 55 && r.approval >= 34 && (!f.cheat || !!f.forgiven) && r.jealousy < 30
    g.answer = f.engaged ? '“Ừ. Mình cưới nhé.”' : '“Tôi chưa sẵn sàng. Xin đừng giục tôi.”'
  }
  if (e === 'reunion' && f.date) f.clear = true
  if (e === 'date') {
    f['past' + g.focus] = false
    f.independent = false
    f.apart = false
  }

  f[e] = true
}
export function line(g: Game, s: Scene) {
  switch (g.at % 4) {
    case 0:
      return format(g, s.text)
    case 1:
      return format(g, s.speech)
    case 2:
      return 'Bạn sẽ làm gì?'
    default:
      return response(g, s.choices[g.pick] ?? s.choices[0])
  }
}
export function following(g: Game, scenes: Scene[]) {
  let pos = Math.floor(g.at / 4) + 1
  while (pos < scenes.length && !test(g, scenes[pos].when)) pos++
  return pos
}
export function step(g: Game, scenes: Scene[], i = 0) {
  const s = scenes[Math.floor(g.at / 4)]
  if (!s || (g.at % 4 && !s.choices.length)) throw Error('Nút không hợp lệ')
  const who = actor(g, s),
    part = g.at % 4
  const a = {
    ...g,
    scores: [...g.scores],
    log: [...g.log],
    flags: { ...g.flags },
    v: { ...g.v },
    r: g.r.map((r) => ({ ...r })),
  }
  const speech = part === 1 || (part === 0 && !s.choices.length && who >= 0 && s.text.startsWith('“'))
  a.log.push((speech ? cast[who][0] + ' · ' : '') + line(g, s))
  // Show the question with its answers. Older saves can still resume on the speech beat.
  const prompt = part === 0 && s.choices.length > 0
  if (prompt) a.log.push(cast[who][0] + ' · ' + format(g, s.speech))
  if (prompt || part === 1) {
    a.r[who].familiarity = Math.min(100, a.r[who].familiarity + 2)
    if (s.mail) {
      const content = s.reminder ? 'Nhớ hẹn xem ảnh lúc tám giờ nhé.' : mail[g.ch][0]
      a.messages = [
        ...g.messages,
        {
          chapter: g.ch,
          who: g.ch === 0 ? g.route * 4 + 1 : g.ch === 5 ? 8 : who,
          text: content,
          read: false,
          reply: '',
        },
      ]
    }
  }
  if (part === 2) {
    const c = s.choices[i]
    if (!c || !allowed(g, c)) throw Error('Lựa chọn bị khóa')
    a.pick = i
    const label = format(g, c.label)
    a.events = [...g.events, { ch: g.ch, who, label, bg: s.bg }]
    a.log.push('› ' + label)
    recordChoice(a, c.effects)
    for (const e of c.effects) apply(a, e)
  }
  a.at = !s.choices.length || part === 3 ? following(a, scenes) * 4 : g.at + (prompt ? 2 : 1)
  return a
}
export function badges(g: Game) {
  return [
    ['Người trở về', 'always'],
    ['Mối tình đầu', 'date&first'],
    ['Lời hứa năm ấy', 'promise'],
    ['Một lần lầm lỡ', 'lie'],
    ['Cơ hội thứ hai', 'forgiven'],
    ['Vượt qua khoảng cách', 'kept'],
    ['Tự tay xây tương lai', 'house|shop'],
    ['Gia đình là nhà', 'family>=75'],
    ['Bạn chân thành', 'buddy'],
    ['Người chung thủy', 'married&!cheat&!lie'],
    ['Một mùa xuân mới', 'finished'],
  ]
    .filter((x) => test(g, x[1]))
    .map((x) => x[0])
}

function response(g: Game, c: Scene['choices'][number]) {
  if (c.effects.includes('date') && !g.flags.date) return g.answer
  const result = format(g, c.result)
  if (c.effects.includes('repair') || c.effects.includes('propose')) return result + ' ' + g.answer
  return result
}
