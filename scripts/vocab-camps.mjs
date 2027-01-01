// Cắt kho từ thành tệp nhỏ theo trại để trang học màn tải nhanh. Chạy lại mỗi khi sửa từ hoặc sửa path.js:
//   node scripts/vocab-camps.mjs          ghi lại các tệp trại
//   node scripts/vocab-camps.mjs --check  chỉ kiểm, báo lỗi nếu tệp trại không còn khớp kho từ
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { STAGES } from '../src/content/vocabulary/path.js'

const ROOT = new URL('../src/content/vocabulary/', import.meta.url)

export async function buildCamps() {
  const words = new Map()
  for (const file of (await readdir(ROOT)).filter((name) => name.endsWith('.json')).sort()) {
    const topic = file.slice(0, -5)
    for (const row of JSON.parse(await readFile(new URL(file, ROOT), 'utf8'))) {
      if (!words.has(row[0].toLowerCase())) words.set(row[0].toLowerCase(), [topic, ...row])
    }
  }
  const camps = new Map()
  for (const [, camp, , list] of STAGES) {
    for (const word of list.split('|')) {
      const row = words.get(word.toLowerCase())
      if (!row) throw new Error(`Từ "${word}" có trong path.js nhưng không có trong kho.`)
      camps.set(camp, [...(camps.get(camp) ?? []), row])
    }
  }
  return new Map([...camps].map(([id, rows]) => [`camps/${id}.json`, `[\n${rows.map((row) => `  ${JSON.stringify(row)}`).join(',\n')}\n]\n`]))
}

if (process.argv[1]?.endsWith('vocab-camps.mjs')) {
  const camps = await buildCamps()
  if (process.argv.includes('--check')) {
    for (const [file, text] of camps) if ((await readFile(new URL(file, ROOT), 'utf8')).replace(/\r\n/g, '\n') !== text) throw new Error(`${file} cũ rồi, chạy lại node scripts/vocab-camps.mjs`)
  } else {
    await rm(new URL('camps/', ROOT), { recursive: true, force: true })
    await mkdir(new URL('camps/', ROOT), { recursive: true })
    for (const [file, text] of camps) await writeFile(new URL(file, ROOT), text)
  }
  console.log(`${camps.size} trại`)
}
