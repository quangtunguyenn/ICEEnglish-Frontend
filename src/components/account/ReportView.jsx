import { formatScore } from '../../config/site'
import { getPartLabel } from '../../utils/examList'
import { formatDate } from '../../utils/mockScoreFormat'
import { formatVietnamTime } from '../../utils/serverTime'
import { Icon } from '../Icon'
import { ScoreChart } from '../ScoreChart'
import { Bubble, PageHeader, StateNote } from '../ui'
import { ContactButtons } from './ContactIce'
import { REPORT_DAYS, summarizeReport } from './reportSummary'

const DAY_LETTERS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

const PART_MEANINGS = {
  GRAMMAR: 'Chọn đáp án đúng ngữ pháp. Dạng này cần nắm lại từng điểm ngữ pháp rồi làm nhiều câu ngắn.',
  CLOZE_TEST: 'Đọc một đoạn ngắn rồi chọn từ cho chỗ trống. Dạng này cần từ vựng và ngữ pháp căn bản.',
  ARRANGEMENT: 'Xếp các câu rời thành một đoạn hợp lý. Dạng này cần nhìn ra câu nào nối với câu nào.',
  READING_8: 'Đọc một bài ngắn rồi trả lời câu hỏi. Dạng này cần vốn từ và thói quen tìm dẫn chứng trong bài.',
  READING_10: 'Đọc một bài dài rồi trả lời câu hỏi. Dạng này cần đọc đều mỗi tuần và biết chia thời gian.',
  FILLIN_CLOZE: 'Chọn câu hoặc cụm từ cho chỗ trống trong đoạn văn. Dạng này cần nắm chắc cấu trúc câu.',
}

function Panel({ title, id, children, className = '' }) {
  return (
    <section aria-labelledby={id} className={`panel p-5 sm:p-7 ${className}`}>
      <h2 className="text-xl font-bold" id={id}>{title}</h2>
      {children}
    </section>
  )
}

function StudyDays({ days, studiedDays }) {
  return (
    <Panel id="report-days" title={`${studiedDays} trên ${REPORT_DAYS} ngày qua con có học`}>
      <ol className="mt-5 grid max-w-sm grid-cols-7 gap-x-1 gap-y-3">
        {days.map(({ day, done }) => (
          <li className="grid justify-items-center gap-1" key={day}>
            <Bubble on={done ? 'gold' : undefined} size="2.2rem">{done && <Icon name="check" size="1rem" strokeWidth={3.4} />}</Bubble>
            <span className="text-xs font-semibold text-ice-muted">{DAY_LETTERS[(day + 4) % 7]}<span className="sr-only">{done ? ' có học' : ' không học'}</span></span>
          </li>
        ))}
      </ol>
      <p className="mt-4 leading-relaxed text-ice-muted">Tính ngày con làm đề, ôn thẻ hoặc lưu từ mới trên website. Giờ học trên lớp không nằm trong số này.</p>
    </Panel>
  )
}

function describeTrend({ direction, size, before, now }) {
  const last = size === 1 ? 'Đề gần nhất' : `Trung bình ${size} đề gần nhất`
  const previous = size === 1 ? 'đề ngay trước đó' : `${size} đề trước đó`
  if (direction === 'same') return `${last} được ${formatScore(now)} điểm, gần như bằng ${previous} (${formatScore(before)}).`
  return `${last} được ${formatScore(now)} điểm, ${direction === 'up' ? 'cao' : 'thấp'} hơn ${previous} (${formatScore(before)}).`
}

function Exams({ report }) {
  if (!report.examCount) {
    return (
      <Panel id="report-exams" title="Con chưa nộp đề nào trên website">
        <p className="mt-2 leading-relaxed">Khi con nộp đề đầu tiên, điểm sẽ hiện ở đây.</p>
      </Panel>
    )
  }
  return (
    <Panel id="report-exams" title={`Con đã nộp ${report.examCount} đề, ${report.recentExams} đề trong ${REPORT_DAYS} ngày qua`}>
      <p className="mt-2 leading-relaxed">
        {report.trend
          ? describeTrend(report.trend)
          : `Đề đầu tiên được ${formatScore(report.latest.score)} điểm. Cần thêm vài đề nữa mới thấy con tiến hay lùi.`}
      </p>
      <div className="mt-6"><ScoreChart label="Điểm các đề gần đây" points={report.points} /></div>
      <p className="mt-4 leading-relaxed text-ice-muted">
        Đề gần nhất: {report.latest.title || 'Đề luyện'}, ngày {formatDate(report.latest.at, true)}. Điểm mỗi đề lên xuống một chút là bình thường.
        {report.repeated && ' Có đề con làm lại nhiều lần, điểm lần sau thường cao hơn.'}
      </p>
    </Panel>
  )
}

function Part({ label, part }) {
  return (
    <div>
      <dt className="font-semibold text-ice-muted">{label}</dt>
      <dd>
        <span className="mt-1 block text-lg font-bold text-ice-navy">{getPartLabel(part.partType)}: đúng {part.correct}/{part.answered} câu</span>
        {PART_MEANINGS[part.partType] && <span className="mt-1 block leading-relaxed">{PART_MEANINGS[part.partType]}</span>}
      </dd>
    </div>
  )
}

