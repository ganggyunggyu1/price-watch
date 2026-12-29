import { appendFileSync, existsSync, renameSync, statSync } from 'node:fs'

const file = 'data/logs/price-watch.log'
const LIMIT = 1024 * 1024
let size = existsSync(file) ? statSync(file).size : 0
for await (const chunk of process.stdin) {
  let offset = 0
  while (offset < chunk.length) {
    if (size >= LIMIT) {
      renameSync(file, file + '.1')
      size = 0
    }
    const end = Math.min(chunk.length, offset + LIMIT - size)
    appendFileSync(file, chunk.subarray(offset, end), { mode: 0o600 })
    size += end - offset
    offset = end
  }
}
