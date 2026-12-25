import { Euler, Matrix4, Vector3 } from 'three'
import type { Geometry } from './geometry'

type RGB = [number, number, number]
const shade = (color: RGB, gain: number, add = 0) =>
  'rgb(' + color.map((c) => Math.min(255, Math.round(c * gain + add))).join(',') + ')'
const light = new Vector3(-0.35, -0.66, 0.73).normalize()
const highlight = new Vector3(-0.15, -0.38, 0.98).normalize()

// A software projection avoids requiring a GPU or WebGL on remote Windows desktops.
// Transform the geometry in 3D, depth-sort, then rasterize to a high-DPI 2D canvas.
export function draw(canvas: HTMLCanvasElement, scene: Geometry, rx: number, ry: number, zoom: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width: w, height: h } = canvas
  const scale = Math.min(w, h) * 0.47 * zoom * scene.scale
  const m = new Matrix4().makeRotationFromEuler(new Euler(rx, ry, 0, 'XYZ'))
  const project = (p: Vector3) =>
    p
      .clone()
      .applyMatrix4(m)
      .multiplyScalar(scale)
      .add(new Vector3(w / 2, h / 2, 0))
  const pts = scene.points.map(project)
  ctx.clearRect(0, 0, w, h)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const objects: { z: number; paint: () => void }[] = []
  for (const obj of scene.objects) {
    if (obj.type === 'face') {
      const normal = obj.normal.clone().transformDirection(m)
      if (normal.z < -0.05) continue
      const [a, b, c, d] = obj.indices.map((i) => pts[i])
      const z = (a.z + b.z + c.z + d.z) * 0.25
      const diffuse = Math.max(0, normal.dot(light))
      const specular = Math.pow(Math.max(0, normal.dot(highlight)), 10)
      const fill = shade(obj.color, 0.61 + 0.42 * diffuse + (0.12 * z) / h, 8 + specular * 64)
      objects.push({
        z,
        paint: () => {
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.lineTo(c.x, c.y)
          ctx.lineTo(d.x, d.y)
          ctx.closePath()
          ctx.fillStyle = fill
          ctx.strokeStyle = fill
          ctx.lineWidth = 1
          ctx.fill()
          ctx.stroke()
        },
      })
      continue
    }
    const p = project(obj.p)
    const r = scale * obj.r
    if (obj.type === 'link') {
      const end = project(obj.end)
      objects.push({
        z: (p.z + end.z) * 0.5,
        paint: () => {
          ctx.lineWidth = 2 * r
          ctx.strokeStyle = shade(obj.color, 0.85)
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(end.x, end.y)
          ctx.stroke()
        },
      })
    } else {
      objects.push({
        z: p.z,
        paint: () => {
          const gradient = ctx.createRadialGradient(p.x - r * 0.32, p.y - r * 0.38, 0, p.x, p.y, r)
          gradient.addColorStop(0, shade(obj.color, 1.1, 72))
          gradient.addColorStop(0.32, shade(obj.color, 1.06, 18))
          gradient.addColorStop(0.83, shade(obj.color, 0.79))
          gradient.addColorStop(1, shade(obj.color, 0.62))
          ctx.fillStyle = gradient
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.fill()
        },
      })
    }
  }
  objects.sort((a, b) => a.z - b.z)
  objects.forEach((o) => o.paint())
}
