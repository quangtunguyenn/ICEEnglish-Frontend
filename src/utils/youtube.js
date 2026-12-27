const VIDEO_ID = /^[a-zA-Z0-9_-]{6,}$/

/** Link nhúng YouTube từ link chia sẻ hoặc mã video; link lạ thì trả chuỗi rỗng. */
export function getYoutubeEmbedUrl(videoUrl) {
  const value = String(videoUrl || '').trim()
  if (!value) return ''
  const embed = (id) => (VIDEO_ID.test(id || '')
    ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&iv_load_policy=3`
    : '')
  if (VIDEO_ID.test(value)) return embed(value)

  try {
    const url = new URL(value)
    const host = url.hostname.replace(/^(www|m)\./, '').toLowerCase()
    const [first, second] = url.pathname.split('/').filter(Boolean)
    if (host === 'youtu.be') return embed(first)
    if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return ''
    return embed(['embed', 'shorts', 'live'].includes(first) ? second : url.searchParams.get('v'))
  } catch {
    return ''
  }
}

export const getYouTubeId = (url) => /\/embed\/([\w-]+)/.exec(getYoutubeEmbedUrl(url))?.[1] ?? ''
