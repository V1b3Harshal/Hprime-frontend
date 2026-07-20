import sharp from 'sharp'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

async function convert() {
  const iconSvg = path.join(__dirname, 'public', 'icon.svg')
  const logoSvg = path.join(__dirname, 'public', 'logo.svg')

  const iconPng = path.join(__dirname, 'public', 'icon-512.png')
  const logoPng = path.join(__dirname, 'public', 'logo-512.png')

  await sharp(iconSvg)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(iconPng)

  await sharp(logoSvg)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(logoPng)

  console.log('Successfully generated 512x512 PNG logos!')
}

convert().catch(console.error)
