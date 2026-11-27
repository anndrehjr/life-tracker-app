// Gera os ícones do manifest PWA a partir do ícone de alta resolução já
// existente (app/favicon.ico, na verdade um PNG 980x980 — mesmo arquivo
// que public/icon-dark-32x32.png, confirmado por hash). Script utilitário,
// não roda em runtime; rodar de novo só se o ícone-fonte mudar.
import sharp from 'sharp'

const SOURCE = 'app/favicon.ico'
const BG = '#0a0a0a' // mesmo tom do fundo escuro do app (--background no dark)

async function run() {
  await sharp(SOURCE).resize(192, 192).png().toFile('public/icons/icon-192.png')
  await sharp(SOURCE).resize(512, 512).png().toFile('public/icons/icon-512.png')

  // Ícone "maskable": logo ocupando ~80% do quadro, centralizado sobre um
  // fundo sólido — zona de segurança padrão para o Android recortar em
  // qualquer formato (círculo, squircle, etc.) sem cortar o desenho.
  const inner = await sharp(SOURCE).resize(410, 410).png().toBuffer()
  await sharp({ create: { width: 512, height: 512, channels: 4, background: BG } })
    .composite([{ input: inner, left: 51, top: 51 }])
    .png()
    .toFile('public/icons/icon-maskable-512.png')

  console.log('Ícones gerados em public/icons/')
}

run()
