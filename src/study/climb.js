// Hành trình 3.143 từ: mỗi từ học xong là leo được một mét, từ núi Châu Thới tới đỉnh Fansipan.
// Mọi con số tính lại từ sổ từ và ngày học, không lưu riêng, nên đổi máy hay gộp dữ liệu không bao giờ lệch.
import { STAGES as RAW } from '../content/vocabulary/path.js'
import { dayToKey, EXAM_DAY, toDay } from './dates.js'

/** Độ cao thật của từng đỉnh, mét. Số từ của chặng bằng đúng số mét phải leo thêm. */
export const MOUNTAINS = [
  { id: 1, name: 'Núi Châu Thới', place: 'Dĩ An, Bình Dương', top: 82, level: 'Khởi động', text: 'Những từ gặp nhiều nhất trong đề.' },
  { id: 2, name: 'Núi Bà Rá', place: 'Phước Long', top: 723, level: 'Nền tảng', text: 'Từ nền bậc A2 và B1, thiếu là khó đọc đề.' },
  { id: 3, name: 'Núi Bà Đen', place: 'Tây Ninh', top: 986, level: 'Vững tay', text: 'Từ bậc B1 lặp đi lặp lại trong bài đọc.' },
  { id: 4, name: 'Đỉnh Bà Nà', place: 'Đà Nẵng', top: 1487, level: 'Tăng tốc', text: 'Từ B1 chen B2, thêm nhiều cụm từ.' },
  { id: 5, name: 'Đỉnh Lang Biang', place: 'Lâm Đồng', top: 2167, level: 'Bứt phá', text: 'Từ bậc B2, cần cho các bài đọc dài.' },
  { id: 6, name: 'Đỉnh Ngọc Linh', place: 'Trường Sơn', top: 2598, level: 'Nâng cao', text: 'Từ B2 khó hơn và ít gặp hơn.' },
  { id: 7, name: 'Đỉnh Fansipan', place: 'Lào Cai', top: 3143, level: 'Về đích', text: 'Từ khó và hiếm, cho em nhắm điểm cao.' },
].map((mountain, index, all) => ({ ...mountain, base: index ? all[index - 1].top : 0, size: mountain.top - (index ? all[index - 1].top : 0) }))

export const SUMMIT = MOUNTAINS.at(-1).top
export const getMountain = (id) => MOUNTAINS.find((mountain) => mountain.id === Number(id)) ?? null

/** Một màn: `id` chạy từ 1, `no` là số thứ tự trong núi. */
export const STAGES = (() => {
  const counts = {}
  return RAW.map(([mountain, camp, topic, words], index) => {
    counts[mountain] = (counts[mountain] ?? 0) + 1
    return { id: index + 1, mountain, camp, topic, no: counts[mountain], words: words.split('|') }
  })
})()
export const getStage = (id) => STAGES[Number(id) - 1] ?? null
export const getStages = (mountainId) => STAGES.filter((stage) => stage.mountain === mountainId)

/** Các trại của một núi, mỗi trại vài màn liền nhau và là một tệp từ vựng. */
export function getCamps(mountainId) {
  const camps = new Map()
  for (const stage of getStages(mountainId)) camps.set(stage.camp, [...(camps.get(stage.camp) ?? []), stage])
  return [...camps].map(([id, stages], index) => ({ id, no: index + 1, stages }))
}

const STAGE_OF = new Map(STAGES.flatMap((stage) => stage.words.map((word) => [word.toLowerCase(), stage])))
export const getCampOf = (key) => STAGE_OF.get(key)?.camp
export const getMountainOf = (key) => STAGE_OF.get(key)?.mountain
export const CAMP_COUNT = STAGES.at(-1).camp

/** Đã qua một đêm / đã nhớ hơn mười ngày: mức của sao thứ hai và thứ ba. */
const SECOND_STAR = 2
const THIRD_STAR = 4
const ENOUGH = 0.8

const isLearned = (item) => Boolean(item && !item.del && (item.n ?? 0) > 0)

/**
 * Sao không mua được bằng học dồn: sao 1 khi học xong màn, sao 2 khi 8 phần 10 số từ vẫn nhớ qua hôm sau,
 * sao 3 khi nhớ được hơn mười ngày.
 */
export function getStageState(stage, words, day = toDay()) {
  const items = stage.words.map((word) => words[word.toLowerCase()])
  const learned = items.filter(isLearned)
  const done = learned.length === items.length
  const share = (level) => items.filter((item) => isLearned(item) && (item.s ?? 0) >= level).length / items.length
  return {
    done,
    learned: learned.length,
    stars: !done ? 0 : share(THIRD_STAR) >= ENOUGH ? 3 : share(SECOND_STAR) >= ENOUGH ? 2 : 1,
    due: learned.filter((item) => (item.due ?? 0) <= day).length,
  }
}

