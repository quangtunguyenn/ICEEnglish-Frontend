import { CONTACT, COURSE, EXAM, formatPrice } from '../config/site.js'
import { TOPICS, TOTAL_WORDS } from '../content/vocabulary/topics.js'

export const SITE_URL = (import.meta.env?.VITE_SITE_URL || 'https://iceenglish.vn').replace(/\/+$/, '')
const SITE_NAME = 'ICE English'
const SOCIAL_IMAGE = `${SITE_URL}/brand/og.jpg`
const DEFAULT_DESCRIPTION =
  `Luyện đề, thi thử ${EXAM.questions} câu trong ${EXAM.minutes} phút như thi thật và chữa đề cùng giảng viên, dành cho học sinh lớp 12 Bình Dương thi tiếng Anh THPT ${EXAM.year}.`

/** Các trang công khai: được dựng sẵn HTML lúc build và đưa lên Google. */
export const publicPages = {
  '/': {
    title: `Luyện thi tiếng Anh THPT ${EXAM.year} Bình Dương | ${SITE_NAME}`,
    description: `Giả sử mai thi, em được mấy điểm? Làm bài của tập mới nhất, biết điểm ước lượng ngay, không cần đăng nhập. Luyện đề, từ vựng và chữa đề cùng giảng viên cho học sinh lớp 12 Bình Dương.`,
  },
  [COURSE.path]: {
    title: `${COURSE.name}: khóa luyện thi tiếng Anh THPT ${EXAM.year}, ${formatPrice(COURSE.price)}`,
    description: `Mỗi tuần ${COURSE.examsPerWeek} đề được giảng viên chữa và ${COURSE.extraClassesPerWeek} buổi extra class online, khoảng ${COURSE.sprintExams} đề nước rút trước ngày thi. Học phí ${formatPrice(COURSE.price)} cả khóa.`,
  },
  '/vinh-danh': {
    title: `Bảng điểm học viên ${SITE_NAME}: 4,6 lên 7, 6,5 lên 9`,
    description: 'Điểm tiếng Anh trước và sau khi học của học viên ICE, kèm lời các bạn kể lại nguyên văn.',
  },
  '/luyen-de': {
    title: `Luyện đề tiếng Anh THPT ${EXAM.year} online, có đáp án | ${SITE_NAME}`,
    description: 'Làm đề tiếng Anh theo cấu trúc thi tốt nghiệp THPT mới, nộp là có điểm, đáp án và giải thích từng câu. Có đề miễn phí.',
  },
  '/thi-thu': {
    title: `Thi thử tiếng Anh THPT ${EXAM.year} online, chấm điểm ngay | ${SITE_NAME}`,
    description: `Phòng thi thử tiếng Anh ${EXAM.questions} câu trong ${EXAM.minutes} phút, đồng hồ chạy như thi thật, nộp bài biết điểm ngay.`,
  },
  '/tu-vung': {
    title: `Leo núi ${TOTAL_WORDS.toLocaleString('vi-VN')} từ vựng thi THPT ${EXAM.year} | ${SITE_NAME}`,
    description: `Thuộc một từ, leo một mét: ${TOTAL_WORDS.toLocaleString('vi-VN')} từ hay gặp trong đề thi THPT, chia thành 7 ngọn núi từ Châu Thới tới Fansipan. Mỗi màn 5 phút, nhắc ôn đúng lúc, miễn phí.`,
  },
  '/tu-vung/chu-de': {
    title: `Từ vựng tiếng Anh THPT theo ${TOPICS.length} chủ đề | ${SITE_NAME}`,
    description: `${TOTAL_WORDS.toLocaleString('vi-VN')} từ và cụm từ theo chủ đề Tiếng Anh 12 và bài đọc, có phiên âm, nghĩa, câu ví dụ và lịch ôn nhắc đúng lúc sắp quên.`,
  },
  '/tu-vung/do-do-cao': {
    title: `Đo vốn từ vựng tiếng Anh THPT trong vài phút | ${SITE_NAME}`,
    description: `Trả lời vài từ từ dễ tới khó để ước lượng em biết bao nhiêu trong ${TOTAL_WORDS.toLocaleString('vi-VN')} từ hay gặp của đề thi THPT. Miễn phí, không cần đăng ký.`,
  },
  ...Object.fromEntries(TOPICS.map((topic) => [`/tu-vung/${topic.id}`, {
    title: `Từ vựng ${topic.title}: ${topic.count} từ có ví dụ | ${SITE_NAME}`,
    description: `${topic.count} từ và cụm từ tiếng Anh chủ đề ${topic.title.toLocaleLowerCase('vi-VN')} (${topic.english}) có phiên âm, nghĩa, ví dụ dịch sẵn: ${topic.sample}... Lưu để ôn theo lịch, miễn phí.`,
  }])),
  '/gia-su': {
    title: `Giả sử mai thi: bài tiếng Anh cho học sinh 12 | ${SITE_NAME}`,
    description: 'Mỗi tập một bài theo cấu trúc đề THPT, đua số bạn giữa các trường. Làm xong biết điểm ước lượng và dạng mình hay sai, không cần đăng nhập.',
  },
  '/giu-cho': {
    title: `Thi thử có thầy chữa chung, miễn phí | ${SITE_NAME}`,
    description: 'Giữ một chỗ thi trọn đề có bấm giờ và dự một buổi giảng viên ICE chữa đề online. Chỉ cần tên gọi và số Zalo.',
  },
  '/cach-lam-bai': {
    title: `Cách làm từng dạng bài đề tiếng Anh THPT ${EXAM.year} | ${SITE_NAME}`,
    description: `Thứ tự làm, bẫy hay gặp và cách chia ${EXAM.minutes} phút cho ${EXAM.questions} câu: điền từ, sắp xếp câu, điền cụm từ, đọc hiểu.`,
  },
  '/lo-trinh': {
    title: `Lộ trình tự học tiếng Anh tới ngày thi THPT ${EXAM.year} | ${SITE_NAME}`,
    description: 'Nhập điểm hiện tại, điểm muốn đạt và số phút mỗi ngày, nhận kế hoạch từng tuần tới ngày thi. Miễn phí.',
  },
  '/phu-huynh': {
    title: `Dành cho phụ huynh có con thi THPT ${EXAM.year} | ${SITE_NAME}`,
    description: `Con học gì mỗi tuần, ai chữa bài, ba mẹ theo dõi bằng cách nào và học phí ${formatPrice(COURSE.price)} gồm những gì.`,
  },
  '/doc-hieu': {
    title: `Luyện đọc hiểu tiếng Anh 12 có giải thích bẫy | ${SITE_NAME}`,
    description: '40 chuyện thật theo 10 unit Tiếng Anh 12, câu hỏi kiểu đề THPT, chỉ ra bẫy và bằng chứng từng câu. Đọc một từ, tàu chạy 200 mét. Miễn phí.',
  },
  '/doc-hieu/soi-bay': {
    title: `Soi bẫy đọc hiểu tiếng Anh trong 90 giây | ${SITE_NAME}`,
    description: 'Đọc hai dòng, đoán xem câu bên dưới đúng ý bài hay có bẫy. Tám kiểu bẫy hay gặp trong đề THPT, sai là được giải thích ngay. Không cần đăng nhập.',
  },
  '/ve-chung-toi': {
    title: `Về ${SITE_NAME}, luyện thi tiếng Anh cho học sinh Bình Dương`,
    description: 'ICE English giúp thí sinh THPT vững kiến thức và vững tâm lý trước kỳ thi tiếng Anh, bắt đầu từ học sinh Bình Dương.',
  },
  '/chinh-sach-bao-mat': {
    title: `Chính sách bảo mật | ${SITE_NAME}`,
    description: 'ICE English lưu thông tin gì của bạn, dùng để làm gì và cách yêu cầu xem, sửa hoặc xóa.',
  },
}

