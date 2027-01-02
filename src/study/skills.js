// Đọc bốn đáp án và câu hỏi để biết câu đó đang kiểm tra điều gì. Làm bằng luật chứ không dùng AI nên
// ra kết quả tức thì, miễn phí và luôn giống nhau.
import { toPlainText } from '../utils/plainText.js'
import { shareLemma } from './lemma.js'

/** `tip` là điều cần nhớ, `topic` là bộ từ nên học kèm (nếu có). */
export const SKILLS = {
  'tu-loai': { label: 'Từ loại', tip: 'Nhìn từ ngay trước và ngay sau chỗ trống: trước danh từ là tính từ, sau a, the hay tính từ là danh từ, bổ nghĩa cho động từ là trạng từ.' },
  'gioi-tu': { label: 'Giới từ', tip: 'Học giới từ theo cả cụm như on display, responsible for, đừng học lẻ từng chữ.', topic: 'gioi-tu' },
  'dong-tu': { label: 'Dạng của động từ', tip: 'Xác định câu đã có động từ chính chưa, rồi mới xét to V, V-ing hay V3. Chủ ngữ chịu tác động thì dùng V3.' },
  'dai-tu-quan-he': { label: 'Mệnh đề quan hệ', tip: 'Người dùng who, vật dùng which, sở hữu dùng whose, nơi chốn dùng where. Sau dấu phẩy không dùng that.' },
  'luong-tu': { label: 'Từ chỉ số lượng', tip: 'Xem danh từ phía sau đếm được hay không, số ít hay số nhiều rồi mới chọn few, little, another hay other.', topic: 'tu-chi-so-luong' },
  'so-sanh': { label: 'So sánh', tip: 'Có than thì dùng so sánh hơn, có the và nhóm so sánh thì dùng nhất. The harder ..., the better ...: càng càng thì cả hai vế đều có the.' },
  'trat-tu': { label: 'Trật tự từ', tip: 'Danh từ chính đứng cuối cụm, trước nó là danh từ bổ nghĩa, trước nữa là tính từ.' },
  'cum-dong-tu': { label: 'Cụm động từ', tip: 'Đổi giới từ là đổi nghĩa. Học cả cụm kèm một câu ví dụ sẽ nhớ lâu hơn học bảng.', topic: 'cum-dong-tu' },
  'tu-noi': { label: 'Từ nối', tip: 'Hỏi hai ý trước và sau đang bổ sung, trái ngược hay nguyên nhân kết quả, rồi chọn từ nối đúng quan hệ đó.', topic: 'tu-noi' },
  'tu-vung': { label: 'Từ vựng và kết hợp từ', tip: 'Bốn từ gần nghĩa thì xem từ nào hay đi cùng danh từ phía sau: make a decision, tell a story.', topic: 'ket-hop-tu' },
  'sap-xep': { label: 'Sắp xếp câu', tip: 'Tìm câu mở đầu không có This, They, However, rồi nối theo danh từ được nhắc lại.' },
  'dien-cau': { label: 'Điền câu vào đoạn', tip: 'Xem chỗ trống thiếu động từ chính hay chỉ thiếu phần bổ nghĩa, loại đáp án sai cấu trúc trước.' },
  'y-chinh': { label: 'Ý chính và nhan đề', tip: 'Loại đáp án chỉ nói một đoạn. Ý chính phải bao được mọi đoạn.' },
  'dong-nghia': { label: 'Từ đồng nghĩa trong bài', tip: 'Che từ đó đi, tự đoán nghĩa từ câu chứa nó rồi mới nhìn đáp án.' },
  'trai-nghia': { label: 'Từ trái nghĩa', tip: 'Gạch chân chữ OPPOSITE. Đáp án đồng nghĩa luôn nằm sẵn ở đó để bẫy.' },
  'quy-chieu': { label: 'Từ thay thế (it, they, this)', tip: 'Tìm danh từ gần nhất phía trước cùng số ít hoặc số nhiều, thay vào đọc thử.' },
  'khong-nhac-den': { label: 'Câu NOT, EXCEPT', tip: 'Tìm dẫn chứng cho ba đáp án có trong bài, cái còn lại là đáp án.' },
  'suy-luan': { label: 'Câu suy luận', tip: 'Đáp án vẫn phải có dẫn chứng. Không chỉ ra được dòng nào thì đừng chọn.' },
  'dien-dat-lai': { label: 'Diễn đạt lại câu', tip: 'Giữ đủ hai vế và đúng quan hệ giữa chúng: nguyên nhân, tương phản hay điều kiện.' },
  'muc-dich': { label: 'Người viết muốn làm gì', tip: 'Hỏi: đoạn này để kể, để giải thích, để phản đối hay để khuyên? Chọn động từ khớp với cả đoạn.' },
  'tom-tat': { label: 'Tóm tắt', tip: 'Loại đáp án thêm ý không có trong bài hoặc chỉ kể một chi tiết nhỏ.' },
  'vi-tri': { label: 'Tìm đoạn, chèn câu', tip: 'Dựa vào từ nối và đại từ trong câu cần chèn, nó phải khớp với câu ngay trước.' },
  'chi-tiet': { label: 'Tìm chi tiết trong bài', tip: 'Gạch từ khóa trong câu hỏi, quay lại đúng đoạn, so từng đáp án với câu trong bài.' },
}

