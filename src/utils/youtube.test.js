import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getYoutubeEmbedUrl } from './youtube.js'

test('every common YouTube link becomes the same embed address', () => {
  const embed = 'https://www.youtube-nocookie.com/embed/1wXBIzWNnEs?rel=0&playsinline=1&iv_load_policy=3'
  for (const link of [
    '1wXBIzWNnEs',
    'https://www.youtube.com/watch?v=1wXBIzWNnEs&t=20s',
    'https://m.youtube.com/watch?v=1wXBIzWNnEs',
    'https://youtu.be/1wXBIzWNnEs?si=abc',
    'https://www.youtube.com/shorts/1wXBIzWNnEs',
    'https://www.youtube.com/live/1wXBIzWNnEs',
    'https://www.youtube.com/embed/1wXBIzWNnEs',
  ]) assert.equal(getYoutubeEmbedUrl(link), embed, link)
})

test('missing and foreign links are never embedded', () => {
  for (const link of ['', null, 'https://example.com/watch?v=1wXBIzWNnEs', 'https://youtube.com.evil.test/watch?v=1wXBIzWNnEs', 'không phải link']) {
    assert.equal(getYoutubeEmbedUrl(link), '')
  }
})
