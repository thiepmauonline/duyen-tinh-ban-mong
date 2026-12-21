import { useState } from 'react'
import { age, cast, title, type Save } from './engine'

export function Journal({ save }: { save: Save }) {
  const { g, checks } = save
  const [index, choose] = useState(g.ch)
  const [short, recap] = useState(true)
  const start = checks.find((x) => x.ch === index)
  const next = checks.find((x) => x.ch === index + 1)
  const slice = g.log.slice(start?.log.length ?? 0, next?.log.length)
  const last = next ?? g
  const events = g.events.filter((e) => e.ch === index)
  const focus = cast[last.focus][0]
  const f = last.flags
  const relationship = f.divorce
    ? 'Tôi bắt đầu lại sau cuộc hôn nhân.'
    : f.married
      ? 'Tôi và ' + focus + ' đã thành vợ chồng.'
      : f.cancel
        ? 'Lễ cưới của chúng tôi đã hoãn.'
        : f.engaged
          ? 'Tôi và ' + focus + ' đã đính hôn.'
          : f.date
            ? 'Tôi đang yêu ' + focus + '.'
            : f.kin
              ? 'Chúng tôi dừng lại vì câu chuyện của hai nhà.'
              : f.independent
                ? 'Tôi chọn đi tiếp một mình.'
                : ''
  return (
    <div className="journal">
      <label>
        Đọc lại chương
        <select value={index} onChange={(e) => choose(Number(e.target.value))}>
          {checks.map((x) => (
            <option key={x.ch} value={x.ch}>
              {x.ch + 1}. {title(x)}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <button className={short ? 'active' : ''} onClick={() => recap(true)}>
          Tóm tắt
        </button>
        <button className={!short ? 'active' : ''} onClick={() => recap(false)}>
          Toàn văn
        </button>
      </div>
      <small>
        {g.name} · {age(start ?? g)} tuổi
      </small>
      {short ? (
        <>
          <p>{slice[0] ?? 'Chương này vừa bắt đầu.'}</p>
          {relationship && <p>{relationship}</p>}
          {events.length > 0 && (
            <>
              <small>Những điều tôi đã chọn</small>
              {events.map((e, i) => (
                <p key={i}>❧ {e.label}</p>
              ))}
            </>
          )}
          {slice.length > 1 && <p>{slice.at(-1)}</p>}
        </>
      ) : (
        slice
          .filter((x) => x !== 'Bạn sẽ làm gì?')
          .map((x, i) => (
            <p className={x.startsWith('›') ? 'decision' : ''} key={i}>
              {x}
            </p>
          ))
      )}
    </div>
  )
}
