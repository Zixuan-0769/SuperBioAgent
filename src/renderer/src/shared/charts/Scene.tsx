import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import type { Output } from './Metric'
import { docking, structure } from './geometry'
import { draw } from './project'
import { useApp } from '../../app/state'
import { IconButton, Segments } from '../ui/elements'
import { scenes, structures } from '../../../../shared/tasks/samples'
type View = Output<'fold'>['style']
function initial(data: Output<'fold'> | Output<'dock'>) {
  if (data.kind === 'dock') return { x: -0.43, y: -0.41, zoom: 1.08 }
  return data.pdb === '1UBQ' ? { x: 0.61, y: 0.07, zoom: 1.46 } : { x: -0.21, y: 0.95, zoom: 1.11 }
}
export default function Scene({ data }: { data: Output<'fold'> | Output<'dock'> }) {
  const { settings } = useApp()
  const [style, setStyle] = useState<View>(data.kind === 'fold' ? data.style : 'ribbon')
  const [pose, setPose] = useState(0)
  const [playing, play] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const motion = useRef(initial(data))
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const scene = useMemo(
    () => (data.kind === 'fold' ? structure(data.pdb, style) : docking(data, pose)),
    [data, style, pose],
  )
  const redraw = useCallback(() => {
    if (canvas.current) {
      const { x, y, zoom } = motion.current
      draw(canvas.current, scene, x, y, zoom)
    }
  }, [scene])
  const zoom = useCallback(
    (amount: number) => {
      motion.current.zoom = Math.min(3.4, Math.max(0.48, motion.current.zoom * amount))
      redraw()
    },
    [redraw],
  )
  const reset = () => {
    motion.current = initial(data)
    play(false)
    redraw()
  }
  useEffect(() => {
    if (settings.reduceMotion) play(false)
  }, [settings.reduceMotion])
  useEffect(() => {
    const node = canvas.current!
    const adjust = () => {
      const scale = Math.min(2, window.devicePixelRatio || 1)
      node.width = Math.max(1, Math.round(node.clientWidth * scale))
      node.height = Math.max(1, Math.round(node.clientHeight * scale))
      redraw()
    }
    const observer = new ResizeObserver(adjust)
    observer.observe(node)
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      zoom(Math.exp(Math.max(-0.25, Math.min(0.25, -e.deltaY * 0.0015))))
    }
    node.addEventListener('wheel', wheel, { passive: false })
    adjust()
    return () => {
      node.removeEventListener('wheel', wheel)
      observer.disconnect()
    }
  }, [redraw, zoom])
  useEffect(() => {
    if (!playing) return
    let last = performance.now(),
      id = 0
    const loop = (now: number) => {
      if (now - last >= 1000 / 24 && !document.hidden) {
        motion.current.y += Math.min(80, now - last) * 0.00042
        redraw()
        last = now
      }
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [playing, redraw])
  return (
    <>
      <div className="chart-title">
        <strong>
          {data.kind === 'fold' ? structures[data.pdb] + ' · ' + data.pdb : scenes[data.scene]}
        </strong>
        {data.kind === 'fold' ? (
          <Segments
            options={['ribbon', 'trace', 'spheres'] as const}
            value={style}
            onChange={setStyle}
            label="结构显示"
            labels={{ ribbon: '带状', trace: '骨架', spheres: '球体' }}
          />
        ) : (
          <span className="minor">示意场景</span>
        )}
      </div>
      <div className="scene">
        <canvas
          ref={canvas}
          role="img"
          tabIndex={0}
          aria-label="交互式三维视图，拖动旋转，滚轮缩放，也可使用方向键"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            pointer.current = { x: e.clientX, y: e.clientY }
            play(false)
          }}
          onPointerMove={(e) => {
            const prev = pointer.current
            if (!prev) return
            motion.current.y += (e.clientX - prev.x) * 0.012
            motion.current.x -= (e.clientY - prev.y) * 0.012
            pointer.current = { x: e.clientX, y: e.clientY }
            redraw()
          }}
          onLostPointerCapture={() => {
            pointer.current = null
          }}
          onDoubleClick={reset}
          onKeyDown={(e) => {
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            motion.current.y += 0.14 * (Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'))
            motion.current.x += 0.14 * (Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown'))
            redraw()
          }}
        />
        <div className="scene-tools">
          <IconButton
            size={15}
            label={playing ? '暂停旋转' : '自动旋转'}
            icon={playing ? Pause : Play}
            onClick={() => play(!playing)}
          />
          <IconButton size={16} label="放大" icon={ZoomIn} onClick={() => zoom(1.18)} />
          <IconButton size={16} label="缩小" icon={ZoomOut} onClick={() => zoom(1 / 1.18)} />
          <IconButton size={15} label="重置视角" icon={RotateCcw} onClick={reset} />
        </div>
        <span className="gesture">拖动旋转 · 滚轮缩放</span>
      </div>
      {data.kind === 'fold' ? (
        <>
          <div className="legends">
            <span>
              <i style={{ background: '#14bdbb' }} />
              螺旋
            </span>
            <span>
              <i style={{ background: '#317bee' }} />
              折叠片
            </span>
            <span>
              <i style={{ background: '#9a71ef' }} />
              其他
            </span>
          </div>
          <p className="chart-note">
            来源为 RCSB PDB {data.pdb} 的 A 链 Cα 参考坐标。带状视图经过平滑处理。
          </p>
        </>
      ) : (
        <>
          <Segments
            label="切换姿态"
            value={pose}
            options={data.poses.map((_, i) => i)}
            labels={Object.fromEntries(data.poses.map((p, i) => [i, p.label]))}
            onChange={setPose}
          />
          <p className="chart-note">抽象几何示意 · 蓝色为口袋，橙色与粉色为示例对象。</p>
        </>
      )}
    </>
  )
}