const READING_SKILLS = new Set(['y-chinh', 'dong-nghia', 'trai-nghia', 'quy-chieu', 'khong-nhac-den', 'suy-luan', 'dien-dat-lai', 'muc-dich', 'tom-tat', 'vi-tri', 'chi-tiet'])
/** Dạng này luyện được trong kho bài đọc hiểu. */
export const isReadingSkill = (id) => READING_SKILLS.has(id)

const set = (words) => new Set(words.split(' '))
const PREPOSITIONS = set('in on at for with by about of from to into onto over under between among through during without against towards toward across behind beyond off upon within around after before since until')
const QUANTIFIERS = set('a an the few little many much several some any another other others each every all both most none no enough either neither lot lots plenty number amount deal variety range majority of')
const RELATIVES = set('who whom whose which that where when why what how')
const CONNECTORS = ['not only', 'not even', 'in spite', 'in case of', 'even if', 'as if', 'only if', 'however', 'therefore', 'moreover', 'although', 'though', 'even though', 'because', 'because of', 'despite', 'in spite of', 'unless', 'if', 'while', 'whereas', 'so', 'but', 'and', 'or', 'as a result', 'for example', 'in addition', 'in addition to', 'instead of', 'instead', 'thanks to', 'due to', 'owing to', 'according to', 'apart from', 'furthermore', 'nevertheless', 'meanwhile', 'otherwise', 'besides', 'in case', 'as long as', 'provided that', 'so that', 'in order to', 'on behalf of', 'in terms of', 'rather than', 'as well as', 'in favour of', 'regardless of', 'on the other hand', 'by contrast', 'in contrast', 'in conclusion', 'likewise', 'similarly', 'hence', 'thus', 'since', 'as', 'until', 'whether']
const CONNECTOR_SET = new Set(CONNECTORS)
const PARTICLES = set('up down out off on in away back over through along forward across into after for with')
const ADVERB_PARTICLES = set('up down out off away back')
const AUXILIARIES = set('to be been being is are was were has have had having not will would can could should who which that')
const NOUN_ADJ_SUFFIX = /(?:ion|ions|ment|ness|ity|ism|ist|ship|ance|ence|er|or|al|ial|ful|less|ous|ive|able|ible|ic|ical|ly|y|ed|ing|ise|ize|ify|en|age|hood|dom|cy|th)$/

