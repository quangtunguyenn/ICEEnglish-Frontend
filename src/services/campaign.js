// Bài của tuần: tải bài, ghi lượt làm, link lớp và vé giữ chỗ. Điểm luôn tính ngay trên máy nên máy chủ chậm
// hay tắt thì học sinh vẫn làm bài và xem điểm được.
import { useSyncExternalStore } from 'react'
import { EMPTY_BOARD } from '../campaign/board.js'
import { MIN_ANSWERED } from '../campaign/score.js'
import { miniTest } from '../config/miniTest.js'
import { api } from './api.js'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''
const COPY_KEY = 'ice-week'
const DEVICE_KEY = 'ice-device'
const SCHOOL_KEY = 'ice-school'
const SEAT_KEY = 'ice-seat'
const RUN_KEY = 'ice-run-'
const WAIT = 5000
const WEEK_MS = 7 * 86400000

export const DEFAULT_SCHOOLS = ['Lý Thái Tổ', 'Trịnh Hoài Đức', 'Dĩ An', 'Nguyễn Trãi', 'Trần Văn Ơn']
export const OTHER_SCHOOL = 'Trường khác'

/** Bài có sẵn trên website, dùng khi chưa có bài của tuần hoặc không tải được. */
export const FALLBACK_ROUND = {
  week: null,
  title: '',
  source: 'Bài làm thử của ICE',
  minutes: 5,
  mainButton: 'EXAM',
  inviteLine: '',
  passages: {},
  board: EMPTY_BOARD,
  questions: miniTest.map((item) => ({
    text: [item.passage, item.prompt, ...(item.lines ?? [])].filter(Boolean).join('\n'),
    options: Object.values(item.options),
    answer: item.answer,
    explanation: item.explanation,
    skill: item.skill,
  })),
}

const EMPTY = { status: 'loading', on: true, schools: DEFAULT_SCHOOLS, moreSchools: [], round: null, past: [], counting: false, nextOpensOn: null, nextSessionAt: null }
let campaign = EMPTY
let request = null
const listeners = new Set()

function publish(next) {
  campaign = next
  listeners.forEach((listener) => listener())
}

/** Bài của một tuần thật. Tuần làm thử mang số 0 nên không được xét đúng sai theo số tuần. */
export const isWeekly = (round) => Number.isInteger(round?.week)

export function toCampaign(view) {
  const round = view?.on && view.current?.questions?.length ? view.current : null
  return {
    ...EMPTY,
    ...view,
    status: 'ready',
    schools: view?.schools?.length ? view.schools : DEFAULT_SCHOOLS,
    moreSchools: view?.moreSchools ?? [],
    past: view?.on ? view.past ?? [] : [],
    round: round ? { ...round, board: round.board ?? EMPTY_BOARD } : FALLBACK_ROUND,
  }
}

/** Bảng trường mới nhất máy chủ trả về ngay sau khi em nộp bài, để em thấy mình vừa được đếm. */
export function updateBoard(week, board) {
  if (board && campaign.round?.week === week) publish({ ...campaign, round: { ...campaign.round, board } })
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal })
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error('Chưa có dữ liệu')
  return response.json()
}

function readCopy() {
  try {
    const { at, view } = JSON.parse(localStorage.getItem(COPY_KEY))
    return Date.now() - at < WEEK_MS ? view : null
  } catch { return null }
}

/** Bản ở máy chủ biên trước, rồi tới backend, rồi bản đã lưu trên máy, sau cùng là bài có sẵn. */
export function loadCampaign({ fresh = false } = {}) {
  if (fresh) request = null
  request ??= (async () => {
    const signal = AbortSignal.timeout(WAIT)
    try {
      const view = await fetchJson('/gia-su.json', signal).catch(() => fetchJson(`${API_BASE}/api/v1/campaign`, signal))
      publish(toCampaign(view))
      try { localStorage.setItem(COPY_KEY, JSON.stringify({ at: Date.now(), view })) } catch { /* Hết chỗ thì lần sau tải lại. */ }
    } catch {
      request = null
      if (campaign.status === 'loading') publish(toCampaign(readCopy()))
    }
  })()
  return request
}

function subscribe(listener) {
  listeners.add(listener)
  loadCampaign()
  return () => listeners.delete(listener)
}

export function useCampaign() {
  return useSyncExternalStore(subscribe, () => campaign, () => EMPTY)
}

export async function getPastRound(week) {
  const { data } = await api.get(`/api/v1/campaign/rounds/${week}`, { skipAuth: true })
  return data
}

/* ── Nhớ trên máy ── */

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}

function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch { /* Trình duyệt chặn bộ nhớ: vẫn dùng được tới khi đóng trang. */ }
}

let device = ''
/** Mã ngẫu nhiên của máy, chỉ để mỗi máy tính một lượt mỗi tuần. */
export function getDevice() {
  device ||= read(DEVICE_KEY) ?? ''
  if (!device) {
    device = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`
    write(DEVICE_KEY, device)
  }
  return device
}

const runKey = (round) => `${RUN_KEY}${round.week ?? 'thu'}`
/** Bài đang làm dở hoặc đã xong. Số câu khác bản trên máy nghĩa là bài đã được soạn lại, bỏ bản cũ. */
export function getRun(round) {
  const run = read(runKey(round))
  return run?.answers?.length === round.questions.length ? run : null
}
export const saveRun = (round, run) => write(runKey(round), run)

/** Kết quả đã làm của các tuần, cũ trước mới sau. */
export const getWeekScores = (weeks) => weeks
  .map((week) => ({ week, ...read(`${RUN_KEY}${week}`)?.result }))
  .filter((item) => item.answered >= MIN_ANSWERED)
  .sort((a, b) => a.week - b.week)

export const getMySchool = () => read(SCHOOL_KEY) ?? { school: '', takesExam: '', classCode: '' }
export const saveMySchool = (changes) => write(SCHOOL_KEY, { ...getMySchool(), ...changes })
export const getSeatId = () => read(SEAT_KEY)
export const saveSeatId = (id) => write(SEAT_KEY, id)

/* ── Gọi máy chủ ── */

/** Dùng token nếu có để một tài khoản chỉ tính một lượt trên mọi máy. */
export async function sendEntry(round, { answers, seconds }) {
  if (!isWeekly(round)) return null
  const { school, takesExam, classCode } = getMySchool()
  const { data } = await api.post('/api/v1/campaign/entries', {
    week: round.week, device: getDevice(), school, takesExam: takesExam || null, classCode: classCode || null,
    answers: answers.map((answer) => answer || '-').join(''), seconds: Math.round(seconds),
  })
  return data
}

export const askTeacher = (week, question) => api.post('/api/v1/campaign/questions', { week, device: getDevice(), question })

export async function createClass({ school, name, week }) {
  const { data } = await api.post('/api/v1/campaign/classes', { school, name, week, device: getDevice() })
  saveMySchool({ classCode: data.code })
  return data
}

export async function getClass(code) {
  const { data } = await api.get(`/api/v1/campaign/classes/${encodeURIComponent(code)}`, { skipAuth: true })
  return data
}

export async function reserveSeat(form) {
  const { data } = await api.post('/api/v1/campaign/seats', form, { skipAuth: true })
  saveSeatId(data.id)
  return data
}

export async function getSeat(id) {
  const { data } = await api.get(`/api/v1/campaign/seats/${encodeURIComponent(id)}`, { skipAuth: true })
  return data
}

export async function cancelSeat(id) {
  await api.delete(`/api/v1/campaign/seats/${encodeURIComponent(id)}`, { skipAuth: true })
  if (getSeatId() === id) saveSeatId(null)
}
