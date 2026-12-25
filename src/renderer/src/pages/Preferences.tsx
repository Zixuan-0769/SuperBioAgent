import {
  ArrowRight,
  BookOpen,
  Box,
  ChevronRight,
  Clock3,
  Database,
  Eye,
  FolderClock,
  Info,
  Keyboard,
  MonitorPlay,
  Palette,
  SquareDashedMousePointer,
  ToggleRight,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { service, useApp } from '../state'
import { Heading, Segments } from '../components/ui'
import { ThemeChoice } from '../components/Shell'
import { preset } from '../../../shared/samples'
import logo from '../assets/logo.svg'

function Row({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: LucideIcon
  title: string
  body: string
  children: ReactNode
}) {
  return (
    <div className="pref-row">
      <Icon size={20} />
      <div>
        <strong>{title}</strong>
        <p>{body}</p>
      </div>
      {children}
    </div>
  )
}
function Toggle({ label, on, toggle }: { label: string; on: boolean; toggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={on}
      className="toggle"
      onClick={toggle}
    >
      <span />
    </button>
  )
}
export function Settings() {
  const { settings: s, version, failNext, confirm, go } = useApp()
  const persistence = () => {
    if (s.persist)
      confirm(
        '关闭本地历史记录？',
        '磁盘中的任务记录将清除，当前会话中仍可查看。若重新开启，当前记录也会再次保存在本机。',
        '关闭并清除',
        () => void service.configure({ persist: false }),
      )
    else void service.configure({ persist: true })
  }
  return (
    <div className="narrow">
      <Heading title="偏好设置" />
      <section className="surface preferences">
        <h3>
          <Palette size={19} />
          外观主题
        </h3>
        <ThemeChoice />
        <Row icon={Eye} title="减少动态效果" body="减少页面过渡动画和自动旋转。">
          <Toggle
            label="减少动态效果"
            on={s.reduceMotion}
            toggle={() => service.configure({ reduceMotion: !s.reduceMotion })}
          />
        </Row>
      </section>
      <h2 className="prefs-title">演示与数据</h2>
      <section className="surface preferences">
        <Row icon={Clock3} title="模拟时长" body="应用到新任务，排队时间单独计算。">
          <Segments
            label="模拟时长"
            options={['fast', 'normal', 'slow'] as const}
            labels={{ fast: '约 3 秒', normal: '约 8 秒', slow: '约 16 秒' }}
            value={s.speed}
            onChange={(speed) => service.configure({ speed })}
          />
        </Row>
        <Row icon={ToggleRight} title="模拟一次失败" body="下一项任务在运行途中停止，方便演示重试。">
          <Toggle label="模拟一次失败" on={failNext} toggle={() => service.simulateFailure(!failNext)} />
        </Row>
        <Row
          icon={FolderClock}
          title="本地历史记录"
          body="在本机以明文保存最近 40 条任务及输入，建议使用演示数据。"
        >
          <Toggle label="本地历史记录" on={s.persist} toggle={persistence} />
        </Row>
      </section>
      <h2 className="prefs-title">关于</h2>
      <section className="surface preferences">
        <div className="pref-row about">
          <img alt="" src={logo} />
          <div>
            <strong>SuperBioAgent</strong>
            <p>v{version} · Windows x64 · 离线演示版</p>
          </div>
          <button className="link" onClick={() => go({ page: 'guide' })}>
            查看指南
            <ChevronRight size={15} />
          </button>
        </div>
      </section>
    </div>
  )
}
const guideSections = [
  {
    icon: MonitorPlay,
    title: '三分钟演示',
    text: '在工作台点击「运行示例」，观察任务进度。拖动三维结构、滚轮缩放，再切换显示方式。接着提交两个序列表征任务，切换到「任务记录」查看并行进度。完成后可以导出 JSON 或 CSV。',
  },
  {
    icon: SquareDashedMousePointer,
    title: '九种任务',
    text: '序列表征、生成、评分、掩码、接触图、折叠、单细胞、对接和性能对比分别提供独立页面。表征页切换到 ScientistTextEncoder 可体验当前上游普通文本验证场景。',
  },
  {
    icon: MonitorPlay,
    title: '并发回放',
    text: '在性能对比中选择「并发回放」，分别体验乱序返回和共享调用取消。R 表示请求，C 表示底层调用。灰色线段为排队，蓝色为处理，红色表示取消。回放采用示意时长，按终态排序可看到完成顺序。',
  },
  {
    icon: Box,
    title: '如何解读结果',
    text: '程序只在本机模拟，不访问模型服务。序列生成回放抽象符号。三维折叠页读取 RCSB PDB 的 1UBQ 或 1EMA 参考坐标。对接页仅演示空间姿态。其余分数、向量、投影与性能数据均为合成示例，没有科研或临床用途。',
  },
  {
    icon: BookOpen,
    title: '上游的任务范围',
    text: 'Scientist-vLLM 研究如何在统一推理运行时中承载不同生物信息模型。上游 27a669a 的实验包只开放普通文本编码验证。历史目录含 68 个模型条目及 157 项任务，另有 19 个代表模型的 74 项能力审计。其中 56 项通过声明用例，8 项仅在流程内观测，7 项未测，2 项语义待核，1 项不适用。两套口径不能相加。',
  },
  {
    icon: Database,
    title: '数据留在本机',
    text: '不需要令牌、网络或 Python 环境。输入默认随记录保存在本机，可在偏好设置里关闭。退出会中断运行中的任务。再次打开时可以手动重试。导出 JSON 会包含任务输入，CSV 仅含展示数据。',
  },
]
export function Guide() {
  const { go } = useApp()
  return (
    <div className="narrow">
      <Heading title="演示指南" summary="用内置样例完成一轮演示。" />
      <div className="surface preferences guide">
        {guideSections.map(({ title, text, icon: Icon }) => (
          <Row key={title} icon={Icon} title={title} body={text}>
            {null}
          </Row>
        ))}
      </div>
      <div className="surface preferences shortcuts">
        <h3>
          <Keyboard size={19} />
          键盘快捷键
        </h3>
        {[
          ['切换全屏', 'F11'],
          ['全局搜索', 'Ctrl K'],
          ['提交任务', 'Ctrl Enter'],
          ['切换侧边栏', 'Ctrl \\'],
          ['后退 / 前进', 'Alt ← / Alt →'],
          ['关闭弹窗', 'Esc'],
        ].map(([title, key]) => (
          <div key={title}>
            <span>{title}</span>
            <kbd>{key}</kbd>
          </div>
        ))}
      </div>
      <div className="guide-actions">
        <button className="btn" onClick={() => go({ page: 'catalog' })}>
          <Info size={16} />
          浏览模型图鉴
        </button>
        <button
          className="btn primary"
          onClick={() =>
            go({ page: 'task', kind: 'embedding', original: preset('embedding', 'ScientistTextEncoder') })
          }
        >
          打开文本示例
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  )
}
