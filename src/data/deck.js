import { finishPaper, paintTraces, paintUnderlay, seededRandom } from './cardAtmosphere.js'
import { CARDS, drawOracleIllustration } from './cards.js'
import { SUITS, TAROT_CARDS } from './tarot.js'

export const DECK = [
  ...CARDS.map(card => ({ ...card, group: '原创谕示' })),
  ...TAROT_CARDS,
]

export function shuffleDeck(random = Math.random) {
  const deck = [...DECK]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

// Line illustrations for the 22 major arcana, on a 200 × 180 artboard.
const majorMotifs = [
  'M12 153 52 125 72 130 96 155 117 156 152 127 183 140 M63 126v-44l18-31 14 11m-24 32 28 7m-36 5-15 26m15-26 19 28m6-75 39-18 8 11-14 13-17-12 M143 113l11-11 8 8 12-2 4 10-16 13-7-10Z',
  'M36 131h128v10H36Zm13 10-7 27m108-27 7 27M79 103a21 21 0 1 1 42 0 M85 62c-49-29-47 23-22 14 34-13 69-42 77-29 20 33-19 37-39 16 M66 119h18m12 0h13m12 0h13m-5-28 15-20',
  'M37 152V45h34v107m58 0V45h34v107M29 153h142m-130-95h26m66 0h26M88 95a20 20 0 1 0 25-28 17 17 0 0 1-25 28Zm-7 40 19-8 19 8v18l-19-6-19 6Zm19-8v20',
  'M99 151V66m0 53c-17-26-32-30-52-26 9 21 21 29 52 26Zm0 7c17-24 31-27 53-22-10 20-28 27-53 22Zm0-46C60 59 87 33 99 60c12-27 40-1 0 20ZM34 153q25-27 51 0t55 0 32 0M55 61l7-19 11 13 26-24 25 24 12-13 8 19',
  'M47 158V75l-13-15 18-13 16 11-11 22v78m86 0V80l-11-22 16-11 18 13-13 15v83 M64 143v-27h72v27m-56-28V70h40v45M34 159h132M79 61l-5-21 16 9 10-18 10 18 16-9-5 21Z',
  'M32 148V68q0-28 26-32 17 6 17 25m50 0q0-19 17-25 26 4 26 32v80M83 76h34M81 88h38m-19-32v75 m-50 12 29-19 12 14-30 19-13-8m91-6-29-19-12 14 30 19 13-8',
  'M100 113C78 94 55 86 55 65c0-25 33-27 45-6 12-21 45-19 45 6 0 21-23 29-45 48Zm-56 46c9-28 27-38 56-46m56 46c-9-28-27-38-56-46M44 34q56-26 112 0m-113 1-9 22m122-22 10 22',
  'M52 67h96l-10 58H62Zm12-16h72l15 16H48Zm36 22 15 22-15 22-15-22ZM40 150h120M68 126a14 14 0 1 0 0 28 14 14 0 1 0 0-28Zm64 0a14 14 0 1 0 0 28 14 14 0 1 0 0-28ZM49 109l-23 22m126-22 23 22',
  'M33 132l16-66 31-19 25 21 21 2 14 15-24 15-18-6-13 27 21 17H57Zm36-62 14 7m-21 14-8 26m60-62c-18-26 12-35 20-16 8-19 38-10 20 16l-20 18Z M110 119q32-14 62-9',
  'M23 156l48-44 25 14 42-55 39 85Zm54-45 22-57 22 29m-38 11 16-31 11 13m-11-22V40m28 54V65m-9 0h18v23l-9 7-9-7Zm3 7h12m-6 1v12',
  'M100 37a54 54 0 1 0 0 108 54 54 0 1 0 0-108Zm0 17a37 37 0 1 0 0 74 37 37 0 1 0 0-74Zm0-22v118M41 91h118M58 49l84 84m0-84-84 84M30 116l-14-14 14-14m140-22 14 14-14 14',
  'M100 39v110m-55-83h110m-73 82h36M53 69 30 113h46L53 69Zm94 0-23 44h46l-23-44ZM30 113q23 24 46 0m48 0q23 24 46 0m-24-77-16 3 13 10',
  'M39 49h122m-107 0-9 107m101-107 9 107M100 49v36l20 25-20 15v16m0-56-21 29 21 11m-20 19 20-19 20 19m-20-3a13 13 0 1 0 .1 0Zm-21-70 41 0',
  'M29 153q45-13 72 0t70-3M63 151l10-99m0 55-23-18m20 37 22-20m-19-53q32-34 64-17-21 31-65 27m46 86q2-39 26-50m-24 35q-12-15-25-11 8 15 25 11Zm9-12q11-16 26-14-8 14-26 14Z',
  'M44 50h40c0 31-40 31-40 0Zm20 23v20m-14 0h28m45 15h40c0 31-40 31-40 0Zm20 23v19m-14 0h28M78 57c43-1 13 53 48 60m-45-47c23 3 7 38 33 51M36 135q26-16 54 0m-52 14q28-13 55 0',
  'M45 61l11 20a29 29 0 1 0 31-8l-7-23m75 11-11 20a29 29 0 1 1-31-8l7-23M77 114l12-15m24 0 12 15m-35-75 10-14 10 14-10 26Zm-5 108 15 12 15-12',
  'M64 153V59h60v94M53 153h96M64 59l-7-18h15l5 9h12l6-9h12l5 9h12l6-9h10l-8 18m-17 13-28 30 21-5-16 41m62-106-19 26 20-2-19 29M51 86 40 73m14 49-19-9',
  'M100 32l9 30 30 9-30 9-9 30-9-30-30-9 30-9Zm-54 9v24m-12-12h24m99 20v25m-12-12h24M32 144q22-10 45 0t46 0 45 0m-126 10q17-8 34 0t34 0 35 0',
  'M113 86a30 30 0 1 1-11-47 23 23 0 0 0 11 47ZM27 144l26-27 29 12 28-20 24 20 20-12 19 27M33 151q18-7 36 0t36 0 36 0 24 0m-88 10q26-8 50 0m22-109 8-10 8 10-8 10Z',
  'M100 52a36 36 0 1 0 0 72 36 36 0 1 0 0-72Zm0-20v13m0 85v17M44 88H28m144 0h-16M59 46l-12-12m94 12 12-12m-94 95-12 12m94-12 12 12 M37 156q32-14 63 0t63 0',
  'M43 87l87-29V39l27 5-10 20-17-6-82 40Zm12 11 16 20 12-6-13-19m21 56 9-15 9 15m-46 4 10-15 8 15m43 0 9-15 9 15 M40 55l13 16m25-29 8 19',
  'M100 29c-57 0-71 40-58 84 9 27 33 44 58 51 25-7 49-24 58-51 13-44-1-84-58-84Zm0 22 16 29 31 16-31 15-16 28-16-28-31-15 31-16Zm-74 8 13 6m-16 52 17-6m134-52-13 6m16 52-17-6',
]

const palettes = [
  ['#161d2a', '#11101d', '#aa606d', '#5c7eaa', '#ffd8ac'],
  ['#102933', '#0b1726', '#447ba0', '#8262ad', '#c4f9e8'],
  ['#251936', '#131324', '#8370b3', '#bb6a91', '#f6d8f4'],
  ['#281d22', '#180f20', '#b2605c', '#c68d70', '#ffe2a9'],
  ['#182523', '#101c22', '#6a966e', '#a98768', '#eceda9'],
  ['#2a1a2f', '#141323', '#a75979', '#9279ba', '#fbd5be'],
  ['#122233', '#101523', '#5179a9', '#6e9eab', '#d9edfa'],
]

const majorMoods = [0, 5, 2, 4, 3, 6, 5, 1, 3, 0, 2, 6, 1, 4, 1, 5, 3, 6, 2, 3, 0, 4]
const oracleMoods = [2, 1, 3, 6, 3, 5, 0, 2, 4, 1, 6, 5]
const suitMoods = {
  wands: ['#261824', '#d78871'],
  cups: ['#132631', '#9d83bd'],
  swords: ['#19182d', '#5279aa'],
  pentacles: ['#1a281f', '#be9469'],
}
const suitMotion = { wands: 'orbit', cups: 'tide', swords: 'fissure', pentacles: 'roots' }
const dreamMotion = ['orbit', 'tide', 'orbit', 'fissure', 'roots', 'orbit', 'tide']

const oracleMotifs = [
  'M18 147c44-7 65-83 101-58 29 21 24 55 62 41M41 166c63-34 51-74 83-57 12 6 21 30 38 34M87 92l1-25 10-12 9 8m-16 17 20 8m-20-5-8 22m9-19 9 19',
  'M122 32a41 41 0 1 0 39 53 35 35 0 0 1-39-53ZM31 129l26-7 21-24 18 21 16 4 36-3-25 22-48 7-17-16Z',
  'M101 21 110 69 161 43 132 83 183 101 128 108 154 151 108 127 99 166 87 122 46 149 68 108 18 99 71 84 45 43 89 67Z',
  'M22 80c32-29 56-28 94 2s45 25 61 7M18 103c31-28 72-23 105 5 27 21 44 15 60 5M25 127c33-17 63-11 86 8 29 24 44 20 62 12M100 43c-28 26-24 39 0 48 24-9 28-22 0-48Z',
  'M44 65 69 86 80 65 100 39 120 65 131 86 156 65 142 120H58Zm14 64h84m-42-43 11 11-11 11-11-11Z',
  'M41 167c76-41 117-82 113-145m-99 126q-2-33 23-39m-9 30q35-2 45-21m-7-21q-1-38 31-52m-12 27q35-4 49-31M43 166q5-36 26-40',
  'M100 37a56 56 0 1 0 0 112 56 56 0 1 0 0-112Zm-3 19v42l31 15m-77 35 31 15m50-111 19-15m-66-11h30',
  'M100 36v107m-53-70 106-14m-100 14-22 47h42L53 73Zm94-12-21 41h42l-21-41Zm-70 83h46',
  'M100 105c-13-57-42-75-63-65-32 17-3 63 28 68-49 37-8 74 35 11 43 63 84 26 35-11 31-5 60-51 28-68-21-10-50 8-63 65Zm0 6V82m0 9-13-24m13 24 13-24',
  'M100 29c-42 0-62 37-56 71 7 41 29 60 56 60 28 0 49-19 56-60 7-34-14-71-56-71Zm-30 40 58 48m-49 14 18-18m17-34 11-12',
  'M80 150 90 71h18l13 79M84 68l15-18 15 18ZM47 71l-25-8m132 4 28-9M22 152q31-19 55 0t53 0 46 0m-68-73 67 23m-87-24-66 24',
  'M100 33a55 55 0 1 0 0 110 55 55 0 1 0 0-110Zm0 15a40 40 0 1 0 0 80 40 40 0 1 0 0-80Zm0 7v66m-30-57 60 50m1-51-60 50M26 87h17m112 0h20',
]

const suitArt = {
  wands: { pip: 'M-2 19 3-15m-2 7-9-6m10 4 8-7m-12 21 6-5', landscape: 'M0 145 38 102l28 34 40-58 34 45 21-20 39 42' },
  cups: { pip: 'M-11-13h22q-1 18-11 18t-11-18Zm11 18v11m-8 0H8m-17-22H9', landscape: 'M0 131q25-17 50 0t50 0 50 0 50 0M0 151q25-17 50 0t50 0 50 0 50 0' },
  swords: { pip: 'M0-19 4-9 1 10h-2L-4-9Zm-8 10H8m-8 0v-6m0 25v7m-3 0h6', landscape: 'M0 142l41-17 17 7 39-19 28 10 42-25 33 22m-158-20 27-12m50 2 39-17' },
  pentacles: { pip: 'M0-14a14 14 0 1 0 0 28 14 14 0 1 0 0-28ZM0-10l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z', landscape: 'M0 140q53-50 100 0 47-50 100 0M14 158q41-34 82-9 43-29 90 9' },
}

// Pips are arranged deliberately by rank. Each suit adds its own landscape and court emblems.
const pipLayouts = [
  [[100, 87]],
  [[65, 96], [135, 96]],
  [[100, 56], [60, 115], [140, 115]],
  [[63, 63], [137, 63], [63, 118], [137, 118]],
  [[100, 45], [149, 78], [130, 131], [70, 131], [51, 78]],
  [[56, 60], [100, 60], [144, 60], [56, 117], [100, 117], [144, 117]],
  [[100, 42], [61, 68], [139, 68], [100, 91], [55, 129], [100, 135], [145, 129]],
  [[52, 56], [87, 56], [122, 56], [157, 56], [43, 117], [78, 117], [113, 117], [148, 117]],
  [[56, 44], [100, 44], [144, 44], [56, 88], [100, 88], [144, 88], [56, 132], [100, 132], [144, 132]],
  [[68, 40], [100, 40], [132, 40], [48, 84], [83, 84], [117, 84], [152, 84], [68, 128], [100, 128], [132, 128]],
]

const courtMotifs = [
  'M45 130q26-36 55-16 29-20 55 16v23q-26-24-55-4-29-20-55 4Zm55-16v35M73 63l8-12m38 0 8 12',
  'M35 146h130m-112 0 12-34 30-13 16-26 26 17 8 24-19 5-14-13-12 40M54 133h44m31-38 9 3',
  'M56 146V99l15 21h58l15-21v47Zm19-28v-16m50 16v-16M67 57l19 10 14-15 14 15 19-10-10 22H77Z',
  'M57 146V85l-12-13h28v53h54V72h28l-12 13v61ZM70 55l-6-17 19 7 17-15 17 15 19-7-6 17Z',
]

function stroke(ctx, path, width) {
  ctx.lineWidth = width
  ctx.stroke(new Path2D(path))
}

function choosePalette(card) {
  if (!card.suit) return palettes[oracleMoods[card.id]]
  if (card.suit === 'major') return palettes[majorMoods[card.rank]]
  const { ink, mid, dark } = SUITS[card.suit]
  const [paper, echo] = suitMoods[card.suit]
  return [paper, dark, mid, echo, ink]
}

function drawOracleFragment(ctx, card, composition) {
  const fragment = document.createElement('canvas')
  fragment.width = 320
  fragment.height = 216
  const art = fragment.getContext('2d')
  if (!art) return
  drawOracleIllustration(art, 320, 480, card.id, seededRandom(card.id + 203))
  art.globalCompositeOperation = 'destination-in'
  const mask = art.createRadialGradient(162, 117, 23, 162, 120, 135)
  mask.addColorStop(0, '#fff')
  mask.addColorStop(0.51, '#fffc')
  mask.addColorStop(1, '#fff0')
  art.fillStyle = mask
  art.fillRect(0, 0, 320, 216)

  ctx.save()
  ctx.translate(composition.x, composition.y - 15)
  ctx.rotate(composition.tilt + 0.08)
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = 0.83
  ctx.drawImage(fragment, -164, -108, 328, 216)
  ctx.restore()
}

function plotRank(ctx, card, random, width) {
  const { pip, landscape } = suitArt[card.suit]
  const opacity = ctx.globalAlpha
  ctx.globalAlpha = opacity * 0.54
  ctx.save()
  ctx.translate(-13, 9)
  ctx.scale(1.15, 0.98)
  stroke(ctx, landscape, width * 0.85)
  ctx.restore()
  ctx.globalAlpha = opacity

  const positions = pipLayouts[card.rank - 1]
  if (!positions) stroke(ctx, courtMotifs[card.rank - 11], width)
  for (const [index, [x, y]] of (positions ?? [[100, 78]]).entries()) {
    const spread = card.rank === 1 ? 2.8 : card.rank > 10 ? 1.35 : 0.85 + random() * 0.46
    ctx.save()
    ctx.translate(x + (random() - 0.5) * 16, y + (random() - 0.5) * 16)
    ctx.rotate((random() - 0.5) * 0.65)
    ctx.scale(spread, spread)
    ctx.globalAlpha = opacity * (index % 3 === 0 ? 1 : 0.74 + random() * 0.25)
    stroke(ctx, pip, width)
    ctx.restore()
  }
}

function traceEmblem(ctx, card, palette, composition) {
  const [, , pigment, echo, light] = palette
  const { x, y, tilt, drift, scale } = composition
  const layers = [
    { color: echo, alpha: 0.23, offset: -22, shift: 11, expansion: 1.32, rotation: -0.21, width: 1.1 },
    { color: pigment, alpha: 0.46, offset: 10, shift: -10, expansion: 1.06, rotation: 0.1, width: 2.65 },
    { color: light, alpha: 0.89, offset: 0, shift: 0, expansion: 1, rotation: 0, width: 1.19 },
  ]
  const motif = card.suit === 'major' ? majorMotifs[card.rank] : oracleMotifs[card.id]
  for (const layer of layers) {
    ctx.save()
    ctx.translate(x + layer.offset * drift, y + layer.shift)
    ctx.rotate(tilt + layer.rotation * drift)
    const size = scale * layer.expansion
    ctx.scale(size, size)
    ctx.translate(-100, -91)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.globalAlpha = layer.alpha
    ctx.strokeStyle = layer.color
    if (motif) stroke(ctx, motif, layer.width)
    else plotRank(ctx, card, seededRandom(card.id * 7 + 450), layer.width)
    ctx.restore()
  }
}

function drawInscription(ctx, text) {
  const lines = ['']
  for (const letter of text) {
    const index = lines.length - 1
    if (ctx.measureText(lines[index] + letter).width > 252 && !'，。！？；、'.includes(letter)) {
      lines.push(letter)
    } else {
      lines[index] += letter
    }
  }
  if (lines.length === 2 && lines[1].length <= 3) {
    lines[1] = lines[0].slice(-3) + lines[1]
    lines[0] = lines[0].slice(0, -3)
  }
  lines.forEach((line, i) => ctx.fillText(line, 27, 425 + 22 * i, 258))
}

function setCardType(ctx, card, palette) {
  ctx.textAlign = 'left'
  ctx.fillStyle = '#f9ece3'
  ctx.font = '600 32px "Noto Serif SC", "Songti SC", SimSun, serif'
  ctx.fillText(card.name, 26, 392, 265)
  ctx.fillStyle = '#e1d8da'
  ctx.font = '16px "Noto Serif SC", "Songti SC", SimSun, serif'
  drawInscription(ctx, card.oracle)

  const index = String(card.rank ?? card.id + 1).padStart(2, '0')
  ctx.fillStyle = palette[4]
  ctx.font = '12px Georgia, "Songti SC", SimSun, serif'
  ctx.fillText(index + '   /   ' + card.group, 25, 36)
  ctx.textAlign = 'right'
  ctx.fillText('✧', 293, 36)
}

export function makeCardFace(card, canvas = document.createElement('canvas')) {
  canvas.width = 640
  canvas.height = 960
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.scale(2, 2)
  const random = seededRandom(card.id * 29 + 140)
  const palette = choosePalette(card)
  const mood = card.suit === 'major' ? majorMoods[card.rank] : oracleMoods[card.id]
  const composition = {
    x: 107 + random() * 95,
    y: 142 + random() * 82,
    tilt: (random() - 0.5) * 0.88,
    drift: random() > 0.5 ? 1 : -1,
    scale: 1.06 + random() * 0.49,
    motion: suitMotion[card.suit] ?? dreamMotion[mood],
  }

  paintUnderlay(ctx, palette, composition, random)
  if (!card.suit) drawOracleFragment(ctx, card, composition)
  paintTraces(ctx, palette, composition, random)
  traceEmblem(ctx, card, palette, composition)
  finishPaper(ctx, palette, random)
  setCardType(ctx, card, palette)
  return canvas
}
