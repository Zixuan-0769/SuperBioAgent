import { useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid, List, Play, Sparkles } from 'lucide-react'
import { tasks, type Task } from '../../../shared/contracts'
import { preset } from '../../../shared/samples'
import { info } from '../library'
import { service, useApp } from '../state'
import { Art, IconButton } from '../components/ui'
import structure from '../assets/structure.png'
import cells from '../assets/cells.png'
import dna from '../assets/dna.png'
import { JobRows } from './History'

const features = [
  {
    kind: 'fold',
    model: 'ESMFold',
    title: '蛋白质结构预测',
    text: '从泛素出发，旋转查看 1UBQ 的三维参考结构。',
    art: structure,
  },
  {
    kind: 'embedding',
    model: 'NT v2',
    title: '探索 DNA 表征',
    text: '从一段 DNA 样例读取向量，查看特征在各维度的分布。',
    art: dna,
  },
  {
    kind: 'cell',
    model: 'scGPT',
    title: '单细胞图谱',
    text: '在二维投影中探索 600 个模拟细胞，逐组查看分布。',
    art: cells,
  },
] as const
function Showcase() {
  const [slide, set] = useState(0)
  const { go, launch } = useApp()
  const feature = features[slide]
  const request = preset(feature.kind, feature.model)
  const turn = (by: number) => set((slide + by + features.length) % features.length)
  return (
    <section className="showcase" aria-label="精选示例">
      <img key={feature.kind} alt="" draggable={false} className="hero-art" src={feature.art} />
      <div className="hero-copy" aria-live="polite">
        <div className="hero-label">
          <Sparkles size={15} />
          精选示例
          <span />
          {feature.model}
        </div>
        <h1>{feature.title}</h1>
        <p>{feature.text}</p>
        <div className="hero-actions">
          <button className="hero-start" onClick={() => launch(request)}>
            <Play size={14} fill="currentColor" />
            运行示例
          </button>
          <button
            className="hero-open"
            onClick={() => go({ page: 'task', kind: feature.kind, original: request })}
          >
            编辑参数
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
      <div className="hero-nav">
        <div className="hero-dots">
          {features.map((s, i) => (
            <button
              key={s.kind}
              aria-label={s.title}
              aria-current={i === slide ? 'true' : undefined}
              onClick={() => set(i)}
            />
          ))}
        </div>
        <IconButton icon={ChevronLeft} label="上一个示例" onClick={() => turn(-1)} />
        <IconButton icon={ChevronRight} label="下一个示例" onClick={() => turn(1)} />
      </div>
    </section>
  )
}
function Tile({ kind }: { kind: Task }) {
  const { go } = useApp()
  const meta = info[kind]
  return (
    <button
      type="button"
      className="task-tile"
      onClick={() => go({ page: 'task', kind })}
      aria-label={'新建' + meta.name}
    >
      <Art kind={kind} size={60} />
      <div className="tile-body">
        <strong>{meta.name}</strong>
        <small>{meta.sub}</small>
      </div>
      <span className="tile-en">{meta.en}</span>
      <ChevronRight className="tile-link" size={17} />
    </button>
  )
}
export function Home() {
  const { settings, go, jobs } = useApp()
  return (
    <div className="home">
      <Showcase />
      <section>
        <div className="section-heading">
          <h2>新建任务</h2>
          <div className="switcher" role="group" aria-label="任务布局">
            <IconButton
              label="网格视图"
              size={16}
              icon={LayoutGrid}
              aria-pressed={settings.layout === 'grid'}
              onClick={() => service.configure({ layout: 'grid' })}
            />
            <IconButton
              label="列表视图"
              size={17}
              icon={List}
              aria-pressed={settings.layout === 'list'}
              onClick={() => service.configure({ layout: 'list' })}
            />
          </div>
        </div>
        <div className={'task-tiles ' + settings.layout}>
          {tasks.map((kind) => (
            <Tile kind={kind} key={kind} />
          ))}
        </div>
      </section>
      {jobs.length > 0 ? (
        <section>
          <div className="section-heading">
            <h2>最近任务</h2>
            <button className="link" onClick={() => go({ page: 'history' })}>
              全部记录
              <ChevronRight size={15} />
            </button>
          </div>
          <JobRows jobs={jobs.slice(0, 3)} />
        </section>
      ) : (
        <section>
          <div className="section-heading">
            <h2>常用模型</h2>
            <button className="link" onClick={() => go({ page: 'catalog' })}>
              模型图鉴
              <ChevronRight size={15} />
            </button>
          </div>
          <div className="model-links">
            {['ESM-2', 'ProGen2', 'RNA-FM', 'NT v2', 'ESMFold', 'scGPT'].map((name) => (
              <button key={name} onClick={() => go({ page: 'catalog', query: name })}>
                {name}
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
