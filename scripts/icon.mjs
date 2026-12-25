import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'
const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]
const header = Buffer.alloc(6 + sizes.length * 16)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = header.length
const icons = []
for (const [i, size] of sizes.entries()) {
  const png = await sharp('src/renderer/src/assets/logo.svg', { density: 384 })
    .resize(size, size)
    .png()
    .toBuffer()
  const p = i * 16 + 6
  header[p] = header[p + 1] = size % 256
  header.writeUInt16LE(1, p + 4)
  header.writeUInt16LE(32, p + 6)
  header.writeUInt32LE(png.length, p + 8)
  header.writeUInt32LE(offset, p + 12)
  offset += png.length
  icons.push(png)
}
await writeFile('build/icon.ico', Buffer.concat([header, ...icons]))