const words = (text) => text.toLowerCase().match(/[a-z'’-]+/g) ?? []
const sameWords = (options) => options.length > 1 && options.every((option) => option.length > 1) &&
  new Set(options.map((option) => [...option].sort().join(' '))).size === 1

function commonStem(list) {
  let stem = list[0]
  for (const word of list) while (!word.startsWith(stem)) stem = stem.slice(0, -1)
  return stem.length
}

function classifyBlank(options) {
  const lower = options.map((option) => option.toLowerCase().trim())
  const split = options.map(words)
  if (sameWords(split)) return 'trat-tu'
  if (split.every((list) => list.length === 1 && RELATIVES.has(list[0]))) return 'dai-tu-quan-he'
  if (split.some((list) => RELATIVES.has(list[0]) && list.length > 1) && split.filter((list) => RELATIVES.has(list[0])).length >= 2) return 'dai-tu-quan-he'
  if (split.every((list) => list.length === 1 && PREPOSITIONS.has(list[0]) || ADVERB_PARTICLES.has(list[0]))) {
    return split.filter(([word]) => ADVERB_PARTICLES.has(word)).length >= 2 ? 'cum-dong-tu' : 'gioi-tu'
  }
  if (lower.filter((option) => CONNECTOR_SET.has(option)).length >= 3) return 'tu-noi'
  if (lower.includes('number') && lower.some((option) => option === 'amount' || option === 'deal')) return 'luong-tu'
  if (split.every((list) => list.length && list.every((word) => QUANTIFIERS.has(word) || PREPOSITIONS.has(word)))) return 'luong-tu'
  if (split.filter((list) => QUANTIFIERS.has(list[0]) && list.every((word) => QUANTIFIERS.has(word))).length >= 3) return 'luong-tu'

  const compared = split.map((list) => list.filter((word) => !['the', 'more', 'most', 'less', 'least', 'as', 'than'].includes(word)))
  if (split.some((list) => list.length > 1) && compared.every((list) => list.length === 1) && split.some((list) => /^(?:the|more|most|as)$/.test(list[0])) &&
    shareLemma(compared.map(([word]) => word))) return 'so-sanh'

  // Bỏ to, be, have, who, which... thì còn lại một động từ duy nhất ở các dạng khác nhau.
  const cores = split.map((list) => list.filter((word) => !AUXILIARIES.has(word)))
  if (cores.every((list) => !list.length)) return 'dong-tu'
  if (cores.every((list) => list.length === 1)) {
    if (shareLemma(cores.map(([word]) => word)) && cores.some(([word]) => !/ly$/.test(word))) return 'dong-tu'
    const singles = cores.map(([word]) => word)
    const stem = commonStem(singles)
    const shortest = Math.min(...singles.map((word) => word.length))
    // strong, strongly, strength, strengthen: gốc đổi nguyên âm nhưng đuôi vẫn lộ ra là câu hỏi từ loại.
    if (stem === 3 && singles.some((word) => /ly$/.test(word)) && singles.some((word) => /(?:th|en|ful|ness)$/.test(word))) return 'tu-loai'
    if (stem >= Math.max(2, Math.min(4, shortest - 2))) {
      const verbForms = singles.every((word) => /^(?:e|es|s|ed|d|ing|t|n|en|ied|ies|y)?$/.test(word.slice(stem)) || word.length - stem <= 3 && /(?:ing|ed|s)$/.test(word))
      const derived = singles.filter((word) => word.length > shortest && NOUN_ADJ_SUFFIX.test(word) && !/(?:ing|ed|s)$/.test(word)).length
      if (derived >= 1 && split.every((list) => list.length === 1)) return 'tu-loai'
      if (verbForms || split.some((list) => list.length > 1)) return 'dong-tu'
      return 'tu-loai'
    }
  }
  if (split.every((list) => list.length >= 2 && list.length <= 3 && PARTICLES.has(list.at(-1)))) return 'cum-dong-tu'
  return 'tu-vung'
}

const READING_RULES = [
  [/\bopposite\b/i, 'trai-nghia'],
  [/closest in meaning|could be best replaced|best replaced|synonym|similar in meaning|\bmeans?\b.{0,20}closest/i, 'dong-nghia'],
  [/\brefers? to\b|\bstands? for\b/i, 'quy-chieu'],
  [/paraphras|closest in meaning to the underlined sentence|restate/i, 'dien-dat-lai'],
  [/where in (?:the|which)|which paragraph|in which paragraph|best fit|following sentence/i, 'vi-tri'],
  [/summari[sz]e/i, 'tom-tat'],
  [/main idea|main topic|mainly (?:about|discuss)|best title|title (?:for|of)|primary purpose|main purpose/i, 'y-chinh'],
  [/\bnot\b(?= mentioned| true| stated| discussed| listed| a | an | the )|\bNOT\b|\bEXCEPT\b/, 'khong-nhac-den'],
  [/infer|impl(?:y|ied|ies)|suggest(?:ed|s)? (?:by|in|that)/i, 'suy-luan'],
]

/** Mã kỹ năng của một câu hỏi, dùng làm khóa trong SKILLS. */
export function classifyQuestion(question, partType) {
  if (partType === 'ARRANGEMENT') return 'sap-xep'
  const content = toPlainText(question.content)
  const options = ['optA', 'optB', 'optC', 'optD'].map((key) => toPlainText(question[key])).filter(Boolean)
  if (partType === 'FILLIN_CLOZE') return 'dien-cau'
  if (partType === 'READING_8' || partType === 'READING_10') {
    if (/paraphras|underlined sentence/i.test(content)) return 'dien-dat-lai'
    return READING_RULES.find(([pattern]) => pattern.test(content))?.[1] ?? 'chi-tiet'
  }
  return options.length > 1 ? classifyBlank(options) : 'tu-vung'
}
