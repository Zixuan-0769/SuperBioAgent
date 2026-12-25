import { CatmullRomCurve3, Vector3 } from 'three'
import structures from '../../tasks/fold/structures.json'
import type { Output } from './Metric'

type Point = Vector3
type Color = [number, number, number]
type Ball = { type: 'ball'; p: Point; r: number; color: Color }
type Link = { type: 'link'; p: Point; end: Point; r: number; color: Color }
type Face = { type: 'face'; indices: number[]; normal: Point; color: Color }
type Primitive = Ball | Link | Face
export interface Geometry {
  scale: number
  points: Point[]
  objects: Primitive[]
}

const palette: Record<string, Color> = { H: [20, 189, 187], E: [49, 123, 238], C: [154, 113, 239] }
const origin = new Vector3()
function ribbon(scene: Geometry, points: Point[], types: string[]) {
  if (points.length < 2) return
  // Smooth only the cartoon trace. The ball and backbone views retain the measured Cα positions.
  const path = points.map((p, i) =>
    types[i] === 'E' && i > 0 && i + 1 < points.length
      ? p
          .clone()
          .multiplyScalar(0.5)
          .addScaledVector(points[i - 1], 0.25)
          .addScaledVector(points[i + 1], 0.25)
      : p,
  )
  const curve = new CatmullRomCurve3(path, false, 'centripetal')
  const divisions = (path.length - 1) * (points.length > 100 ? 4 : 8),
    sides = 12
  let previous: Point | undefined
  for (let i = 0; i <= divisions; i++) {
    const t = i / divisions
    const p = curve.getPoint(t)
    const tangent = curve.getTangent(t).normalize()
    const position = t * (points.length - 1),
      index = Math.round(position)
    const kind = types[index]
    const side = new Vector3().crossVectors(tangent, p)
    if (kind === 'H') {
      const delta = 0.8 / (points.length - 1)
      const normal = curve
        .getPoint(Math.min(1, t + delta))
        .add(curve.getPoint(Math.max(0, t - delta)))
        .addScaledVector(p, -2)
      side.crossVectors(tangent, normal)
    }
    if (side.lengthSq() < 0.0001) side.copy(previous ?? new Vector3(0, 1, 0))
    side.normalize()
    if (previous) {
      if (previous.dot(side) < 0) side.negate()
      side.lerp(previous, 0.56)
      side.addScaledVector(tangent, -side.dot(tangent)).normalize()
    }
    previous = side.clone()
    const normal = new Vector3().crossVectors(tangent, side).normalize()
    const end = kind === 'E' && types[index + 1] !== 'E'
    const width = end ? Math.max(0.28, 2.15 * (index + 0.52 - position)) : kind === 'C' ? 0.44 : 1.46
    const radius = kind === 'C' ? 0.44 : 0.285
    const offset = scene.points.length
    for (let k = 0; k < sides; k++) {
      const angle = (k * Math.PI * 2) / sides
      scene.points.push(
        p
          .clone()
          .addScaledVector(side, Math.cos(angle) * width)
          .addScaledVector(normal, Math.sin(angle) * radius),
      )
    }
    if (i === 0) continue
    for (let k = 0; k < sides; k++) {
      const next = (k + 1) % sides
      const indices = [offset + k, offset + next, offset + next - sides, offset + k - sides]
      const [a, b, c] = indices.map((id) => scene.points[id])
      const norm = b.clone().sub(a).cross(c.clone().sub(a)).normalize().negate()
      scene.objects.push({ type: 'face', indices, normal: norm, color: palette[kind] })
    }
  }
}
export function structure(code: Output<'fold'>['pdb'], style: Output<'fold'>['style']): Geometry {
  const rows = structures[code]
  const coords = rows.map((row) => new Vector3(...row.xyz))
  const center = coords.reduce((v, p) => v.add(p), new Vector3()).divideScalar(coords.length)
  coords.forEach((p) => p.sub(center))
  const radius = Math.max(...coords.map((p) => p.distanceTo(origin)))
  const scene: Geometry = { points: [], objects: [], scale: 1 / (radius + 2) }
  let start = 0
  for (let i = 0; i < rows.length; i++) {
    const p = coords[i],
      color = palette[rows[i].type]
    const boundary = !coords[i + 1] || rows[i + 1].id !== rows[i].id + 1 || p.distanceTo(coords[i + 1]) > 5
    if (style === 'ribbon') {
      if (boundary) {
        ribbon(
          scene,
          coords.slice(start, i + 1),
          rows.slice(start, i + 1).map((r) => r.type),
        )
        start = i + 1
      }
    } else {
      scene.objects.push({ type: 'ball', p, r: style === 'spheres' ? 2.18 : 0.86, color })
      if (!boundary && style === 'trace')
        scene.objects.push({ type: 'link', p, end: coords[i + 1], r: 0.41, color })
    }
  }
  return scene
}
export function docking(data: Output<'dock'>, index: number): Geometry {
  const { yaw, tilt } = data.poses[index]
  const scene: Geometry = { points: [], objects: [], scale: 0.077 }
  // Abstract stage props only. No structural coordinates, scoring or docking solver are used here.
  for (let i = 0; i < 78; i++) {
    const f = i / 78
    const phi = i * 2.39996
    const theta = 0.81 + f * 2.25
    const p = new Vector3(
      Math.cos(phi) * Math.sin(theta) * 8,
      Math.sin(phi) * Math.sin(theta) * 7,
      Math.cos(theta) * 7,
    )
    if (data.scene === 'b' && Math.abs(p.y) < 3.8 && p.z > 0) continue
    if (data.scene === 'b') p.x *= 1.18
    const color: Color = i % 3 === 0 ? [158, 204, 244] : [114, 150, 227]
    scene.objects.push({ type: 'ball', p, r: 1.48 + 0.62 * Math.sin(i * 0.18) ** 2, color })
  }
  const pts = [
    [-3, 1, 0.5],
    [-1.1, 0.2, 0.3],
    [0.4, 1.4, -0.1],
    [2.5, 0.7, 0.5],
    [3.1, -1.6, -0.8],
    [-0.8, -1.9, 1.1],
  ].map((p) =>
    new Vector3(...p)
      .applyAxisAngle(new Vector3(1, 0, 0), tilt)
      .applyAxisAngle(new Vector3(0, 0, 1), yaw)
      .add(new Vector3(0, 0, 6.6)),
  )
  pts.forEach((p, i) => {
    scene.objects.push({
      type: 'ball',
      p,
      r: i % 2 ? 1.08 : 0.82,
      color: i % 2 ? [249, 140, 62] : [234, 91, 130],
    })
    if (i > 0)
      scene.objects.push({ type: 'link', p, end: pts[i === 5 ? 1 : i - 1], r: 0.32, color: [213, 137, 94] })
  })
  return scene
}
