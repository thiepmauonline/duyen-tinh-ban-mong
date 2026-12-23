import { Component, useState, useEffect, useRef, type ReactNode } from 'react'
import { Journal } from './Journal'
import { createRoot } from 'react-dom/client'
import { motion } from 'motion/react'
import {
  BookOpen,
  Settings,
  Volume2,
  VolumeX,
  Play,
  Images,
  HelpCircle,
  X,
  ChevronRight,
  Menu,
  Smartphone,
  Users,
  History,
  Pause,
  Heart,
  Lock,
  Check,
  Mountain,
  Phone,
  Flower2,
} from 'lucide-react'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/dancing-script/700.css'
import '@fontsource/playfair-display/700.css'
import './style.css'
import {
  actor,
  limit,
  title,
  nextChapter,
  following,
  test,
  age,
  allowed,
  cast,
  chapter,
  ending,
  ends,
  format,
  line,
  migrate,
  openings,
  start,
  status,
  step,
  begin,
  type Game,
  type Scene,
  type Save,
} from './engine'
import mail from './messages.json'
import titles from './titles.json'
import { configure, useGame, load, write, commit } from './store'
import { analytics, storage, AdService, DevelopmentAdProvider } from './services'
import { atmosphere, ping, sound } from './audio'
const places = [
  'Bản Mây',
  'Hội xuân',
  'Đồi đào',
  'Quán bên đường',
  'Bếp nhà',
  'Bờ suối',
  'Bến xe',
  'Phòng trọ',
  'Sân cưới',
  'Trên nương',
  'Xưởng mộc',
  'Lớp may',
  'Đêm ở bản',
  'Thị trấn',
  'Phòng thu',
  'Xưởng máy',
  'Trên xe',
  'Sân trường',
  'Bệnh viện',
  'Gian nhà nhỏ',
  'Đồi mận',
  'Ruộng bậc thang',
  'Đường núi',
  'Rạp phim',
  'Bản Mây',
]
const bridges = [
  'Có một người tôi muốn nhìn thấy giữa đám đông.',
  'Hết hội rồi, lấy cớ gì để gặp nhau đây?',
  'Có những lá thư đến muộn hơn cả một lời chia tay.',
  'Chiều nay, mâm cơm có thêm một đôi đũa.',
  'Một cái tên trong tấm ảnh cũ khiến cả hai nhà mất ngủ.',
  'Đến lượt tôi chọn con đường ra khỏi cổng nhà.',
  'Tôi đã quên mất lần cuối mình gọi về là hôm nào.',
  'Một tin nhắn, hai người đọc, hai điều chưa nói.',
  'Con dốc vẫn như xưa. Người đợi dưới chân dốc thì sao?',
  'Tôi giở lại những trang sổ chi tiêu của bố.',
  'Hồi hai mươi, tôi từng nghĩ tuổi này mình đã có câu trả lời.',
  'Trước giờ đón khách, có người gọi tôi ra sau bếp.',
  'Khi khách đã về, ai sẽ cùng mình dọn chiếc bàn cuối cùng?',
  'Lù đã giữ lời. Cuộn phim vẫn còn đó.',
  'Có tiếng ai gọi tôi về ăn cơm.',
]
const chapters = import.meta.glob('./story/*.json', { import: 'default' })
function Portrait({ id }: { id: number }) {
  return id < 8 || id >= 17 ? (
    <img
      className="portrait"
      src={'/p' + (id >= 17 ? id - 9 : id) + '.webp'}
      alt=""
      onError={(e) => (e.currentTarget.hidden = true)}
    />
  ) : (
    <Flower2 />
  )
}
function download(value: unknown, name = 'Ban-May') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(value)], { type: 'application/json' }))
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const pages = [
  'Hồ sơ của tôi',
  'Quan hệ',
  'Điện thoại',
  'Nhật ký',
  'Dòng thời gian',
  'Túi đồ',
  'Thành tựu',
  'Bộ sưu tập kết thúc',
  'Chọn chương',
  'Cài đặt',
  'Trợ giúp',
  'Thông tin',
  'Quyền riêng tư',
]
function App() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const style = document.documentElement.style
    const syncHeight = () => {
      if (viewport.scale === 1) style.setProperty('--visible-height', viewport.height + 'px')
    }
    syncHeight()
    viewport.addEventListener('resize', syncHeight)
    return () => {
      viewport.removeEventListener('resize', syncHeight)
      style.removeProperty('--visible-height')
    }
  }, [])

  const { save, prefs, collection, error } = useGame(),
    [playing, play] = useState(false),
    [modal, open] = useState(''),
    [name, setName] = useState(''),
    [route, sex] = useState(0),
    [look, style] = useState(0),
    [npc, setNpc] = useState(0),
    [data, setData] = useState<Scene[]>([]),
    [length, type] = useState(0),
    [auto, setAuto] = useState(false),
    [splash, setSplash] = useState(true),
    [tab, setTab] = useState(0),
    [notice, note] = useState(''),
    [detail, select] = useState(-1)
  const g = save?.g ?? start('Mây'),
    f = g.flags,
    done = g.at === limit(g),
    end = f.finished,
    s = data[Math.floor(g.at / 4)],
    narrator = s?.who === 'N' || (s && !s.choices.length && !s.text.startsWith('“')),
    choice = g.at % 4 === 2,
    msg = g.messages.some((x) => !x.read),
    text = s ? line(g, s) : '',
    full = choice || length >= text.length || prefs.reduce || !prefs.speed
  const typing = useRef(0),
    lock = useRef(0),
    stamp = useRef(Date.now())
  function show(m = '') {
    open(m)
    note('')
    setAuto(false)
    select(-1)
    setTab(0)
  }
  function resume(a: Save) {
    if (a.g.ch !== g.ch || a.g.route !== g.route) setData([])
    commit(a)
    show()
    play(true)
    stamp.current = Date.now()
  }
  function change(fn: (g: Game) => void) {
    if (!save) return
    let a = structuredClone(save)
    fn(a.g)
    commit(a)
  }
  function jump(i: number) {
    if (save?.checks[i]) resume({ ...save, g: save.checks[i], checks: save.checks.slice(0, i + 1) })
  }
  function turnPage() {
    if (!save || !playing || modal || end || !done) return
    analytics.track('chapter_completed')
    if (g.ch === 14) {
      change((a) => (a.flags.finished = true))
      analytics.track('ending_unlocked')
      analytics.track('game_completed')
    } else {
      setData([])
      commit(nextChapter(save))
      stamp.current = Date.now()
      analytics.track('chapter_started')
    }
  }
  useEffect(() => {
    if (!done || !playing || modal || end) return
    const t = setTimeout(turnPage, prefs.reduce ? 900 : 2500)
    return () => clearTimeout(t)
  }, [done, playing, modal, end, prefs.reduce, g.ch])
  function advance(i = 0) {
    if (!save || modal || !playing || end || Date.now() < lock.current) return
    if (!full && !done) {
      clearInterval(typing.current)
      type(text.length)
      return
    }
    lock.current = Date.now() + 150
    if (done) {
      turnPage()
      return
    }
    if (!s || (choice && !allowed(g, s.choices[i]))) return
    if (choice) analytics.track('choice_selected')
    let next = step(g, data, i)
    next.seconds += Math.floor((Date.now() - stamp.current) / 1000)
    stamp.current = Date.now()
    if (next.messages.length > g.messages.length) ping(true)
    commit({ ...save, g: next })
  }
  useEffect(() => {
    let t = setTimeout(() => setSplash(false), 480)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    sound(
      prefs.on,
      prefs.music,
      prefs.fx,
      !playing ? 0 : [2, 5, 11].includes(g.ch) ? 2 : g.ch === 8 ? 4 : g.ch === 9 ? 3 : 1,
    )
  }, [prefs, playing, g.ch])
  useEffect(() => {
    if (!playing) return
    let active = true
    setData([])
    chapters['./story/' + g.route + '-' + g.ch + '.json']()
      .then((x) => {
        if (active) setData(chapter.parse(x))
      })
      .catch(() => useGame.setState({ error: 'Không mở được chương. Hãy tải lại trang.' }))
    return () => {
      active = false
    }
  }, [playing, g.route, g.ch])
  useEffect(() => {
    if (s && playing) atmosphere(s.bg)
  }, [s, playing])
  useEffect(() => {
    if (!playing || g.ch >= 14 || g.at < limit(g) - 12) return
    const path = './story/' + g.route + '-' + (g.ch + 1) + '.json'
    void chapters[path]()
      .then((x) => {
        const first = chapter.parse(x)[0]
        new Image().src = '/b' + first.bg + '.webp'
      })
      .catch(() => {})
  }, [playing, g.ch, g.at, g.route])
  useEffect(() => {
    let next = data[following(g, data)]
    if (next) {
      if (actor(g, next) >= 0 && actor(g, next) < 8) new Image().src = '/s' + actor(g, next) + '.webp'
      new Image().src = '/b' + next.bg + '.webp'
      new Image().src =
        '/p' + (actor(g, next) >= 0 && actor(g, next) < 8 ? actor(g, next) : g.look) + '.webp'
    }
  }, [data, g.at])
  useEffect(() => {
    type(0)
    if (choice || end) {
      setAuto(false)
      return
    }
    if (!prefs.speed || prefs.reduce || !text) return
    let i = 0
    let t = (typing.current = window.setInterval(() => {
      type(++i)
      if (i >= text.length) clearInterval(t)
    }, prefs.speed))
    return () => clearInterval(t)
  }, [text, prefs.speed, prefs.reduce, choice, done, end])
  useEffect(() => {
    if (playing && !modal && !choice && !done && s && full && auto) {
      let t = setTimeout(
        () => advance(),
        Math.max(2000, text.length * (prefs.reduce || !prefs.speed ? 55 : 26)),
      )
      return () => clearTimeout(t)
    }
  })
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.repeat) return
      if (e.key === 'Escape') show(modal ? '' : playing ? 'Tạm dừng' : 'Cài đặt')
      if (modal || !playing || (e.target instanceof HTMLButtonElement && e.key === 'Enter')) return
      if (e.key === ' ') e.preventDefault()
      if (choice && s) {
        const entry = s.choices.map((c, i) => ({ c, i })).filter(({ c }) => test(g, c.when))[+e.key - 1]
        if (entry) advance(entry.i)
      } else if (!choice && ['Enter', ' '].includes(e.key)) advance()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const avatar = 8 + 4 * route + look,
    rel = g.r[npc],
    who = s ? ((g.at % 4 === 3 ? g.events.at(-1)?.who : undefined) ?? actor(g, s)) : 0
  const timeline =
    modal === 'Dòng thời gian'
      ? g.events.map((e, i) => (
          <p key={i}>
            <small>
              Chương {e.ch + 1} · {cast[e.who][0]}
            </small>
            <br />
            {e.label}
          </p>
        ))
      : []
  const contacts = cast.map(([x], i) => (
    <button
      key={i}
      onClick={() => {
        setNpc(i)
        show('Hồ sơ nhân vật')
      }}
    >
      <Portrait id={i} />
      {x}
      <small>
        {i === g.focus && f.date
          ? status(g)
          : f['past' + i]
            ? 'Người yêu cũ'
            : g.r[i].familiarity >= 40
              ? 'Thân thiết'
              : g.r[i].familiarity > 10
                ? 'Người quen'
                : 'Chưa thân'}
      </small>
    </button>
  ))
  const menu = (list: string[]) =>
    list.map((x) => (
      <button key={x} onClick={() => show(x)}>
        {x}
        <ChevronRight />
      </button>
    ))
  const prefsPanel = (
    <>
      <button onClick={() => configure({ on: !prefs.on })}>Âm thanh {prefs.on ? 'Bật' : 'Tắt'}</button>
      {(['music', 'fx', 'speed'] as const).map((k, i) => (
        <label key={k}>
          {['Nhạc nền', 'Hiệu ứng', 'Độ trễ chữ (ms)'][i]} · {prefs[k]}
          <input type="range" value={prefs[k]} onChange={(e) => configure({ [k]: +e.target.value })} />
        </label>
      ))}
      <button onClick={() => configure({ reduce: !prefs.reduce })}>
        Giảm chuyển động {prefs.reduce ? '✓' : '○'}
      </button>
      {menu(['Sao lưu và khôi phục', 'Trợ giúp', 'Thông tin', 'Quyền riêng tư'])}
      <button
        onClick={() => {
          if (confirm('Xóa toàn bộ tiến trình và bộ sưu tập trên máy này?')) {
            storage.clear()
            location.reload()
          }
        }}
      >
        Xóa dữ liệu
      </button>
    </>
  )
  function panel() {
    switch (modal) {
      case 'Hành trình mới':
        return (
          <>
            <img className="banner" src="/b2.webp" />
            <small>MÙA 01 · 15 CHƯƠNG</small>
            <h3>Lời hẹn dưới hoa đào</h3>
            <p>Tết này, có người đợi bạn ở Bản Mây. Liệu lời hẹn năm xưa còn nguyên vẹn?</p>
            <button className="gold" onClick={() => show('Tạo nhân vật')}>
              Tạo nhân vật <ChevronRight />
            </button>
          </>
        )
      case 'Tạo nhân vật':
        return (
          <>
            <div className="avatar">
              <Portrait id={avatar + 9} />
            </div>
            <div className="row">
              {['Nam', 'Nữ'].map((x, i) => (
                <button
                  key={x}
                  className={route === i ? 'active' : ''}
                  onClick={() => {
                    sex(i)
                    analytics.track('gender_selected')
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
            <input
              placeholder="Tên của bạn"
              aria-label="Tên của bạn"
              required
              aria-invalid={!name.trim()}
              aria-describedby={!name.trim() ? 'name-error' : undefined}
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {!name.trim() && (
              <div id="name-error" role="alert" className="text-sm text-rose-200">
                Vui lòng nhập tên nhân vật để tiếp tục.
              </div>
            )}
            <details>
              <summary>Tùy chỉnh ngoại hình</summary>
              {[
                [
                  'Kiểu tóc',
                  route ? ['Tóc dài', 'Tóc ngắn'] : ['Tóc ngắn', 'Tóc dài'],
                  look >> 1,
                  (i: number) => style(i * 2 + (look % 2)),
                ],
                [
                  'Trang phục',
                  ['Áo chàm', 'Sơ mi'],
                  look % 2,
                  (i: number) => style(look - (look % 2) + i),
                ],
              ].map(([title, options, v, set]) => (
                <label key={String(title)}>
                  {String(title)}
                  <select
                    value={Number(v)}
                    onChange={(e) => (set as (v: number) => void)(+e.target.value)}
                  >
                    {(options as string[]).map((x, i) => (
                      <option key={x} value={i}>
                        {x}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </details>
            <button className="gold" disabled={!name.trim()} onClick={() => show('Chọn mở đầu')}>
              Tiếp tục <ChevronRight />
            </button>
          </>
        )
      case 'Chọn mở đầu': {
        const enter = (entry: (typeof openings)[number]) => {
          const a = begin(name.trim(), route, avatar, entry)
          analytics.track('game_started')
          analytics.track('character_created')
          resume({ version: 4, g: a, checks: [a] })
        }
        return (
          <>
            {openings.map((entry) => (
              <button className="opening" key={entry.key} onClick={() => enter(entry)}>
                <img alt="" src={'/b' + entry.bg + '.webp'} />
                <span>
                  <strong>{entry.title}</strong>
                  {entry.hint}
                </span>
              </button>
            ))}
            <div className="row opening-actions">
              <button onClick={() => show('Tạo nhân vật')}>Sửa nhân vật</button>
              <button
                className="gold"
                onClick={() => enter(openings[Math.floor(Math.random() * openings.length)])}
              >
                Tùy duyên
              </button>
            </div>
          </>
        )
      }
      case 'Cài đặt':
        return prefsPanel
      case 'Tạm dừng':
        return (
          <>
            {menu(pages.slice(0, 10))}
            <button
              onClick={() => {
                if (confirm('Quay về đầu chương?')) jump(g.ch)
              }}
            >
              Chơi lại chương
            </button>
            <button
              onClick={() => {
                show()
                play(false)
              }}
            >
              Về trang chủ
            </button>
            {import.meta.env.DEV && menu(['Kiểm thử'])}
          </>
        )
      case 'Hồ sơ của tôi':
        return (
          <>
            <div className="avatar">
              <Portrait id={g.look + 9} />
            </div>
            <h3>
              {g.name} · {age(g)} tuổi
            </h3>
            <p>{status(g)}</p>
            <p>
              {['Làm nương', 'Thị trấn', 'Thành phố', 'Học nghề', 'Chủ tiệm'][
                ['farm', 'town', 'city', 'study', 'shop'].findIndex((x) => f[x])
              ] ?? 'Tìm việc'}{' '}
              · {g.seconds}s
            </p>
            {Object.values(g.v).map((v, i) => (
              <p key={i}>
                {['Tiền (triệu)', 'Tay nghề', 'Sức khỏe', 'Tinh thần', 'Gia đình', 'Danh tiếng'][i]} ·{' '}
                {v}
              </p>
            ))}
          </>
        )
      case 'Quan hệ':
        return contacts
      case 'Hồ sơ nhân vật':
        return (
          <>
            <div className="avatar">
              <Portrait id={npc} />
            </div>
            <h3>
              {cast[npc][0]} · {Number(cast[npc][1]) + age(g) - 22} tuổi
            </h3>
            <p>{cast[npc][2]}</p>
            {['Tình cảm', 'Tin tưởng', 'Tôn trọng'].map((x, i) => (
              <p key={x}>
                {x}
                <progress value={Object.values(rel)[i]} max={100} />
              </p>
            ))}
            <button
              onClick={() => {
                ping(true)
                show('Cuộc gọi')
              }}
            >
              <Phone />
              Gọi điện
            </button>
            {menu(['Quan hệ', 'Điện thoại'])}
          </>
        )
      case 'Cuộc gọi':
        return (
          <>
            <h3>{cast[npc][0]}</h3>
            <p>
              {rel.familiarity <= 10
                ? 'Thuê bao chưa trả lời…'
                : rel.trust < 40
                  ? 'Lúc khác nói chuyện nhé. Giờ tôi cần yên tĩnh.'
                  : 'Nghe rõ không? Ở đây gió to lắm. Nhớ giữ sức nhé, ' + g.name + '!'}
            </p>
            <button onClick={() => show('Điện thoại')}>Kết thúc cuộc gọi</button>
          </>
        )
      case 'Điện thoại':
        return (
          <>
            <div className="grid grid-cols-2 gap-2">
              {['Tin nhắn', 'Danh bạ', 'Ảnh', 'Lịch hẹn'].map((x, i) => (
                <button className={tab === i ? 'active' : ''} key={x} onClick={() => setTab(i)}>
                  {x}
                </button>
              ))}
            </div>
            {tab === 1 ? (
              contacts
            ) : tab === 2 ? (
              <div className="grid grid-cols-2 gap-2">
                {[...new Set(g.events.map((e) => e.bg))].map((i) => (
                  <img src={'/b' + i + '.webp'} key={i} />
                ))}
              </div>
            ) : tab === 3 ? (
              <p>
                {g.ch < 14 ? 'Sắp tới · ' + title({ ...g, ch: g.ch + 1 }) : 'Mùa đào năm thứ mười'}
                <br />
                {f.promise ? 'Lời hẹn dưới cây đào' : ''}
              </p>
            ) : g.messages.length ? (
              g.messages
                .map((m, i) => (
                  <section key={i}>
                    <button onClick={() => change((a) => (a.messages[i].read = true))}>
                      {cast[m.who][0]} {m.read ? '' : '· Mới'}
                    </button>
                    {m.read && (
                      <>
                        <p>{m.text}</p>
                        {m.reply ? (
                          <small>Bạn · {m.reply}</small>
                        ) : (
                          mail[m.chapter].slice(1).map((x, j) => (
                            <button
                              key={x}
                              onClick={() =>
                                change((a) => {
                                  a.messages[i].reply = x
                                  a.r[m.who].trust = Math.min(
                                    100,
                                    Math.max(0, a.r[m.who].trust + (j ? -1 : 4)),
                                  )
                                  a.flags.replied = true
                                })
                              }
                            >
                              {x}
                            </button>
                          ))
                        )}
                      </>
                    )}
                  </section>
                ))
                .reverse()
            ) : (
              <p>Chưa có tin nhắn.</p>
            )}
          </>
        )
      case 'Nhật ký':
        return save ? <Journal save={save} /> : null
      case 'Dòng thời gian':
        return timeline.length ? timeline : 'Chưa có lựa chọn.'
      case 'Túi đồ':
        return (
          <p>
            {g.v.money} triệu đồng · Tiền ảo
            <br />
            {Object.entries({
              scarf: 'Khăn chàm',
              ticket: 'Vé phim',
              tools: 'Bộ dụng cụ',
              bike: 'Xe máy',
              ring: 'Quỹ cưới',
              photo: 'Ảnh',
              record: 'Bản thu',
              house: 'Nhà',
              gift: 'Quà',
              album: 'Phim',
              seed: 'Hạt giống',
            })
              .filter(([k]) => f[k])
              .map((x) => x[1])
              .join(' · ') || 'Túi còn trống'}
          </p>
        )
      case 'Thành tựu':
        return collection.badges.map((x) => <p key={x}>✦ {x}</p>)
      case 'Bộ sưu tập kết thúc':
        return (
          <>
            <p>
              Đã mở {collection.ends.length} / {ends.length}
            </p>
            {ends.map(([title, , story, bg], i) =>
              collection.ends.includes(i) ? (
                <section key={i}>
                  <button onClick={() => select(i === detail ? -1 : i)}>
                    <Heart />
                    {title}
                  </button>
                  {detail === i && (
                    <>
                      <img src={'/b' + bg + '.webp'} />
                      <p>{story}</p>
                    </>
                  )}
                </section>
              ) : (
                <p key={i}>
                  <Lock size={15} /> Kết thúc {i + 1}
                </p>
              ),
            )}
          </>
        )
      case 'Chọn chương':
        return titles.map((x, i) => (
          <button
            key={x}
            disabled={!save?.checks[i]}
            onClick={() => confirm('Quay lại đầu chương và thay tiến trình hiện tại?') && jump(i)}
          >
            {i + 1}. {save?.checks[i] ? title(save.checks[i]) : x}
          </button>
        ))
      case 'Sao lưu và khôi phục':
        return (
          <>
            {[1, 2, 3].map((i) => {
              let a = load('slot' + i)
              return (
                <section key={i}>
                  <p>
                    Ô {i} · {a ? a.g.name + ' · Chương ' + (a.g.ch + 1) : 'Trống'}
                  </p>
                  <div className="row">
                    <button
                      disabled={!save}
                      onClick={() => {
                        if (!a || confirm('Ghi đè ô này?')) {
                          write('slot' + i, save)
                          note('Đã lưu ô ' + i + ' ✓ ' + new Date().toLocaleTimeString())
                        }
                      }}
                    >
                      Lưu
                    </button>
                    <button disabled={!a} onClick={() => a && resume(a)}>
                      Tải
                    </button>
                  </div>
                </section>
              )
            })}
            <button disabled={!save} onClick={() => download(save)}>
              Xuất bản lưu
            </button>
            <label>
              Nhập bản lưu
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  try {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const a = migrate(JSON.parse(await file.text()))
                    for (const game of [a.g, ...a.checks]) {
                      if (game.at % 4 !== 0) {
                        const scenes = chapter.parse(
                          await chapters['./story/' + game.route + '-' + game.ch + '.json'](),
                        )
                        if (!scenes[Math.floor(game.at / 4)]?.choices[game.at % 4 === 3 ? game.pick : 0])
                          throw Error('Nút sai')
                      }
                    }
                    if (confirm('Thay bản tự lưu?')) resume(a)
                  } catch {
                    note('Tệp không hợp lệ.')
                  }
                }}
              />
            </label>
          </>
        )
      case 'Trợ giúp':
        return (
          <p>
            Chạm vào lời thoại hoặc bấm Tiếp theo để hiện cả câu. Bấm lần nữa để đọc câu kế tiếp. Dùng
            phím cách hoặc Enter và phím số khi chọn. Tự động dừng khi bạn cần lựa chọn. Điện thoại nhận
            thư trong truyện. Quan hệ, tiền và ký ức ảnh hưởng đến tương lai. Chương chuyển tự động. Chạm
            tiêu đề để đọc tiếp ngay. Nhật ký có phần tóm tắt và toàn văn theo chương. Game tự nhớ lần
            chơi gần nhất trên trình duyệt này. Chọn mở đầu mới sẽ thay phiên cũ. Mở ☰ để quay lại
            chương cũ.
          </p>
        )
      case 'Thông tin':
        return (
          <p>
            Duyên Tình Bản Mông · Love Beyond the Mountains
            <br />
            Bản Mây và nhân vật là hư cấu. Tranh tạo bằng OpenAI ImageGen. Nhạc tổng hợp Web Audio. Font
            Be Vietnam Pro, Dancing Script và Playfair Display. Bản thử nghiệm cần được cộng đồng am hiểu
            văn hóa góp ý.
          </p>
        )
      case 'Quyền riêng tư':
        return (
          <p>
            Tiến trình và tên chỉ lưu trong trình duyệt này. Điện thoại hoàn toàn mô phỏng. Không gửi dữ
            liệu phân tích, không quảng cáo. Xóa dữ liệu trong Cài đặt. Tệp đã xuất cần xóa riêng.
          </p>
        )
      case import.meta.env.DEV ? 'Kiểm thử' : '__disabled':
        return (
          import.meta.env.DEV && (
            <>
              <pre>{JSON.stringify(g, null, 1)}</pre>
              <input
                type="number"
                defaultValue={g.v.money}
                onChange={(e) => change((a) => (a.v.money = Math.max(0, Math.floor(+e.target.value))))}
              />
              <p>{ends[ending(g)][0]}</p>
              <button
                onClick={() =>
                  download(
                    data.map((scene, i) => ({
                      ...scene,
                      id: i,
                      next: following({ ...g, at: i * 4 }, data),
                      choices: scene.choices.map((c, j) => ({
                        ...c,
                        path: [4 * i, 4 * i + 1, 4 * i + 2, 'result-' + i + '-' + j, 4 * i + 4],
                      })),
                    })),
                    'graph',
                  )
                }
              >
                Xuất chương
              </button>
              <button
                onClick={async () =>
                  note(
                    String(
                      await new AdService(
                        new DevelopmentAdProvider(
                          confirm('Mô phỏng xác minh?') ? 'verified' : 'cancelled',
                        ),
                      ).showRewarded(),
                    ),
                  )
                }
              >
                Mô phỏng quảng cáo
              </button>
              <button
                onClick={() => {
                  let ch = Number(prompt('Chương 1–15')) - 1,
                    at = Number(prompt('Vị trí cảnh (từ 0)')) * 4
                  if (
                    ch >= 0 &&
                    ch < 15 &&
                    at >= 0 &&
                    Number.isInteger(ch) &&
                    at < limit({ ...g, ch }) &&
                    Number.isInteger(ch) &&
                    Number.isInteger(at)
                  ) {
                    change((a) => {
                      a.ch = ch
                      a.at = at
                      a.pick = 0
                    })
                    show()
                  }
                }}
              >
                Đến nút
              </button>
              {data.map((x) => (
                <img key={x.text} src={'/b' + x.bg + '.webp'} />
              ))}
            </>
          )
        )
    }
  }
  return (
    <main className={prefs.reduce ? 'reduce' : ''} onClickCapture={() => ping()}>
      <div className="land" />
      {!playing ? (
        <>
          <div className="petals">
            {Array.from({ length: 17 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 99) + '%',
                  animationDelay: -i * 2.7 + 's',
                  animationDuration: 9 + (i % 7) + 's',
                }}
              />
            ))}
          </div>
          <div className="utils">
            <button aria-label="Âm thanh" onClick={() => configure({ on: !prefs.on })}>
              {prefs.on ? <Volume2 /> : <VolumeX />}
            </button>
            <button aria-label="Trợ giúp" onClick={() => show('Trợ giúp')}>
              <HelpCircle />
            </button>
          </div>
          <div className="home">
            <div className="brand">
              <div className="orn">
                <Mountain />
              </div>
              <h1>
                Duyên Tình
                <br />
                <span>Bản Mông</span>
              </h1>
              <div className="orn">◆</div>
              <p>
                Mỗi lựa chọn là một ngã rẽ.
                <br />
                Mỗi ngã rẽ là một cuộc đời.
              </p>
            </div>
            <nav>
              {save && (
                <button className="gold" onClick={() => resume(save)}>
                  <Play />
                  <span className="resume-label">
                    Tiếp tục
                    <small>
                      {g.name} · {end ? 'Đã hoàn thành' : 'Chương ' + (g.ch + 1)}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              )}
              <button className={save ? undefined : 'gold'} onClick={() => show('Hành trình mới')}>
                <BookOpen />
                {save ? 'Chơi mới' : 'Bắt đầu câu chuyện'}
                <ChevronRight />
              </button>
              <div className="mini">
                <button onClick={() => show(pages[7])}>
                  <Images />
                  Bộ sưu tập kết thúc
                </button>
                <button onClick={() => show('Cài đặt')}>
                  <Settings />
                  Cài đặt
                </button>
              </div>
            </nav>
          </div>
        </>
      ) : (
        <article
          style={{
            backgroundImage:
              'linear-gradient(#051d2899,transparent 24%,transparent 42%,#06181efc),url(/b' +
              (end ? ends[ending(g)][3] : (s?.bg ?? data.at(-1)?.bg ?? 2)) +
              '.webp)',
          }}
        >
          <header>
            <button aria-label="Tạm dừng" onClick={() => show('Tạm dừng')}>
              <Menu />
            </button>
            <div>
              <small>
                CHƯƠNG {g.ch + 1} · {age(g)} TUỔI
              </small>
              <br />
              {title(save?.checks[g.ch] ?? g)}
            </div>
            <button aria-label="Quan hệ" onClick={() => show('Quan hệ')}>
              <Users />
            </button>
            <button
              aria-label="Điện thoại"
              className={msg ? 'unread' : ''}
              onClick={() => show('Điện thoại')}
            >
              <Smartphone />
            </button>
          </header>
          {done && !end ? (
            <button className="interlude" aria-label="Tiếp tục đọc" onClick={turnPage}>
              <motion.div initial={{ opacity: prefs.reduce ? 1 : 0 }} animate={{ opacity: 1 }}>
                <small>{g.ch === 14 ? 'LỜI KẾT' : 'CHƯƠNG ' + (g.ch + 2)}</small>
                <h2>{g.ch === 14 ? 'Sau mười mùa hoa' : title({ ...g, ch: g.ch + 1 })}</h2>
                <span>❦</span>
                <p>{bridges[g.ch]}</p>
              </motion.div>
            </button>
          ) : end ? (
            <div className="finish">
              <small>
                KẾT THÚC {ending(g) + 1} / {ends.length}
              </small>
              <h2>{ends[ending(g)][0]}</h2>
              <p>{ends[ending(g)][2]}</p>
              <p>
                {g.name} · {age(g)} tuổi · {status(g)} {f.date ? String(cast[g.focus][0]) : ''}
              </p>
              <button className="gold" onClick={() => show('Hành trình mới')}>
                Chơi lượt mới
              </button>
              {menu(['Nhật ký', 'Dòng thời gian', 'Thành tựu'])}
              <button
                onClick={() => {
                  play(false)
                  show()
                }}
              >
                Về trang chủ
              </button>
            </div>
          ) : s ? (
            <>
              {who >= 0 && who < 8 && (
                <div className="stage">
                  {g.ch > 0 && who !== g.focus && s.bg === 1 && (
                    <img className="quiet" src={'/s' + g.focus + '.webp'} alt="" />
                  )}
                  <img
                    src={'/s' + who + '.webp'}
                    alt={String(cast[who][0])}
                    onError={(e) => (e.currentTarget.hidden = true)}
                  />
                </div>
              )}
              <motion.div
                className={narrator ? 'dialog narration' : 'dialog'}
                key={g.ch + '-' + g.at}
                initial={{ opacity: prefs.reduce ? 1 : 0.65 }}
                animate={{ opacity: 1 }}
              >
                {choice ? (
                  <>
                    <small>{cast[who][0]}</small>
                    <p>{format(g, s.speech)}</p>
                    {s.choices.map(
                      (c, i) =>
                        test(g, c.when) && (
                          <button key={i} disabled={!allowed(g, c)} onClick={() => advance(i)}>
                            {!allowed(g, c) && <Lock size={16} />}
                            {format(g, c.label)}
                          </button>
                        ),
                    )}
                  </>
                ) : (
                  <button className="talk" onClick={() => advance()}>
                    {narrator ? (
                      <b>
                        <Flower2 size={18} /> {places[s.bg]}
                      </b>
                    ) : (
                      <b>
                        <Portrait id={g.at % 4 === 1 || !s.choices.length ? who : g.look + 9} />
                        {g.at % 4 === 1 || !s.choices.length ? cast[who][0] : g.name}
                      </b>
                    )}
                    {full ? text : text.slice(0, length)}
                    <span>◆</span>
                  </button>
                )}
                <footer>
                  <button onClick={() => show('Nhật ký')}>
                    <History />
                    Nhật ký
                  </button>
                  <button
                    className={auto ? 'active' : ''}
                    aria-pressed={auto}
                    disabled={choice}
                    onClick={() => setAuto(!auto)}
                  >
                    {auto ? <Pause /> : <Play />}Tự động
                  </button>
                  <button
                    disabled={choice}
                    onClick={() => {
                      setAuto(false)
                      advance()
                    }}
                  >
                    Tiếp theo <ChevronRight />
                  </button>
                </footer>
              </motion.div>
            </>
          ) : (
            <p>Đang mở chương…</p>
          )}
        </article>
      )}
      {modal && (
        <div
          className="shade"
          onClick={(e) => {
            if (e.target === e.currentTarget) show()
          }}
        >
          <motion.aside
            className={modal === 'Tạo nhân vật' ? 'creation' : undefined}
            role="dialog"
            aria-label={modal}
            key={modal}
            initial={prefs.reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="top">
              <h2>{modal}</h2>
              <button aria-label="Đóng" onClick={() => show()}>
                <X />
              </button>
            </div>
            {notice && <p role="status">{notice}</p>}
            {panel()}
          </motion.aside>
        </div>
      )}
      {error && (
        <button className="error" onClick={() => useGame.setState({ error: '' })}>
          {error}
          <Check />
        </button>
      )}
      {splash && (
        <div className="shade splash">
          <Mountain /> BẢN MÂY
        </div>
      )}
    </main>
  )
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <button onClick={() => location.reload()}>Không mở được cảnh. Tải lại</button>
    ) : (
      this.props.children
    )
  }
}
createRoot(document.getElementById('root')!).render(
  <Boundary>
    <App />
  </Boundary>,
)
