import { useRef, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  Flower2,
  Heart,
  History,
  Images,
  Lock,
  Play,
  Settings,
  Shuffle,
  UserRound,
  X,
} from 'lucide-react'
import { storage } from '../services'
import { useGame } from '../store'
import {
  names,
  restore,
  saveRun,
  stories,
  surprise,
  trace,
  endingId,
  speakerInfo,
  type Speaker,
  words,
  type Story,
  type Profile,
  type Run,
  type Shelf,
} from './engine'
import './library.css'

function readShelf() {
  const old = useGame.getState().save?.g
  try {
    return {
      data: restore(
        storage.get('shorts'),
        old ? { name: old.name, route: old.route === 1 ? 1 : 0 } : undefined,
      ),
      invalid: false,
    }
  } catch {
    return { data: restore(null), invalid: true }
  }
}

function Art({ story, route, cover = false }: { story: Story; route: number; cover?: boolean }) {
  const [p, q] = names(story, route)
  const duo = !cover && [2, 5, 7, 9].includes(story.id)
  return (
    <div
      className={duo ? 'tale-art duo' : 'tale-art'}
      aria-hidden="true"
      style={{ backgroundImage: 'url(/b' + story.bg + '.webp)' }}
    >
      {duo && <img src={'/s' + q + '.webp'} loading="lazy" alt="" />}
      <img src={'/s' + p + '.webp'} alt="" loading={cover ? 'eager' : 'lazy'} />
    </div>
  )
}

function Voice({ story, run, role }: { story: Story; run: Run; role: Speaker }) {
  const { name, id } = speakerInfo(story, run, role)
  return (
    <span className="voice">
      <img src={'/p' + id + '.webp'} alt="" />
      {name}
    </span>
  )
}

function SpokenText({ text, role }: { text: string; role: Speaker }) {
  if (role === 'n') return text
  const match = /^([^“]*)“(.+)”([^”]*)$/.exec(text)
  if (!match) return text
  return (
    <>
      {match[1] && <span className="aside-line">{match[1]}</span>}“{match[2]}”
      {match[3] && <span className="aside-line">{match[3]}</span>}
    </>
  )
}

function Inlay({ count }: { count: number }) {
  return (
    <span className="inlay" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <i key={i} className={i < count ? 'lit' : ''} />
      ))}
    </span>
  )
}

