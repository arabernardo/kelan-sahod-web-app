
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const SOURCE = 'public/icon.png'
const OUTPUT = 'assets'
const SIZE = 1024
const GREEN = '#0d5735'

await mkdir(OUTPUT, { recursive: true })

const metadata = await sharp(SOURCE).metadata()

if (
  metadata.width !== 512 ||
  metadata.height !== 512
) {
  throw new Error(
    'Expected the original 512 × 512 Kelan Sahod icon',
  )
}

// Standard launcher icon.
// Fill transparent corners with the brand color.
await sharp(SOURCE)
  .flatten({ background: GREEN })
  .resize(SIZE, SIZE)
  .png()
  .toFile(`${OUTPUT}/icon-only.png`)

// Extract the original gold coin.
const coinSize = 332

const coinMask = Buffer.from(`
  <svg width="${coinSize}" height="${coinSize}">
    <circle
      cx="166"
      cy="166"
      r="165"
      fill="white"
    />
  </svg>
`)

const coin = await sharp(SOURCE)
  .extract({
    left: 90,
    top: 90,
    width: coinSize,
    height: coinSize,
  })
  .ensureAlpha()
  .composite([
    {
      input: coinMask,
      blend: 'dest-in',
    },
  ])
  .png()
  .toBuffer()

// Keep the coin within the adaptive icon safe area.
const foregroundCoin = await sharp(coin)
  .resize(600, 600)
  .png()
  .toBuffer()

await sharp({
  create: {
    width: SIZE,
    height: SIZE,
    channels: 4,
    background: {
      r: 0,
      g: 0,
      b: 0,
      alpha: 0,
    },
  },
})
  .composite([
    {
      input: foregroundCoin,
      gravity: 'centre',
    },
  ])
  .png()
  .toFile(`${OUTPUT}/icon-foreground.png`)

// Recreate the decorative background lines.
const lines = Array.from(
  { length: 32 },
  (_, index) => {
    const radius = 50 + index * 34

    return `
      <circle
        cx="1024"
        cy="0"
        r="${radius}"
      />
      <circle
        cx="0"
        cy="1024"
        r="${radius}"
      />
    `
  },
).join('')

const background = Buffer.from(`
  <svg width="1024" height="1024"
    xmlns="http://www.w3.org/2000/svg">
    <rect
      width="1024"
      height="1024"
      fill="${GREEN}"
    />
    <g
      fill="none"
      stroke="#ffffff"
      stroke-width="1.5"
    >
      ${lines}
    </g>
  </svg>
`)

await sharp(background)
  .png()
  .toFile(`${OUTPUT}/icon-background.png`)


const SPLASH_SIZE = 2732
const SPLASH_COIN_SIZE = 600

// Reuse the extracted original gold coin.
const splashCoin = await sharp(coin)
  .resize(SPLASH_COIN_SIZE, SPLASH_COIN_SIZE)
  .png()
  .toBuffer()

// Generate the light and dark splash artwork.
for (const filename of [
  'splash.png',
  'splash-dark.png',
]) {
  await sharp({
    create: {
      width: SPLASH_SIZE,
      height: SPLASH_SIZE,
      channels: 4,
      background: GREEN,
    },
  })
    .composite([
      {
        input: splashCoin,
        gravity: 'centre',
      },
    ])
    .png()
    .toFile(`${OUTPUT}/${filename}`)
}

console.log('Kelan Sahod branding assets generated.')
