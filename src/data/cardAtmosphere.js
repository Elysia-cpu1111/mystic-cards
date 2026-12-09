const WIDTH = 320
const HEIGHT = 480

const trajectories = {
  orbit(angle, radius, length, progress) {
    const spin = angle + length * progress
    const spread = radius * (0.75 + progress * 0.42)
    return [Math.cos(spin) * spread + progress * 56,
      Math.sin(spin) * spread * 0.56 - Math.cos(spin * 1.7 + radius) * 20]
  },
  tide(angle, radius, length, progress) {
    const x = (progress - 0.5) * (130 + radius) + Math.cos(angle) * 68
    const y = Math.sin(angle) * radius * 0.69 + Math.sin(progress * (2.8 + length) + angle) * 33 - x * 0.12
    return [x, y]
  },
  fissure(angle, radius, length, progress) {
    const split = Math.max(0, progress - 0.49)
    const x = Math.cos(angle) * radius * 0.97 + progress * (70 + length * 31) - split * length * 31
    const y = Math.sin(angle) * radius * 0.65 - progress * (82 + length * 18) + split * 92
    return [x, y]
  },
  roots(angle, radius, length, progress) {
    const x = Math.cos(angle) * radius * progress + Math.sin(progress * 6 + angle) * length * 5
    const y = (progress - 0.5) * (85 + radius * 0.63) + Math.sin(angle) * 58
    return [x, y]
  },
}

export function seededRandom(seed) {
  let state = (seed + 1) >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function pool(ctx, x, y, width, height, angle, color, opacity) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(width, height)
  const pigment = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  pigment.addColorStop(0, color)
  pigment.addColorStop(0.3, color + 'af')
  pigment.addColorStop(0.68, color + '43')
  pigment.addColorStop(1, color + '00')
  ctx.globalAlpha = opacity
  ctx.fillStyle = pigment
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

export function paintUnderlay(ctx, palette, composition, random) {
  const { x, y, tilt, drift } = composition
  const [paper, shadow, pigment, echo, light] = palette
  const base = ctx.createLinearGradient(0, 0, WIDTH * 0.76, HEIGHT)
  base.addColorStop(0, shadow)
  base.addColorStop(0.51, paper)
  base.addColorStop(1, '#100d19')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  ctx.globalCompositeOperation = 'screen'
  pool(ctx, x, y, 175, 103, tilt - 0.4, pigment, 0.88)
  pool(ctx, x - drift * 53, y + 44, 153, 65, tilt + 0.4, echo, 0.72)
  pool(ctx, x + drift * 42, y - 67, 149, 70, tilt + 0.87, pigment, 0.58)
  pool(ctx, x - drift * 94, y + 119, 112, 33, tilt + 0.1, echo, 0.34)
  pool(ctx, x + drift * 42, y - 29, 61, 30, tilt + 0.12, light, 0.39)
  ctx.globalCompositeOperation = 'source-over'

  // Layer broad dry-brush marks under the thinner curls.
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.lineCap = 'round'
  for (let i = 0; i < 105; i++) {
    const start = (random() - 0.5) * 320
    const height = (random() - 0.5) * 222
    const length = 10 + random() * 123
    ctx.globalAlpha = 0.015 + random() * 0.11
    ctx.strokeStyle = i % 4 < 2 ? pigment : i % 4 === 2 ? light : shadow
    ctx.lineWidth = 0.2 + random() ** 2 * 11
    ctx.beginPath()
    ctx.moveTo(start, height)
    ctx.bezierCurveTo(start + length * 0.32, height - 16, start + length * 0.69,
      height + 25 * Math.sin(height * 0.1), start + length, height + 18)
    ctx.stroke()
  }
  ctx.restore()
}

export function paintTraces(ctx, palette, composition, random) {
  const { x, y, tilt, drift, motion } = composition
  const trajectory = trajectories[motion]
  const [, shadow, pigment, echo, light] = palette
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(drift, 1)
  ctx.lineCap = 'round'
  for (let i = 0; i < 57; i++) {
    const angle = random() * Math.PI * 2
    const radius = 35 + random() * 155
    const length = 0.25 + random() * 3.1
    const fiber = i % 9 === 0
    ctx.strokeStyle = fiber ? light : i % 2 === 0 ? pigment : echo
    ctx.globalAlpha = fiber ? 0.36 + random() * 0.33 : 0.07 + random() * 0.30
    ctx.lineWidth = fiber ? 0.8 + random() : 0.27 + random() * 0.88
    ctx.beginPath()
    for (let j = 0; j <= 23; j++) {
      const progress = j / 23
      const [px, py] = trajectory(angle, radius, length, progress)
      if (j === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  }

  for (let i = 0; i < 13; i++) {
    const px = (random() - 0.48) * 290
    const py = (random() - 0.5) * 210
    const size = 1.6 + random() * 6
    ctx.globalAlpha = 0.16 + random() * 0.38
    ctx.fillStyle = i % 3 === 0 ? shadow : light
    ctx.beginPath()
    ctx.moveTo(px - size * 0.5, py)
    ctx.lineTo(px + size, py - size * 0.8)
    ctx.lineTo(px + size * 0.4, py + size * 0.35)
    ctx.fill()
  }
  ctx.restore()
}

export function finishPaper(ctx, palette, random) {
  const shade = ctx.createLinearGradient(0, 261, 0, HEIGHT)
  shade.addColorStop(0, '#100d1900')
  shade.addColorStop(0.68, '#100d19d9')
  shade.addColorStop(1, '#100d19')
  ctx.fillStyle = shade
  ctx.fillRect(0, 261, WIDTH, HEIGHT - 261)

  ctx.save()
  ctx.globalAlpha = 0.13
  for (let i = 0; i < 2850; i++) {
    const x = random() * WIDTH
    const y = random() * HEIGHT
    ctx.fillStyle = i % 3 === 0 ? palette[4] : '#120c19'
    ctx.fillRect(x, y, 0.3 + random() * 1.45, 0.36 + random() * 0.62)
  }
  ctx.restore()
}
