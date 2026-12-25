import type { Task, Request } from '../contracts/tasks'
type Flow = { labels: readonly [string, string, string, string]; cuts: readonly [number, number, number] }
export const flows: Record<Task, Flow> = {
  embedding: { labels: ['输入校验', '特征编码', '向量汇总', '特征可视化'], cuts: [13, 64, 84] },
  generation: { labels: ['读取前缀', '准备上下文', '逐步输出', '整理序列'], cuts: [10, 28, 95] },
  scoring: { labels: ['序列校验', '位置评分', '均值统计', '曲线对比'], cuts: [16, 62, 80] },
  mask: { labels: ['定位掩码', '读取上下文', '候选分布', '候选排序'], cuts: [17, 45, 82] },
  contact: { labels: ['定位序列', '构建矩阵', '整理对称区', '热图绘制'], cuts: [12, 60, 82] },
  fold: { labels: ['数据读取', '处理结构', '解析坐标', '三维渲染'], cuts: [13, 54, 76] },
  cell: { labels: ['读取样本', '细胞编码', '二维投影', '群体着色'], cuts: [18, 50, 78] },
  dock: { labels: ['场景准备', '几何布局', '姿态整理', '三维渲染'], cuts: [14, 49, 81] },
  benchmark: { labels: ['建立队列', '单条请求', '批量请求', '指标汇总'], cuts: [10, 37, 88] },
}
const trace: Flow = { labels: ['准备请求', '并发派发', '响应匹配', '核对回执'], cuts: [8, 37, 90] }
export function flowFor(input: Request): Flow {
  if ('scenario' in input) return trace
  if (input.kind === 'embedding' && input.model === 'ScientistTextEncoder')
    return { ...flows.embedding, labels: ['文本校验', '文本编码', '向量汇总', '特征可视化'] }
  return flows[input.kind]
}
export function stepFor(input: Request, progress: number) {
  return flowFor(input).cuts.filter((c) => progress >= c).length
}
