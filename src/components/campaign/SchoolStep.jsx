import { useState } from 'react'
import { searchSchools } from '../../campaign/board'
import { OTHER_SCHOOL } from '../../services/campaign'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { Character, getCharacter } from './Character'

const tileClass = 'relative flex min-h-14 flex-col items-center justify-end gap-1 overflow-hidden rounded-2xl border-2 border-ice-line bg-white px-1.5 pb-2 pt-2 text-center text-[0.95rem] font-bold leading-tight text-ice-navy transition-colors hover:border-ice-navy hover:bg-ice-gold-50'

function OtherSchool({ schools, onPick, onBack }) {
  const [text, setText] = useState('')
  const found = searchSchools(schools, text)
  const typed = text.trim()
  return (
    <form className="mt-4" onSubmit={(event) => { event.preventDefault(); onPick(found.length === 1 ? found[0] : typed || OTHER_SCHOOL) }}>
      <label className="font-bold text-ice-navy" htmlFor="other-school">Tìm trường của em</label>
      <input autoComplete="off" className="field mt-1.5" id="other-school" maxLength={60} onChange={(event) => setText(event.target.value)} placeholder="Gõ tên trường, không cần dấu" value={text} />
      {found.length > 0 && (
        <ul aria-label="Các trường" className="mt-3 flex max-h-56 flex-wrap gap-2 overflow-y-auto">
          {found.map((school) => (
            <li key={school}><button className="min-h-11 rounded-xl border-2 border-ice-line bg-white px-3.5 font-semibold text-ice-navy hover:border-ice-navy hover:bg-ice-gold-50" onClick={() => onPick(school)} type="button">{school}</button></li>
          ))}
        </ul>
      )}
      <Button className="mt-4 w-full" type="submit" variant="navy">{!typed ? 'Không thấy trường em, cứ vào làm' : found.length === 1 ? `Chọn ${found[0]}` : `Vào làm với tên “${typed}”`}</Button>
      <button className="link mt-1 min-h-11" onClick={onBack} type="button">Quay lại năm trường đầu</button>
    </form>
  )
}

/** Chọn trường trước khi vào bài: chạm một lần là vào câu 1. `current`: trường đang nhớ, khi em muốn đổi. `isSample`: bài làm thử, chưa đếm trường. */
export function SchoolStep({ schools, moreSchools, board, facts, current = '', isSample = false, onPick }) {
  const [other, setOther] = useState(false)
  const counts = new Map(board.schools.map((item) => [item.school, item.count]))
  return (
    <div className="animate-fade mx-auto max-w-2xl">
      <h2 className="text-2xl font-extrabold">Em học trường nào?</h2>
      <p className="mt-1 leading-snug">Chọn trường là vào bài luôn{facts && `: ${facts}`}.</p>
      {other ? <OtherSchool onBack={() => setOther(false)} onPick={onPick} schools={moreSchools} /> : (
        <ul aria-label="Chọn trường" className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {[...schools, OTHER_SCHOOL].map((school) => {
            const character = getCharacter(school)
            const count = counts.get(school)
            const isOther = school === OTHER_SCHOOL
            return (
              <li className="grid" key={school}>
                <button aria-pressed={current ? school === current : undefined} className={`${tileClass} aria-pressed:border-ice-navy aria-pressed:bg-ice-gold-100`} onClick={() => (isOther ? setOther(true) : onPick(school))} type="button">
                  {character ? <Character className="h-20 w-auto sm:h-24" eager id={character} /> : <Icon className="my-auto text-ice-blue" name={isOther ? 'search' : 'cap'} size="2rem" />}
                  {school}
                  {(count > 0 || board.resting === school) && <span className="text-[0.8rem] font-semibold text-ice-muted">{board.resting === school ? 'đang lên sóng' : `${count} bạn`}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-3 text-center text-sm leading-relaxed text-ice-muted">{isSample ? 'Đây là bài làm thử nên chưa tính vào bảng trường. Tập sau ICE nhớ sẵn trường của em.' : 'ICE chỉ đếm số bạn mỗi trường, không hiện tên hay điểm của ai.'}</p>
    </div>
  )
}