const PRIVATE_TITLES = [
  [/^\/dang-nhap/, 'Đăng nhập'],
  [/^\/dang-ky/, 'Tạo tài khoản miễn phí'],
  [/^\/quen-mat-khau/, 'Quên mật khẩu'],
  [/^\/kich-hoat/, 'Đặt mật khẩu'],
  [/^\/xac-nhan-email/, 'Xác nhận email'],
  [/^\/tat-thu/, 'Tắt thư hằng tuần'],
  [/^\/on-tap/, 'Ôn tập'],
  [/^\/tu-vung\/dua/, 'Đua 60 giây từ vựng'],
  [/^\/tu-vung\/./, 'Leo núi từ vựng'],
  [/^\/gia-su\/./, 'Giả sử mai thi'],
  [/^\/ve$/, 'Vé của em'],
  [/^\/phieu/, 'Phiếu Điểm giả sử'],
  [/^\/tai-khoan/, 'Tài khoản'],
  [/^\/ghi-danh/, `Ghi danh ${COURSE.name}`],
  [/^\/bao-cao/, 'Báo cáo học tập'],
  [/^\/quan-tri/, 'Quản trị'],
  [/^\/giao-vien/, 'Giáo viên'],
  [/^\/bai-hoc/, 'Bài học'],
  [/^\/ket-qua/, 'Kết quả bài làm'],
  [/^\/luyen-de\/./, 'Luyện đề'],
  [/^\/thi-thu\/./, 'Thi thử'],
  [/^\/doc-hieu\/go-bay\//, 'Gỡ bẫy đọc hiểu'],
  [/^\/doc-hieu\/.+\/tu-vung/, 'Từ vựng trong bài đọc'],
  [/^\/doc-hieu\/./, 'Bài đọc tiếng Anh'],
]

/** Trang một bài trong kho đọc hiểu tự gắn thẻ bằng getReadingSeo, để danh mục bài không nằm trong mã chung của cả web. */
export const ownsItsSeo = (pathname) => /^\/doc-hieu\/(?!soi-bay\/?$)[a-z]+(?:-[a-z]+)+\/?$/.test(pathname)
export const getReadingSeo = ({ id, title, unit, summary, ask, hook }) => ({
  title: `${title} | Đọc hiểu Tiếng Anh 12 unit ${unit}`,
  description: `${ask ?? hook.ask} ${summary}`,
  image: `${SITE_URL}/bai-doc/${id}.jpg`,
  indexable: true,
  type: 'article',
})

export function getRouteSeo(pathname) {
  const page = publicPages[pathname.replace(/(.)\/+$/, '$1')]
  if (page) return { ...page, indexable: true }
  const label = PRIVATE_TITLES.find(([pattern]) => pattern.test(pathname))?.[1]
  return { title: label ? `${label} | ${SITE_NAME}` : SITE_NAME, description: DEFAULT_DESCRIPTION, indexable: false }
}

/** Mọi thẻ meta của một trang, dùng chung cho trình duyệt và cho script dựng sẵn HTML. */
export function getPageMeta(pathname, { title, description = DEFAULT_DESCRIPTION, indexable = false, type = 'website', image = SOCIAL_IMAGE }) {
  const url = new URL(pathname, `${SITE_URL}/`).toString()
  return {
    title,
    canonical: indexable ? url : null,
    meta: [
      ['name', 'description', description],
      ['name', 'robots', indexable ? 'index,follow,max-image-preview:large' : 'noindex,nofollow'],
      ['property', 'og:type', type],
      ['property', 'og:locale', 'vi_VN'],
      ['property', 'og:site_name', SITE_NAME],
      ['property', 'og:title', title],
      ['property', 'og:description', description],
      ['property', 'og:url', url],
      ['property', 'og:image', image],
      ['property', 'og:image:width', '1200'],
      ['property', 'og:image:height', '630'],
      ['name', 'twitter:card', 'summary_large_image'],
    ],
  }
}

/** Dữ liệu có cấu trúc cho Google: ICE là ai, phục vụ ở đâu, khóa học giá bao nhiêu. */
export function getStructuredData(pathname, faq = []) {
  const organization = { '@id': `${SITE_URL}/#organization` }
  const graph = [
    {
      '@type': 'EducationalOrganization',
      ...organization,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icon-512.png`,
      telephone: CONTACT.phones.map((phone) => `+84${phone.tel.slice(1)}`),
      areaServed: 'Bình Dương, Việt Nam',
      sameAs: [CONTACT.facebook, CONTACT.tiktok],
    },
    { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL, inLanguage: 'vi-VN', publisher: organization },
  ]
  if (pathname === COURSE.path) {
    graph.push({
      '@type': 'Course',
      name: `${COURSE.name}, luyện thi tiếng Anh THPT ${EXAM.year}`,
      description: publicPages[COURSE.path].description,
      url: `${SITE_URL}${COURSE.path}`,
      inLanguage: 'vi-VN',
      provider: organization,
      offers: { '@type': 'Offer', category: 'Paid', price: COURSE.price, priceCurrency: 'VND' },
      hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', endDate: new Date(EXAM.startsAt).toISOString().slice(0, 10) },
    })
  }
  if (faq.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faq.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })),
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function updatePageSeo(pathname, metadata) {
  const { title, canonical, meta } = getPageMeta(pathname, metadata)
  document.title = title
  for (const [attribute, key, content] of meta) {
    let element = document.head.querySelector(`meta[${attribute}="${key}"]`)
    if (!element) {
      element = document.createElement('meta')
      element.setAttribute(attribute, key)
      document.head.append(element)
    }
    element.setAttribute('content', content)
  }
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!canonical) {
    link?.remove()
    return
  }
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.append(link)
  }
  link.href = canonical
}
