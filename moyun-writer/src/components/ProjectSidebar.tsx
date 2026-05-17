import { useState, useRef, useEffect, useMemo } from 'react'
import { Plus, X, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useProjectStore } from '@/store/projectStore'
import { useSettingsStore } from '@/store/settingsStore'
import { estimateProjectContextToken } from '@/lib/contextUtils'

export default function ProjectSidebar() {
  const {
    projects,
    activeProjectId,
    setActiveProject,
    createProject,
    deleteProject,
    chapters,
  } = useProjectStore()

  const contextLimit = useSettingsStore((s) => s.settings.contextLimit)

  const [isCreating, setIsCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isCreating && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isCreating])

  const handleCreate = async () => {
    const trimmed = newName.trim()
    if (!trimmed) return
    await createProject(trimmed)
    setNewName('')
    setIsCreating(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCreate()
    } else if (e.key === 'Escape') {
      setNewName('')
      setIsCreating(false)
    }
  }

  var ctxTokens = useMemo(function () {
    return estimateProjectContextToken(chapters)
  }, [chapters])
  var ctxRatio = contextLimit > 0 ? ctxTokens / contextLimit : 0
  var ctxExceeded = ctxRatio > 1
  var ctxPct = Math.min(100, Math.round(ctxRatio * 100))

  return (
    <aside className="flex h-full w-52 flex-shrink-0 flex-col border-r border-gold/10 bg-wood-900">
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {projects.length === 0 && !isCreating && (
          <span className="block text-center font-ui text-[10px] leading-tight text-cream/25 py-4">
            创建项目
          </span>
        )}

        {projects.map((project) => {
          var isActive = activeProjectId === project.id
          return (
            <div key={project.id} className="relative"
              onMouseEnter={() => setHoveredId(project.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <button
                onClick={() => setActiveProject(project.id)}
                onContextMenu={(e) => {
                  e.preventDefault()
                  deleteProject(project.id)
                }}
                className={cn(
                  'w-full text-left rounded-lg px-3 py-2 font-ui text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-gold/15 text-gold shadow-[inset_0_0_0_1px_rgba(200,150,62,0.3)]'
                    : 'text-cream/50 hover:bg-wood-800 hover:text-cream/80'
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-md bg-wood-700 text-xs text-cream/60 font-bold uppercase">
                    {project.name.charAt(0)}
                  </span>
                  <span className="truncate flex-1">{project.name}</span>
                  {hoveredId === project.id && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteProject(project.id)
                      }}
                      className="flex-shrink-0 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-wood-600 text-cream/60 transition-colors hover:bg-red-500/80 hover:text-white"
                    >
                      <X size={10} strokeWidth={3} />
                    </span>
                  )}
                </div>
              </button>

              {isActive && (
                <div className="px-3 py-1.5 space-y-1">
                  <div className="flex items-center justify-between gap-1 font-ui text-[10px]">
                    <span className="text-cream/40">上下文</span>
                    <span className={cn(ctxExceeded ? 'text-amber-400' : 'text-cream/50')}>
                      {(ctxTokens / 1000).toFixed(1)}k / {(contextLimit / 1000).toFixed(0)}k
                    </span>
                  </div>
                  <div className="w-full h-1 bg-wood-700 rounded-full overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all duration-300', ctxExceeded ? 'bg-amber-400' : 'bg-gold')}
                      style={{ width: ctxPct + '%' }}
                    />
                  </div>
                  {ctxExceeded && (
                    <div className="flex items-center gap-1 text-amber-400 text-[10px]">
                      <AlertTriangle size={8} />
                      <span>超出上限，到设置调整</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex-shrink-0 border-t border-gold/10 px-3 py-3">
        {isCreating ? (
          <div className="flex flex-col gap-1.5">
            <input
              ref={inputRef}
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                if (!newName.trim()) {
                  setNewName('')
                  setIsCreating(false)
                }
              }}
              placeholder="项目名称"
              className="w-full rounded-md border border-gold/30 bg-wood-800/80 px-2 py-1 font-ui text-xs text-cream placeholder-cream/30 outline-none transition-colors focus:border-gold/50 focus:ring-1 focus:ring-gold/20"
            />
            <div className="flex gap-1">
              <button
                onClick={handleCreate}
                disabled={!newName.trim()}
                className="flex-1 rounded bg-gold/80 px-2 py-0.5 font-ui text-[10px] font-medium text-wood-900 transition-colors hover:bg-gold disabled:opacity-40"
              >
                创建
              </button>
              <button
                onClick={() => {
                  setNewName('')
                  setIsCreating(false)
                }}
                className="rounded bg-wood-700/60 px-2 py-0.5 font-ui text-[10px] text-cream/60 transition-colors hover:bg-wood-700"
              >
                取消
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsCreating(true)}
            className="w-full flex items-center justify-center gap-2 rounded-lg py-2 text-cream/40 transition-colors hover:bg-wood-800 hover:text-cream/70 font-ui text-xs"
          >
            <Plus size={16} strokeWidth={1.5} />
            新建项目
          </button>
        )}
      </div>
    </aside>
  )
}
