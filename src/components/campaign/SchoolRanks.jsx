import { useState } from 'react'
import { EMPTY_BOARD, rankSchools } from '../../campaign/board'
import { Icon } from '../Icon'
import { Character, getCharacter } from './Character'

/** Xếp hạng trường theo số bạn đã làm một tập. `mine`: trường của em, luôn hiện dù đứng thứ mấy. */
export function SchoolRanks({ board = EMPTY_BOARD, mine = '', limit = 5 }) {
  const [all, setAll] = useState(false)
  const ranked = rankSchools(board)
  const shown = all ? ranked : ranked.filter((item, index) => index < limit || item.school === mine)
  const max = ranked[0]?.count ?? 1
  const extra = [
    board.restingCount > 0 && [`${board.resting}, đang lên sóng nên nghỉ đua`, board.restingCount],
    board.others > 0 && ['Trường khác', board.others],
  ].filter(Boolean)
  return (
    <div>
      <ol className="grid gap-3.5">
        {shown.map((item) => {
          const character = getCharacter(item.school)
          const isMine = item.school === mine
          return (
            <li className={isMine ? '-mx-3 rounded-2xl bg-ice-gold-50 px-3 py-2' : ''} key={item.school}>
              <p className="flex items-center gap-3 font-bold text-ice-navy">
                <span className="w-7 shrink-0 text-center text-2xl font-extrabold tabular-nums"><span className="sr-only">Hạng </span>{item.rank}</span>
                <span aria-hidden="true" className="grid h-12 w-11 shrink-0 place-items-center">{character ? <Character className="h-12 w-auto max-w-none" id={character} /> : <Icon className="text-ice-blue" name="cap" size="1.7rem" />}</span>
                <span className="min-w-0 flex-1 text-lg leading-tight">{item.school}{isMine && <span className="block text-sm font-semibold text-ice-muted">Trường em</span>}</span>
                <span className="shrink-0 text-lg tabular-nums">{item.count} bạn</span>
              </p>
              <span aria-hidden="true" className="ml-10 mt-1.5 block h-3 overflow-hidden rounded-full bg-ice-sky"><span className={`block h-full rounded-full transition-[width] duration-700 ${item.rank === 1 ? 'bg-ice-gold' : 'bg-ice-blue'}`} style={{ width: `${Math.max(3, (item.count / max) * 100)}%` }} /></span>
            </li>
          )
        })}
      </ol>
      {ranked.length > shown.length && <button className="link mt-3 min-h-11" onClick={() => setAll(true)} type="button">Xem cả {ranked.length} trường</button>}
      {extra.length > 0 && (
        <ul className="mt-3 grid gap-1 border-t border-ice-line pt-3 text-ice-muted">
          {extra.map(([label, count]) => <li className="flex justify-between gap-3" key={label}><span>{label}</span><span className="shrink-0 tabular-nums">{count} bạn</span></li>)}
        </ul>
      )}
    </div>
  )
}