/** Toàn cảnh chuyến leo. `climb` là phần ghi thêm trong sổ tiến bộ: núi đã vượt cấp, cờ đã cắm, nhịp học. */
export function getClimb(words, climb, day = toDay()) {
  const skipped = new Set(climb?.skip ?? [])
  const flags = climb?.flags ?? {}
  const states = new Map(STAGES.map((stage) => [stage.id, getStageState(stage, words, day)]))
  const mountains = MOUNTAINS.map((mountain) => {
    const stages = getStages(mountain.id)
    const learned = stages.reduce((sum, stage) => sum + states.get(stage.id).learned, 0)
    const skip = skipped.has(mountain.id)
    return {
      ...mountain,
      stages,
      learned,
      skipped: skip,
      metres: skip ? mountain.size : learned,
      stars: stages.reduce((sum, stage) => sum + states.get(stage.id).stars, 0),
      cleared: stages.every((stage) => states.get(stage.id).done),
      flag: flags[mountain.id] ?? 0,
    }
  })
  // Màn kế tiếp: màn đầu tiên chưa xong của núi thấp nhất chưa vượt.
  const current = mountains.find((mountain) => !mountain.skipped && !mountain.cleared) ?? null
  const next = current?.stages.find((stage) => !states.get(stage.id).done) ?? null
  for (const mountain of mountains) mountain.open = !current || mountain.id <= current.id
  const altitude = mountains.reduce((sum, mountain) => sum + mountain.metres, 0)
  return {
    states,
    mountains,
    current,
    next,
    altitude,
    learned: mountains.reduce((sum, mountain) => sum + mountain.learned, 0),
    due: STAGES.reduce((sum, stage) => sum + states.get(stage.id).due, 0),
    stagesLeft: mountains.filter((mountain) => !mountain.skipped).flatMap((mountain) => mountain.stages).filter((stage) => !states.get(stage.id).done).length,
  }
}

/** Màn mở khi là màn kế tiếp, đã học rồi, hoặc thuộc núi đã vượt. Núi phía trên thì vượt cấp để mở. */
export function isStageOpen(stage, climb) {
  const mountain = climb.mountains[stage.mountain - 1]
  return mountain.skipped || mountain.cleared || climb.states.get(stage.id).learned > 0 || climb.next?.id === stage.id
}

/** Núi cao nhất đã chinh phục ở độ cao này. */
export const getPeak = (altitude) => MOUNTAINS.findLast((mountain) => altitude >= mountain.top) ?? null

export const PACES = [1, 2, 3]
export const DEFAULT_PACE = 1
/** Ôn chừng này thẻ trong ngày là đủ, phần còn lại để mai cũng không sao. */
export const DAILY_REVIEWS = 30

/** Với nhịp này thì ngày nào lên đỉnh; không kịp thì tới ngày thi lên được đâu. Hai tuần cuối chỉ ôn, không học từ mới. */
export function forecast({ altitude, stagesLeft }, pace = DEFAULT_PACE, day = toDay(), examDay = EXAM_DAY) {
  const days = Math.ceil(stagesLeft / pace)
  const lastDay = examDay - 14
  const arrive = day + Math.max(0, days - 1)
  if (arrive <= lastDay) return { reaches: true, day: arrive, before: examDay - arrive }
  const perStage = stagesLeft ? (SUMMIT - altitude) / stagesLeft : 0
  const metres = Math.min(SUMMIT, Math.round(altitude + Math.max(0, lastDay - day + 1) * pace * perStage))
  return { reaches: false, metres, peak: getPeak(metres) }
}

/** Ba việc trong ngày, theo đúng thứ tự nên làm: giữ cái cũ trước, thêm cái mới sau, rồi luyện phản xạ. */
export function getQuests(progress, climb, day = toDay()) {
  const today = progress?.days?.[dayToKey(day)] ?? {}
  const pace = progress?.climb?.pace ?? DEFAULT_PACE
  const quests = [
    { id: 'on', done: climb.learned > 0 && (climb.due === 0 || (today.r ?? 0) >= DAILY_REVIEWS), idle: climb.learned === 0, left: climb.due },
    { id: 'man', done: (today.c ?? 0) >= pace || (climb.stagesLeft === 0 && climb.learned > 0), count: Math.min(today.c ?? 0, pace), goal: pace },
    { id: 'dua', done: (today.g ?? 0) > 0, idle: climb.learned < 8 },
  ]
  return { quests, done: quests.filter((quest) => quest.done).length, full: quests.every((quest) => quest.done) }
}

/** Từ sắp quên quá nhiều thì nhắc ôn trước khi học thêm. */
export const TOO_MANY_DUE = 40
