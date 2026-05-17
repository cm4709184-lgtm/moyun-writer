import { Link } from 'react-router-dom'
import { Settings, History, Sparkles, Download } from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import { useSettingsStore } from '@/store/settingsStore'
import { cn } from '@/lib/utils'
import { PROVIDER_REGISTRY } from '@/services/api/types'

export default function TopBar() {
  const activeProjectId = useProjectStore((s) => s.activeProjectId)
  const getActiveProject = useProjectStore((s) => s.getActiveProject)
  const chapters = useProjectStore((s) => s.chapters)
  const { isConnected, settings } = useSettingsStore()
  const project = getActiveProject()

  var providerLabel = '未连接'
  if (isConnected) {
    var cfg = PROVIDER_REGISTRY[settings.apiProvider as keyof typeof PROVIDER_REGISTRY]
    providerLabel = (cfg ? cfg.label : 'AI') + ' 已连接'
  }

  var handleExport = async function () {
    if (!project || chapters.length === 0) return
    try {
      var res = await fetch('/api/export-chapters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName: project.name,
          defaultDir: settings.exportDir || '',
          chapters: chapters.map(function (ch) { return { title: ch.title, content: ch.content } }),
        }),
      })
      var data = await res.json()
      if (data.success) {
        alert('导出成功！\n位置: ' + data.dir + '\n导出: ' + data.written + '/' + data.total + ' 章')
      } else if (!data.canceled) {
        alert('导出失败: ' + (data.error || '未知错误'))
      }
    } catch (e: any) {
      alert('导出失败: ' + (e.message || '未知错误'))
    }
  }

  return (
    <header className="flex h-10 shrink-0 items-center justify-between border-b border-gold/10 bg-wood-900 px-4">
      <div className="flex items-center gap-3">
        <Sparkles size={16} className="text-gold" />
        <span className="font-display text-sm text-gold-light tracking-wide">墨韵写作助手</span>
        {project && (
          <>
            <span className="text-cream/15">|</span>
            <span className="font-ui text-xs text-cream/50 truncate max-w-[200px]">{project.name}</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-1">
        <div className="flex items-center gap-1.5 mr-2 px-2 py-0.5 rounded-full bg-wood-800/60 border border-gold/10">
          <span className={cn(
            'h-1.5 w-1.5 rounded-full',
            isConnected ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]' : 'bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.5)]'
          )} />
          <span className="font-ui text-[10px] text-cream/40">
            {providerLabel}
          </span>
        </div>

        <Link
          to="/settings"
          className="btn-icon"
          title="AI 设置"
        >
          <Settings size={16} />
        </Link>
        <button
          className="btn-icon"
          title="导出正文"
          onClick={handleExport}
        >
          <Download size={16} />
        </button>
        {activeProjectId && (
          <Link
            to={`/history/${activeProjectId}`}
            className="btn-icon"
            title="版本历史"
          >
            <History size={16} />
          </Link>
        )}
      </div>
    </header>
  )
}