function Parts({ parts }) {
  return (
    <Panel id="report-parts" title="Dạng bài mạnh và yếu">
      {!parts && <p className="mt-2 leading-relaxed">Chưa đủ bài làm để so các dạng với nhau. Con làm thêm một, hai đề là có.</p>}
      {parts?.even && <p className="mt-2 leading-relaxed">Các dạng bài của con đang đều nhau, chưa có dạng nào yếu hẳn.</p>}
      {parts && !parts.even && (
        <dl className="mt-4 grid gap-5">
          <Part label="Làm đúng nhiều nhất" part={parts.strongest} />
          <Part label="Cần luyện thêm" part={parts.weakest} />
        </dl>
      )}
    </Panel>
  )
}

function Goal({ report: { goal, current, averaged } }) {
  return (
    <Panel id="report-goal" title="Mục tiêu và hiện tại">
      {(goal || current !== null) && (
        <dl className="mt-3 grid grid-cols-2 gap-4">
          <div><dt className="text-ice-muted">Con đặt mục tiêu</dt><dd className="text-3xl font-extrabold text-ice-navy">{goal ? formatScore(goal.target) : 'Chưa đặt'}</dd></div>
          <div><dt className="text-ice-muted">{averaged > 1 ? `Trung bình ${averaged} đề gần nhất` : 'Đề gần nhất'}</dt><dd className="text-3xl font-extrabold text-ice-navy">{current === null ? 'Chưa có' : formatScore(current)}</dd></div>
        </dl>
      )}
      <p className="mt-3 leading-relaxed">
        {!goal && 'Con chưa đặt điểm mục tiêu. Anh chị có thể nhắc con mở mục Lộ trình để đặt.'}
        {goal && goal.questions === null && 'Con làm vài đề là biết còn cách mục tiêu bao xa.'}
        {goal?.reached && 'Điểm luyện tập đang ở mức mục tiêu. Con cần giữ nhịp tới ngày thi.'}
        {goal && !goal.reached && goal.questions !== null && `Con cần đúng thêm khoảng ${goal.questions} câu mỗi đề. Mỗi câu 0,25 điểm.`}
      </p>
    </Panel>
  )
}

export function ReportView({ report: data, today, zalo }) {
  const report = summarizeReport(data, today)
  const empty = !report.examCount && !report.studiedDays && !report.words
  return (
    <div className="shell pb-16">
      <PageHeader
        description={report.updatedAt ? `Cập nhật lúc ${formatVietnamTime(report.updatedAt)}, lấy từ bài con tự làm trên website ICE English.` : 'Lấy từ bài con tự làm trên website ICE English.'}
        title={report.name ? `Việc học tiếng Anh của ${report.name}` : 'Việc học tiếng Anh của con'}
      />
      {empty ? (
        <StateNote title="Chưa có gì để xem">Con chưa làm đề hay lưu từ nào bằng tài khoản này. Anh chị mở lại đường dẫn này sau khi con bắt đầu học.</StateNote>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="grid gap-5"><Exams report={report} /><Parts parts={report.parts} /></div>
          <div className="grid gap-5">
            <StudyDays days={report.days} studiedDays={report.studiedDays} />
            <Goal report={report} />
            <Panel id="report-words" title={report.words ? `${report.words} từ trong sổ từ vựng` : 'Con chưa lưu từ vựng nào'}>
              <p className="mt-2 leading-relaxed">{report.words ? 'Là số từ con đã lưu để học. Website hẹn ngày để con ôn lại từng từ.' : 'Khi con lưu từ để ôn, số từ sẽ hiện ở đây.'}</p>
            </Panel>
          </div>
        </div>
      )}
      <section aria-labelledby="report-contact" className="mt-8 rounded-3xl bg-ice-gold-100 p-5 sm:p-7">
        <h2 className="text-xl font-bold" id="report-contact">Anh chị muốn hỏi thêm về việc học của con?</h2>
        <p className="mt-1 leading-relaxed">Gọi hoặc nhắn cho ICE, kèm tên con để ICE xem giúp.</p>
        <ContactButtons className="mt-5" zalo={zalo} />
      </section>
      <p className="mt-6 text-sm leading-relaxed text-ice-muted">Ai có đường dẫn này đều xem được, nên anh chị đừng đăng lên nhóm chung. Con có thể tắt đường dẫn trong mục Tài khoản.</p>
    </div>
  )
}

export function ReportClosed({ zalo }) {
  return (
    <div className="shell pb-16">
      <PageHeader title="Báo cáo học tập" />
      <StateNote action={<ContactButtons className="justify-center" zalo={zalo} />} title="Đường dẫn này không còn mở">
        Có thể con đã tắt báo cáo hoặc đường dẫn bị thiếu một phần. Anh chị nhờ con mở mục Tài khoản và gửi lại đường dẫn mới.
      </StateNote>
    </div>
  )
}
