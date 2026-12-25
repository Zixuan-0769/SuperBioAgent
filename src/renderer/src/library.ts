import {
  Activity,
  Atom,
  ChartNoAxesCombined,
  Dna,
  Grid2X2,
  ScanLine,
  Orbit,
  Sparkles,
  Microscope,
  type LucideIcon,
} from 'lucide-react'
import { domain, type Job, type Request, type Status, type Task } from '../../shared/contracts'
import { datasets, scenes, structures } from '../../shared/samples'

export const info: Record<
  Task,
  { name: string; sub: string; intro: string; icon: LucideIcon; color: string; output: string; en: string }
> = {
  embedding: {
    name: '序列表征',
    sub: '提取序列特征向量',
    intro: '从整条序列或每个位置读取向量，查看不同维度的特征分布。',
    icon: Dna,
    color: '#177cfa',
    output: '特征向量',
    en: 'Embedding',
  },
  generation: {
    name: '序列生成',
    sub: '回放逐步生成过程',
    intro: '在抽象符号带上回放自回归输出，观察前缀与新增符号的变化。',
    icon: Sparkles,
    color: '#9956ed',
    output: '生成序列',
    en: 'Generation',
  },
  scoring: {
    name: '序列评分',
    sub: '对比两条序列的分数',
    intro: '比较两条输入的逐位置模拟分数与平均值。分数不代表生物学功能。',
    icon: Activity,
    color: '#00a780',
    output: '评分对比',
    en: 'Scoring',
  },
  mask: {
    name: '掩码预测',
    sub: '查看掩码位置的候选',
    intro: '选中一个位置，观察候选符号及其模拟概率。',
    icon: ScanLine,
    color: '#e98217',
    output: '候选分布',
    en: 'Masked prediction',
  },
  contact: {
    name: '接触图预测',
    sub: '探索位置间的关联',
    intro: '用对称热图浏览位置之间的模拟接触分数，移动指针查看具体数值。',
    icon: Grid2X2,
    color: '#ea557c',
    output: '接触矩阵',
    en: 'Contact map',
  },
  fold: {
    name: '蛋白质折叠',
    sub: '查看三维参考结构',
    intro: '从公开样例中选择一种蛋白质，旋转、缩放并切换三维结构的显示方式。',
    icon: Orbit,
    color: '#4268ec',
    output: '三维结构',
    en: 'Protein folding',
  },
  cell: {
    name: '单细胞表征',
    sub: '浏览细胞群二维投影',
    intro: '选择合成细胞样本，查看模拟表征在二维空间的分布。',
    icon: Microscope,
    color: '#00a59b',
    output: '细胞投影',
    en: 'Cell embedding',
  },
  dock: {
    name: '分子对接',
    sub: '切换三维姿态示意',
    intro: '从多个角度观察抽象的分子与口袋示意。这里没有真实受体或结合评分。',
    icon: Atom,
    color: '#795fe3',
    output: '姿态浏览',
    en: 'Docking',
  },
  benchmark: {
    name: '性能对比',
    sub: '批量对比与并发回放',
    intro: '比较不同批量的吞吐和延迟，或回放并发文本请求的返回与取消过程。',
    icon: ChartNoAxesCombined,
    color: '#ed8b00',
    output: '性能曲线',
    en: 'Benchmark',
  },
}

export const statusText: Record<Status, string> = {
  pending: '排队中',
  running: '运行中',
  done: '已完成',
  canceled: '已取消',
  interrupted: '已中断',
  failed: '未完成',
}
export const labelFor = (r: Request) => {
  switch (r.kind) {
    case 'fold':
      return structures[r.pdb] + ' · ' + r.pdb
    case 'embedding':
      return domain(r.model) + ' · ' + (r.pooling === 'mean' ? '整体向量' : '逐位置向量')
    case 'generation':
      return '前缀 ' + r.sample + ' · ' + r.length + ' 个符号'
    case 'scoring':
      return domain(r.model) + ' · 双序列对比'
    case 'mask':
      return '位置 ' + r.position + ' · Top ' + r.top
    case 'contact':
      return domain(r.model) + ' · 接触矩阵'
    case 'cell':
      return datasets[r.dataset] + ' · ' + r.size + ' 个细胞'
    case 'dock':
      return scenes[r.scene] + ' · ' + r.count + ' 个姿态'
    case 'benchmark':
      return 'scenario' in r
        ? r.scenario === 'order'
          ? '并发 · 乱序返回'
          : '并发 · 共享调用取消'
        : r.requests + ' 次请求 · 批量上限 ' + r.batch
  }
}
export const progress = (j: Job, now: number) =>
  j.status === 'done'
    ? 100
    : j.started === null
      ? 0
      : Math.max(0, Math.min(99, Math.floor((((j.ended ?? now) - j.started) / j.duration) * 100)))
export function when(value: number) {
  const d = new Date(value)
  const pad = (n: number) => String(n).padStart(2, '0')
  const day =
    new Date().toDateString() === d.toDateString()
      ? '今天'
      : d.getMonth() + 1 + ' 月 ' + d.getDate() + ' 日'
  return day + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}
export const elapsed = (j: Job, now: number) =>
  j.started === null ? '等待中' : (Math.max(0, (j.ended ?? now) - j.started) / 1000).toFixed(1) + ' 秒'
export const themeNames = { system: '跟随系统', light: '晴空', dark: '深空', mint: '薄荷', iris: '鸢尾' }
export const appPages = {
  home: '工作台',
  history: '任务记录',
  catalog: '模型图鉴',
  settings: '偏好设置',
  guide: '演示指南',
}
export type SimplePage = keyof typeof appPages
export type Route =
  | { page: SimplePage; query?: string }
  | { page: 'task'; kind: Task; id?: string; model?: string; original?: Request }
export const pageName = (route: Route) =>
  route.page === 'task' ? info[route.kind].name : appPages[route.page]
