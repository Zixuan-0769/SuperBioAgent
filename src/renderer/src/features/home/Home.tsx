import { modelTitle } from '../../../../shared/models/manifest'
import { useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid, List, Play, Sparkles } from 'lucide-react'
import { tasks, type Task } from '../../../../shared/contracts/tasks'
import { preset } from '../../../../shared/tasks/samples'
import { info } from '../../app/library'
import { service, useApp } from '../../app/state'
import { Art, IconButton } from '../../shared/ui/elements'
import structure from '../../assets/structure.png'
import cells from '../../assets/cells.png'
import dna from '../../assets/dna.png'
import { JobRows } from '../history/History'

const features = [
  {
    kind: 'fold',
    model: 'ESMFold',
    title: '蛋白质结构分析',
    text: '查看泛素 1UBQ 的三维结构，探索不同空间视角。',
    art: structure,
  },
  {
    kind: 'embedding',
    model: 'NT v2',
    title: '探索 DNA 表征',
    text: '读取 DNA 序列向量，比较不同维度的特征分布。',
    art: dna,
  },
  {
    kind: 'cell',
    model: 'scGPT',
    title: '单细胞图谱',
    text: '在二维投影中探索 600 个细胞，逐组查看分布。',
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
    <section className="showcase" aria-label="快速分析">
      <img key={feature.kind} alt="" draggable={false} className="hero-art" src={feature.art} />
      <div className="hero-copy" aria-live="polite">
        <div className="hero-label">
          <Sparkles size={15} />
          推荐分析
          <span />
          {feature.model}
        </div>
        <h1>{feature.title}</h1>
        <p>{feature.text}</p>
        <div className="hero-actions">
          <button className="hero-start" onClick={() => launch(request)}>
            <Play size={14} fill="currentColor" />
            快速开始
          </button>
          <button
            className="hero-open"
            onClick={() => go({ page: 'task', kind: feature.kind, original: request })}
          >
            配置任务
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
        <IconButton icon={ChevronLeft} label="上一个推荐" onClick={() => turn(-1)} />
        <IconButton icon={ChevronRight} label="下一个推荐" onClick={() => turn(1)} />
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
  const recent = [
    ...new Set(jobs.filter((j) => !('scenario' in j.request)).map((j) => modelTitle(j.request))),
  ]
  const quickModels = [
    ...new Set([...recent, 'RNA-FM', 'ESM-2', 'ProGen2', 'NT v2', 'ESMFold', 'scGPT']),
  ].slice(0, 6)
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
      {jobs.length > 0 && (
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
      )}
      <section>
        <div className="section-heading">
          <h2>{recent.length ? '最近与常用模型' : '常用模型'}</h2>
          <button className="link" onClick={() => go({ page: 'catalog' })}>
            模型库
            <ChevronRight size={15} />
          </button>
        </div>
        <div className="model-links">
          {quickModels.map((name) => (
            <button key={name} onClick={() => go({ page: 'catalog', query: name })}>
              {name}
              <ArrowRight size={14} />
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
