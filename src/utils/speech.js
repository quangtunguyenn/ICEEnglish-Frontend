function getEnglishVoice() {
  const voices = window.speechSynthesis.getVoices().filter((voice) => /^en\b/i.test(voice.lang))
  // Phiên âm trong kho là giọng Anh nên ưu tiên giọng Anh cho khớp.
  return voices.find((voice) => /en[-_]GB/i.test(voice.lang)) ?? voices[0]
}

/** Trình duyệt trong Zalo, Facebook thường không có giọng đọc: khi đó không ra bài nghe. */
export function canListen() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && Boolean(getEnglishVoice())
}

export function speak(text) {
  if (!text || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  const voice = getEnglishVoice()
  if (voice) utterance.voice = voice
  utterance.lang = voice?.lang ?? 'en-GB'
  utterance.rate = 0.9
  window.speechSynthesis.speak(utterance)
}
