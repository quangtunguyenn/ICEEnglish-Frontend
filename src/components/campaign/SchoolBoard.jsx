import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatSession } from '../../campaign/time'
import { getMySchool } from '../../services/campaign'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { Character, getCharacter } from './Character'
import { Popup } from './Popup'
import { SchoolInvite } from './SchoolInvite'
import { SchoolRanks } from './SchoolRanks'

/** Đua số bạn làm bài, không đua điểm. `compact`: bản trên trang chủ, có đường sang trang chiến dịch. */
export function SchoolBoard({ campaign, compact = false }) {
  const [inviting, setInviting] = useState(false)
  const { round, schools, counting } = campaign
  const { board, winner } = round
  const known = board.schools.length + (board.restingCount > 0 ? 1 : 0)

  return (
    <section aria-labelledby="board-title" className="scroll-mt-16 bg-white py-12 sm:py-20" id="bang-truong">
      <div className="shell grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <div data-reveal>
          <h2 className="display-2" id="board-title">Trường nào đông nhất tập này?</h2>
          <p className="lead mt-4 max-w-md">{board.total > 0 && <strong className="text-ice-navy">{board.total} bạn{known > 1 && ` từ ${known} trường`} đã làm. </strong>}Tính số bạn, không tính điểm. Mỗi bạn một lượt. {counting ? `Khóa sổ ${formatSession(round.closesAt)}.` : 'Tập này đã khóa sổ.'}</p>
          {winner ? (
            <div className="mt-5 flex items-end gap-4 rounded-3xl bg-ice-gold-100 px-5 pt-4">
              {getCharacter(winner) && <Character className="h-28 w-auto shrink-0" id={getCharacter(winner)} />}
              <p className="self-center pb-4 leading-snug"><span className="font-semibold">Trường đông nhất tập này</span><strong className="block text-2xl font-extrabold text-ice-navy">{winner}</strong>Được vinh danh và lên sóng tập kế tiếp.</p>
            </div>
          ) : counting && <p className="mt-4 max-w-md text-lg font-semibold leading-snug text-ice-navy">Trường đông nhất lúc khóa sổ được vinh danh và lên sóng tập kế tiếp.</p>}
          {board.resting && <p className="mt-4 max-w-md leading-relaxed">Tập này {board.resting} lên sóng vì đông nhất tập trước. Trường vẫn được đếm số bạn, còn bảng xếp hạng nhường các trường khác.</p>}
          <div className="mt-6"><Button onClick={() => setInviting(true)} size="lg" variant="navy"><Icon name="users" /> Rủ trường em</Button></div>
          {compact && <Link className="link mt-3 inline-flex min-h-11 items-center gap-2" to="/gia-su">Xem luật chơi và các tập trước <Icon name="arrowRight" size="1rem" /></Link>}
        </div>
        <div data-reveal="0.1">
          {board.total > 0 ? <SchoolRanks board={board} limit={compact ? 5 : 10} mine={getMySchool().school} /> : (
            <div>
              <ul className="flex items-start justify-center gap-1 sm:gap-3">
                {schools.filter(getCharacter).map((school) => (
                  <li className="min-w-0 flex-1" key={school}>
                    <Character className="mx-auto h-[4.6rem] w-auto max-w-none sm:h-28" id={getCharacter(school)} />
                    <p className="mt-2 text-center text-[0.8rem] font-bold leading-tight text-ice-navy sm:text-base">{school}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-center text-lg font-semibold text-ice-navy">{counting ? 'Tập này mới mở, chưa bạn nào làm. Trường em mở hàng nhé?' : 'Tập này đã khóa sổ.'}</p>
            </div>
          )}
          <p className="mt-4 text-sm leading-relaxed text-ice-muted">Trường nào cũng tham gia được. Nhân vật và tình huống là giả định, không đại diện cho nhà trường.</p>
        </div>
      </div>
      {inviting && <Popup onClose={() => setInviting(false)} title="Rủ trường em"><SchoolInvite round={round} /></Popup>}
    </section>
  )
}
