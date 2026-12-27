import { ExamListPage } from '../components/ExamListPage'
import { Icon } from '../components/Icon'
import { Button } from '../components/ui'

export function PracticePage() {
  return (
    <ExamListPage
      description="Làm thong thả, không giới hạn giờ. Nộp xong có điểm và biết phần nào mình làm chậm."
      errorMessage="Không thể tải danh sách bài thi. Vui lòng thử lại."
      fallbackTitle="Danh sách đề luyện tập"
      mode="GENERAL_EXAM"
      renderActions={({ exam, title, score, unfinished }) => {
        const path = `/luyen-de/${encodeURIComponent(exam.id)}`
        const label = unfinished ? 'Làm tiếp' : score === null ? 'Làm bài' : 'Làm lại'
        return (
          <>
            {score !== null && (
              <Button aria-label={`Xem lịch sử luyện tập: ${title}`} className="flex-1 sm:flex-none" size="sm" to={`${path}/lich-su`} variant="white">
                <Icon name="history" /> Các lần làm
              </Button>
            )}
            <Button aria-label={`${label}: ${title}`} className="flex-1 sm:flex-none sm:px-6" size="sm" to={path}>
              {label}
            </Button>
          </>
        )
      }}
      title="Luyện đề"
    />
  )
}
