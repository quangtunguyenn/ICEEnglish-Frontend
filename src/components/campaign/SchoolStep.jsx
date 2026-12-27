import { useState } from 'react'
import { getMySchool, OTHER_SCHOOL } from '../../services/campaign'
import { Icon } from '../Icon'
import { Button } from '../ui'
import { Character, getCharacter } from './Character'

const TAKES_EXAM = [['YES', 'Có'], ['MAYBE', 'Đang tính'], ['NO', 'Không']]

export function SchoolStep({ schools, onDone, onSkip }) {
  const [choice, setChoice] = useState('')
  const [typed, setTyped] = useState('')
  const [takesExam, setTakesExam] = useState(getMySchool().takesExam)
  const isOther = choice === OTHER_SCHOOL

  function submit(event) {
    event.preventDefault()
    if (choice) onDone({ school: (isOther && typed.trim()) || choice, takesExam })
  }

  return (
    <form className="animate-fade" onSubmit={submit}>
      <h2 className="text-2xl font-extrabold">Xong rồi! Em học trường nào?</h2>
      <fieldset className="mt-4">
        <legend className="sr-only">Chọn trường</legend>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[...schools, OTHER_SCHOOL].map((school) => {
            const character = getCharacter(school)
            return (
              <label className="relative flex min-h-14 flex-col items-center justify-end gap-1.5 overflow-hidden rounded-2xl border-2 border-ice-line bg-white px-1.5 pb-2.5 pt-2 text-center text-[0.95rem] font-bold leading-tight text-ice-navy hover:bg-ice-gold-50 has-checked:border-ice-navy has-checked:bg-ice-gold-100 has-focus-visible:outline-3 has-focus-visible:outline-ice-blue" key={school}>
                <input checked={choice === school} className="sr-only" name="school" onChange={() => setChoice(school)} type="radio" value={school} />
                {character ? <Character className="h-20 w-auto sm:h-24" eager id={character} /> : <Icon className="my-auto text-ice-blue" name="cap" size="2rem" />}
                {school}
              </label>
            )
          })}
        </div>
      </fieldset>
      {isOther && (
        <label className="mt-3 block font-semibold text-ice-navy">Tên trường <span className="font-normal text-ice-muted">(không bắt buộc)</span>
          <input autoComplete="off" className="field mt-1.5" maxLength={60} onChange={(event) => setTyped(event.target.value)} value={typed} />
        </label>
      )}
      <fieldset className="mt-5">
        <legend className="font-bold text-ice-navy">Em có thi tốt nghiệp môn Anh không?</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {TAKES_EXAM.map(([value, label]) => (
            <label className="flex min-h-12 items-center justify-center rounded-xl border-2 border-ice-line bg-white px-2 font-semibold text-ice-navy has-checked:border-ice-navy has-checked:bg-ice-gold-100 has-focus-visible:outline-3 has-focus-visible:outline-ice-blue" key={value}>
              <input checked={takesExam === value} className="sr-only" name="takes-exam" onChange={() => setTakesExam(value)} type="radio" value={value} /> {label}
            </label>
          ))}
        </div>
      </fieldset>
      <Button className="mt-5 w-full" disabled={!choice} size="lg" type="submit">Xem Điểm giả sử</Button>
      <p className="mt-2 text-center text-sm text-ice-muted">
        ICE chỉ đếm số bạn mỗi trường, không hiện tên hay điểm của ai.{' '}
        <button className="link min-h-11" onClick={onSkip} type="button">Bỏ qua, xem điểm luôn</button>
      </p>
    </form>
  )
}