export function Library({
  panel,
  resume,
  blocked,
}: {
  blocked: boolean
  panel: (title: string) => void
  resume: () => void
}) {
  const { save } = useGame()
  const [initial] = useState(readShelf)
  const [shelf, setShelf] = useState(initial.data)
  const [active, setActive] = useState<Story>()
  const [filter, filterBy] = useState('Tất cả')
  const [sheet, setSheet] = useState<'profile' | 'history' | 'ends' | 'restart'>()
  const [pending, setPending] = useState<Story>()
  const [name, setName] = useState(shelf.player?.name ?? '')
  const [route, setRoute] = useState<Profile['route']>(shelf.player?.route ?? 0)
  const [suggestion] = useState(() => surprise(shelf))
  const scroll = useRef(0)
  const library = useRef<HTMLDivElement>(null)
  const recent = shelf.recent === undefined ? undefined : stories[shelf.recent]
  function inProgress(story: Story) {
    const item = shelf.books[story.id]
    return item && item.run.picks.length < story.beats.length
  }
  const unfinished = recent && inProgress(recent) ? recent : stories.find(inProgress)
  const last = unfinished && shelf.books[unfinished.id].run
  const hero =
    unfinished ??
    (shelf.books[suggestion.id] ? stories.find((story) => !shelf.books[story.id]) : suggestion) ??
    suggestion
  const genres = ['Tất cả', ...new Set(stories.map((s) => s.genre)), 'Đang chơi', 'Đã đọc']
  const visible = stories.filter((s) => {
    const item = shelf.books[s.id]
    return (
      filter === 'Tất cả' ||
      filter === s.genre ||
      (filter === 'Đang chơi' && item && item.run.picks.length < 8) ||
      (filter === 'Đã đọc' && item?.found.length)
    )
  })
  function persist(next: Shelf) {
    setShelf(next)
    try {
      if (initial.invalid) throw Error()
      storage.set('shorts', next)
    } catch {
      useGame.setState({
        error:
          'Không thể lưu truyện ngắn trên trình duyệt này. Tiến trình mới chỉ còn trong phiên hiện tại.',
      })
    }
  }
  function start(story: Story, player = shelf.player, reset = false) {
    if (!player) {
      setPending(story)
      setSheet('profile')
      return
    }
    if (library.current) scroll.current = library.current.scrollTop
    const old = shelf.books[story.id]?.run
    const run = old && !reset ? old : { ...player, picks: [] }
    persist(saveRun(shelf, story, run))
    setActive(story)
    setSheet(undefined)
  }
  function randomStory(exclude?: number) {
    const story = surprise(shelf, exclude)
    start(story, shelf.player, !inProgress(story))
  }
  function leave() {
    setSheet(undefined)
    setActive(undefined)
    requestAnimationFrame(() => library.current?.scrollTo(0, scroll.current))
  }
  function edit() {
    setName(shelf.player?.name ?? '')
    setRoute(shelf.player?.route ?? 0)
    setPending(undefined)
    setSheet('profile')
  }
  const entry = active ? shelf.books[active.id] : undefined
  const run = entry?.run
  const path = active && run ? trace(active, run.picks, run.legacy) : []
  const at = run?.picks.length ?? 0
  const current = path[at]
  const previous = run && at ? path[at - 1].choices[run.picks[at - 1]] : undefined
  const format = (text: string) => (active && run ? words(text, active, run) : text)
  const total = Object.values(shelf.books).reduce((n, item) => n + item.found.length, 0)
  return (
    <>
      {active && entry && run ? (
        <Reader
          blocked={!!sheet}
          key={active.id}
          story={active}
          run={run}
          onExit={leave}
          history={() => setSheet('history')}
          bg={current?.bg ?? path.at(-1)?.bg ?? active.bg}
          role={current?.speaker ?? previous?.reply ?? 'n'}
        >
          <div className="verse" aria-live="polite" key={at}>
            {current ? (
              <>
                {previous?.reply && (
                  <p className="echo">
                    <Voice story={active} run={run} role={previous.reply} />
                    {format(previous.result)}
                  </p>
                )}
                <Voice story={active} run={run} role={current.speaker} />
                <h2>
                  <SpokenText role={current.speaker} text={format(current.text)} />
                </h2>
                {current.choices.map((c, i) => (
                  <button
                    key={i}
                    className="answer"
                    onClick={() => persist(saveRun(shelf, active, { ...run, picks: [...run.picks, i] }))}
                  >
                    <span>{format(c.label)}</span>
                    <ChevronRight size={17} />
                  </button>
                ))}
              </>
            ) : (
              previous && (
                <>
                  <div className="tale-kicker">
                    <Flower2 size={16} /> Kết thúc {endingId(active, previous.ending) + 1} /{' '}
                    {active.ends.length}
                  </div>
                  <h2>{previous.ending}</h2>
                  {previous.reply && <Voice story={active} run={run} role={previous.reply} />}
                  <p>
                    <SpokenText role={previous.reply ?? 'n'} text={format(previous.result)} />
                  </p>
                  <button className="shelf-link" onClick={() => setSheet('ends')}>
                    <Inlay count={entry.found.length} />
                    {entry.found.length}/4 kết thúc đã mở <ChevronRight size={16} />
                  </button>
                  <button className="bloom" onClick={() => start(active, shelf.player, true)}>
                    <History size={17} />
                    Chơi lại
                  </button>
                  <button className="answer" onClick={() => randomStory(active.id)}>
                    <Shuffle size={17} />
                    Truyện ngẫu nhiên
                  </button>
                  <button className="shelf-link" onClick={leave}>
                    Về thư viện
                  </button>
                </>
              )
            )}
          </div>
        </Reader>
      ) : (
        <div
          ref={library}
          aria-hidden={blocked || !!sheet}
          inert={blocked || !!sheet}
          className="library"
        >
          <div className="shelf">
            <div className="mast">
              <div className="wordmark">
                <Flower2 />
                Duyên Tình <span>Bản Mông</span>
              </div>
              <div className="shelf-tools">
                <button aria-label="Nhân vật truyện ngắn" onClick={edit}>
                  <UserRound size={19} />
                  {shelf.player && <span>{shelf.player.name}</span>}
                </button>
                <button aria-label="Cài đặt" onClick={() => panel('Cài đặt')}>
                  <Settings size={19} />
                </button>
              </div>
            </div>
            <div className="spotlight" style={{ backgroundImage: 'url(/b' + hero.bg + '.webp)' }}>
              <Art
                story={hero}
                route={unfinished && last ? last.route : (shelf.player?.route ?? 0)}
                cover
              />
              <div className="spot-copy">
                <div className="tale-kicker">
                  <i />
                  {unfinished ? 'Đang chơi · ' + (last!.picks.length + 1) + '/8' : 'Gợi ý hôm nay'}
                </div>
                <h2>{hero.title}</h2>
                <p>
                  {unfinished && last
                    ? words(trace(hero, last.picks, last.legacy).at(-1)!.text, hero, last)
                    : hero.teaser}
                </p>
                <button className="bloom" onClick={() => start(hero, shelf.player, !unfinished)}>
                  <Play size={16} fill="currentColor" />
                  {unfinished ? 'Tiếp tục truyện' : 'Chơi ngay'}
                </button>
              </div>
            </div>
            <div className="long-row">
              <BookOpen size={22} />
              <div>
                <strong>Một đời ở Bản Mây</strong>
                {save ? (
                  <button className="resume-label" onClick={resume}>
                    Tiếp tục{' '}
                    <span>
                      {save.g.name} ·{' '}
                      {save.g.flags.finished ? 'Đã hoàn thành' : 'Chương ' + (save.g.ch + 1)}
                    </span>
                  </button>
                ) : (
                  <small>Truyện dài · 15 chương</small>
                )}
              </div>
              <button
                className="saga"
                aria-label={save ? 'Chơi mới' : 'Bắt đầu câu chuyện'}
                onClick={() => panel('Hành trình mới')}
              >
                {save ? 'Chơi mới' : 'Bắt đầu'}
                <ChevronRight size={16} />
              </button>
              <button aria-label="Bộ sưu tập kết thúc" onClick={() => panel('Bộ sưu tập kết thúc')}>
                <Images size={18} />
              </button>
            </div>
            <div className="catalog-top">
              <div>
                <h2>Truyện ngắn</h2>
                <small>
                  {stories.length} truyện · {total}/{stories.length * 4} kết thúc
                </small>
              </div>
              <button onClick={() => randomStory(unfinished?.id)}>
                <Shuffle size={17} />
                Tùy duyên
              </button>
            </div>
            <div className="genres">
              {genres.map((genre) => (
                <button key={genre} aria-pressed={filter === genre} onClick={() => filterBy(genre)}>
                  {genre}
                </button>
              ))}
            </div>
            <div className="covers">
              {visible.map((story) => {
                const item = shelf.books[story.id]
                const count = item?.found.length ?? 0
                const progress = item?.run.picks.length
                return (
                  <button key={story.id} className="cover-card" onClick={() => start(story)}>
                    <Art story={story} route={item?.run.route ?? shelf.player?.route ?? story.id % 2} />
                    <span className="ribbon">
                      {progress === undefined
                        ? story.genre
                        : progress < 8
                          ? 'Đang chơi'
                          : count === 4
                            ? 'Đã mở hết'
                            : 'Đã đọc'}
                    </span>
                    <span className="cover-label">
                      <strong>{story.title}</strong>
                      <span>
                        <Inlay count={count} />
                        {count}/4 · ~3 phút
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            {!visible.length && (
              <div className="empty-shelf">
                Chưa có truyện nào ở đây.<button onClick={() => filterBy('Tất cả')}>Xem tất cả</button>
              </div>
            )}
          </div>
        </div>
      )}
      {sheet && (
        <div
          className="shade"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSheet(undefined)
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            className="tale-sheet"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSheet(undefined)
            }}
          >
            <div className="top">
              <h2>
                {
                  {
                    profile: 'Nhân vật của bạn',
                    history: 'Nhật ký',
                    ends: 'Kết thúc',
                    restart: 'Chơi lại từ đầu?',
                  }[sheet]
                }
              </h2>
              <button aria-label="Đóng" onClick={() => setSheet(undefined)}>
                <X />
              </button>
            </div>
            {sheet === 'profile' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const player = { name: name.trim(), route }
                  if (!player.name) return
                  if (pending) start(pending, player)
                  else {
                    persist({ ...shelf, player })
                    setSheet(undefined)
                  }
                }}
              >
                <small>{pending ? pending.title : 'Áp dụng cho lượt truyện ngắn mới'}</small>
                <label>
                  Tên của bạn
                  <input
                    placeholder="Tên của bạn"
                    value={name}
                    maxLength={24}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <div className="row">
                  {(['Nam', 'Nữ'] as const).map((x, i) => (
                    <button
                      type="button"
                      key={x}
                      aria-pressed={route === i}
                      className={route === i ? 'active' : ''}
                      onClick={() => setRoute(i === 0 ? 0 : 1)}
                    >
                      {x}
                      {route === i && <Check size={16} />}
                    </button>
                  ))}
                </div>
                <button className="gold" disabled={!name.trim()}>
                  {pending ? 'Vào truyện' : 'Lưu nhân vật'}
                </button>
              </form>
            )}
            {sheet === 'history' && run && active && (
              <>
                <button onClick={() => setSheet('ends')}>
                  Xem kết thúc đã mở <Heart size={17} />
                </button>
                {run.legacy && <p>Chơi lại từ đầu để khám phá các nhánh mới.</p>}
                {at > 0 && (
                  <button onClick={() => setSheet('restart')}>
                    Chơi lại từ đầu <History size={17} />
                  </button>
                )}
                {at === 0 && <p>Chọn câu trả lời đầu tiên để bắt đầu nhật ký.</p>}
                {run.picks.map((pick, i) => {
                  const row = path[i],
                    c = row.choices[pick]
                  return (
                    <div className="memory" key={i}>
                      <small>
                        {i + 1} · {speakerInfo(active, run, row.speaker).name} · {format(row.text)}
                      </small>
                      <p>› {format(c.label)}</p>
                      {c.reply && <Voice story={active} run={run} role={c.reply} />}
                      {format(c.result)}
                    </div>
                  )
                })}
              </>
            )}
            {sheet === 'restart' && active && run && (
              <>
                <p>Thay lượt đang chơi của truyện này? Các kết thúc đã mở vẫn được giữ.</p>
                <button className="gold" onClick={() => start(active, shelf.player, true)}>
                  Chơi lại
                </button>
              </>
            )}
            {sheet === 'ends' &&
              active &&
              entry &&
              active.ends.map((c, i) => (
                <div className="memory" key={i}>
                  {entry.found.includes(i) ? (
                    <>
                      <small>{c.ending}</small>
                      <p>
                        {c.reply && <Voice story={active} run={entry.run} role={c.reply} />}
                        {format(c.result)}
                      </p>
                    </>
                  ) : (
                    <small>
                      <Lock size={15} />{' '}
                      {!entry.run.legacy && i === 3
                        ? 'Kết thúc ẩn · Thử một ngã rẽ khác'
                        : entry.run.legacy && c.rule
                          ? 'Kết thúc ẩn · Thử lựa chọn khác ở cảnh ' + (c.rule.beat + 1)
                          : 'Kết thúc ' + (i + 1)}
                    </small>
                  )}
                </div>
              ))}
          </aside>
        </div>
      )}
    </>
  )
}

function Reader({
  role,
  blocked,
  story,
  run,
  onExit,
  history,
  bg,
  children,
}: {
  blocked: boolean
  story: Story
  run: Run
  onExit: () => void
  history: () => void
  role: Speaker
  bg: number
  children: React.ReactNode
}) {
  const face = speakerInfo(story, run, role)
  return (
    <div
      aria-hidden={blocked}
      inert={blocked}
      className="reader"
      style={{ backgroundImage: 'url(/b' + bg + '.webp)' }}
    >
      <div className="reader-bar">
        <button aria-label="Về thư viện" onClick={onExit}>
          <ArrowLeft />
        </button>
        <div>
          <small>
            {story.genre} · {Math.min(8, run.picks.length + 1)}/8
          </small>
          <strong>{story.title}</strong>
        </div>
        <button aria-label="Nhật ký" onClick={history}>
          <History />
        </button>
      </div>
      <div className="steps">
        {story.beats.map((_, i) => (
          <i key={i} className={i <= run.picks.length ? 'lit' : ''} />
        ))}
      </div>
      <div className="portrait-space">
        {role !== 'n' && <img key={face.id} alt={face.name} src={'/s' + face.id + '.webp'} />}
      </div>
      {children}
    </div>
  )
}
