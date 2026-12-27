import * as service from './api'

// Bộ nội dung khởi đầu do ICE English tự soạn, để website mới mở đã có bài cho khách làm thử.
// Đề nằm sau cùng: thẻ nhắc trên trang Tổng quan chỉ biến mất khi đã có đề, nên lần nạp
// bị đứt giữa chừng vẫn bấm nạp tiếp được.
const FILES = [
  { kind: 'lesson', free: true, load: () => import('../content/starter/tu-vung-song-xanh.json') },
  { kind: 'lesson', free: true, load: () => import('../content/starter/tu-vung-the-gioi-viec-lam.json') },
  { kind: 'lesson', free: true, load: () => import('../content/starter/tu-vung-tri-tue-nhan-tao.json') },
  { kind: 'lesson', free: false, load: () => import('../content/starter/bai-hoc-menh-de-quan-he.json') },
  { kind: 'reading', free: true, load: () => import('../content/starter/bai-doc-bua-sang-va-tri-nho.json') },
  { kind: 'reading', free: false, load: () => import('../content/starter/bai-doc-nha-hoc-nho-o-khu-tro.json') },
  { kind: 'exam', free: true, examType: 'MOCK', load: () => import('../content/starter/de-thi-thu-01.json') },
  { kind: 'exam', free: true, examType: 'GENERAL_EXAM', load: () => import('../content/starter/de-luyen-01.json') },
]

export const STARTER_TOTAL = FILES.length

const toFile = (data) => new File([JSON.stringify(data)], 'khoi-dau.json', { type: 'application/json' })

function needId(id) {
  if (!id) throw new Error('Máy chủ chưa trả về mã của bài vừa nạp. Bạn bấm nạp tiếp giúp nhé.')
  return id
}

const steps = {
  async lesson(api, data, { free }, { lessons }) {
    let id = lessons.find((item) => item.title === data.video.title)?.video_id
    if (!id) {
      const taken = lessons.some((item) => item.position === data.video.position)
      const video = taken ? { ...data.video, position: null } : data.video
      id = needId((await api.uploadLearningBundle(toFile({ ...data, video })))?.videoId)
    }
    if (free) await api.setVideoGuestAccess(id, true)
  },
  async reading(api, data, { free }, { readings }) {
    const existing = readings.find((item) => item.title === data.blog.title && item.status !== 'ARCHIVED')
    if (existing?.status === 'PUBLISHED') return
    const id = existing?.id ?? needId((await api.importReadingBlog(toFile(data)))?.id)
    await api.setReadingGuestAccess(id, free)
    await api.publishReadingBlog(id)
  },
  async exam(api, data, { free, examType }, { exams }) {
    const existing = exams.find((item) =>
      item.title === data.exam.title && item.examType === examType && item.status !== 'ARCHIVED')
    if (existing?.status === 'PUBLISHED') return
    const id = existing?.id ?? needId((await api.importExam(toFile(data), examType))?.id)
    await api.setExamGuestAccess(id, free)
    // Đề luyện: học viên nộp xong xem được lời giải ngay. Đề thi thử để ICE tự chọn ngày công bố.
    if (examType === 'GENERAL_EXAM' && !(await api.getExamAnswersRevealed(id))) await api.toggleExamAnswersRevealed(id)
    await api.publishExam(id)
  },
}

/** Nạp và đăng bộ khởi đầu. Bài nào đã có (trùng tên) thì bỏ qua, nên bấm lại không tạo bài trùng. */
export async function loadStarterContent(onStep = () => {}, api = service) {
  const [contents, lessons, blogs, exams] = await Promise.all([
    Promise.all(FILES.map((file) => file.load().then((module) => module.default ?? module))),
    api.getVideoTitles(),
    api.getAdminReadingBlogs({ page: 0, size: 100 }),
    api.getAdminExams(),
  ])
  const current = { lessons, readings: blogs?.items ?? [], exams }
  for (const [index, file] of FILES.entries()) {
    await steps[file.kind](api, contents[index], file, current)
    onStep(index + 1)
  }
}
