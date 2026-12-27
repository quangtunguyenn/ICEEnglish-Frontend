import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { Character, getCharacter } from './Character'
import { ClassInvite } from './ClassInvite'
import { Popup } from './Popup'

/**
 * Đua số bạn làm bài, không đua điểm. Ít người thì chỉ nêu tên trường dẫn đầu để không ai thấy bảng trống.
 * `compact`: bản trên trang chủ, chỉ ba trường đầu và đường sang trang chiến dịch.
 */
export function SchoolBoard({ campaign, compact = false }) {
  const [inviting, setInviting] = useState(false)
  const { standings, resting, round, schools, counting } = campaign
  const hasNumbers = standings.some((item) => item.count)
  const leader = standings[0]
  const top = hasNumbers ? standings.slice(0, compact ? 3 : 5) : []
  const max = leader?.count ?? 1
  const winner = round.winner

  return (
    <section aria-labelledby="board-title" className="bg-white py-12 sm:py-20">
      <div className="shell grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <div data-reveal>
          <h2 className="display-2" id="board-title">Trường nào đông nhất tuần này?</h2>
          <p className="lead mt-4 max-w-md">Tính số bạn, không tính điểm. Mỗi bạn một lượt mỗi tuần, khóa sổ 18:00 Chủ nhật.</p>
          {winner && <p className="sticker mt-5 text-xl font-extrabold">Trường của tuần: {winner}</p>}
          {resting && <p className="mt-4 leading-relaxed">{resting} vừa thắng tuần trước nên tuần này nghỉ, nhường trường khác.</p>}
          <div className="mt-6"><Button onClick={() => setInviting(true)} size="lg" variant="navy"><Icon name="users" /> Lấy link cho lớp em</Button></div>
          {compact && <Link className="link mt-3 inline-flex min-h-11 items-center gap-2" to="/gia-su">Bảng trường, luật chơi và các tuần trước <Icon name="arrowRight" size="1rem" /></Link>}
          <p className="mt-3 max-w-md leading-relaxed">Lớp nào đủ 20 bạn, thầy ICE chữa riêng cho lớp đó 30 phút online.</p>
        </div>
        <div data-reveal="0.1">
          {hasNumbers ? (
            <ol className="grid gap-4">
              {top.map((item) => (
                <li key={item.school}>
                  <p className="flex items-end justify-between gap-3 text-lg font-bold text-ice-navy">
                    <span className="flex items-end gap-2">{getCharacter(item.school) && <Character className="h-14 w-auto" id={getCharacter(item.school)} />}{item.school}</span>
                    <span className="tabular-nums">{item.count} bạn</span>
                  </p>
                  <span aria-hidden="true" className="mt-1 block h-3.5 overflow-hidden rounded-full bg-ice-sky"><span className={`block h-full rounded-full ${item === leader ? 'bg-ice-gold' : 'bg-ice-blue'}`} style={{ width: `${Math.max(3, (item.count / max) * 100)}%` }} /></span>
                </li>
              ))}
            </ol>
          ) : (
            <div>
              <ul className="flex items-start justify-center gap-1 sm:gap-3">
                {schools.filter(getCharacter).map((school) => (
                  <li className="min-w-0 flex-1" key={school}>
                    <Character className="mx-auto h-[4.6rem] w-auto max-w-none sm:h-28" id={getCharacter(school)} />
                    <p className={`mt-2 text-center text-[0.8rem] font-bold leading-tight sm:text-base ${leader?.school === school ? 'text-ice-navy' : 'text-ice-muted'}`}>{school}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-center text-lg font-semibold text-ice-navy">
                {leader ? `${leader.school} đang dẫn đầu.` : counting ? 'Chưa trường nào vượt lên. Trường em mở hàng nhé?' : 'Tuần này đã khóa sổ.'}
              </p>
            </div>
          )}
          <p className="mt-4 text-sm leading-relaxed text-ice-muted">Trường ngoài danh sách vẫn tham gia được. Nhân vật và tình huống là giả định, không đại diện cho nhà trường.</p>
        </div>
      </div>
      {inviting && <Popup onClose={() => setInviting(false)} title="Mời cả lớp"><ClassInvite week={round.week} /></Popup>}
    </section>
  )
}
