import { useEffect, useRef, useState } from 'react'
import { useProjectStore } from '@/store/projectStore'
import { useSettingsStore } from '@/store/settingsStore'
import { checkConnection } from '@/services/lmStudio'
import { abortAllGenerations } from '@/services/generationLock'
import TopBar from '@/components/TopBar'
import ProjectSidebar from '@/components/ProjectSidebar'
import OutlinePanel from '@/components/OutlinePanel'
import MaterialPanel from '@/components/MaterialPanel'
import WritingArea from '@/components/WritingArea'
import AIPanel from '@/components/AIPanel'
import StatusBar from '@/components/StatusBar'

export default function Workspace() {
  const { loadProjects, projects, activeProjectId, setActiveProject } = useProjectStore()
  const { loadSettings, isLoading, settings, setConnected } = useSettingsStore()
  const initialLoadDone = useRef(false)
  const prevProjectId = useRef<string | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  useEffect(() => {
    if (prevProjectId.current && prevProjectId.current !== activeProjectId) {
      abortAllGenerations()
    }
    prevProjectId.current = activeProjectId
  }, [activeProjectId])
  const [newProjectName, setNewProjectName] = useState('')
  const [isCreatingProject, setIsCreatingProject] = useState(false)

  useEffect(() => {
    if (initialLoadDone.current) return
    initialLoadDone.current = true

    const init = async () => {
      await loadSettings()
      await loadProjects()
    }
    init()
  }, [loadSettings, loadProjects])

  useEffect(() => {
    if (!isLoading && projects.length > 0 && !activeProjectId) {
      setActiveProject(projects[0].id)
    }
  }, [isLoading, projects, activeProjectId, setActiveProject])

  useEffect(() => {
    if (!isLoading && settings.apiUrl) {
      checkConnection(settings.apiUrl, settings).then((connected) => {
        if (mountedRef.current) {
          setConnected(connected)
        }
      })
    }
  }, [isLoading, settings.apiUrl, settings.apiKey, settings.apiProvider, setConnected])

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-wood-900">
        <div className="flex animate-fade-in flex-col items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-gold border-t-transparent" />
          </div>
          <p className="font-body text-lg text-cream/60">正在加载工作区...</p>
        </div>
      </div>
    )
  }

  if (projects.length === 0) {
    return (
      <div className="flex h-screen w-full flex-col bg-wood-900">
        <TopBar />
        <div className="flex flex-1 items-center justify-center">
          <div className="flex animate-fade-in flex-col items-center gap-8 text-center">
            <div className="flex flex-col items-center gap-3">
              <svg width="80" height="80" viewBox="0 0 80 80" fill="none" className="mb-2 opacity-60">
                <rect x="12" y="8" width="56" height="64" rx="4" stroke="#C8963E" strokeWidth="1.5" fill="none" />
                <line x1="20" y1="22" x2="60" y2="22" stroke="#C8963E" strokeWidth="1" opacity="0.5" />
                <line x1="20" y1="32" x2="52" y2="32" stroke="#C8963E" strokeWidth="1" opacity="0.4" />
                <line x1="20" y1="42" x2="55" y2="42" stroke="#C8963E" strokeWidth="1" opacity="0.3" />
                <line x1="20" y1="52" x2="44" y2="52" stroke="#C8963E" strokeWidth="1" opacity="0.2" />
                <circle cx="62" cy="60" r="14" fill="#C8963E" stroke="#1A1209" strokeWidth="2" />
                <path d="M62 54v6l4 4" stroke="#1A1209" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <h1 className="font-display text-3xl tracking-wide text-gold">欢迎使用墨韵写作助手</h1>
              <p className="font-body text-base leading-relaxed text-cream/50 max-w-md">
                开始创作你的故事吧。创建第一个项目，踏上属于你的写作之旅。
              </p>
            </div>
            <button
              className="btn-primary text-lg px-8 py-3 animate-slide-up"
              onClick={() => setIsCreatingProject(true)}
            >
              创建第一个项目
            </button>
            {isCreatingProject && (
              <div className="flex items-center gap-3 animate-slide-up">
                <input
                  autoFocus
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter' && newProjectName.trim()) {
                      await useProjectStore.getState().createProject(newProjectName.trim())
                      setNewProjectName('')
                      setIsCreatingProject(false)
                    }
                    if (e.key === 'Escape') {
                      setNewProjectName('')
                      setIsCreatingProject(false)
                    }
                  }}
                  placeholder="输入作品名称..."
                  className="input-field text-sm w-64"
                />
                <button
                  className="btn-primary text-sm px-4 py-2"
                  disabled={!newProjectName.trim()}
                  onClick={async () => {
                    if (!newProjectName.trim()) return
                    await useProjectStore.getState().createProject(newProjectName.trim())
                    setNewProjectName('')
                    setIsCreatingProject(false)
                  }}
                >
                  确认
                </button>
                <button
                  className="btn-ghost text-sm"
                  onClick={() => { setNewProjectName(''); setIsCreatingProject(false) }}
                >
                  取消
                </button>
              </div>
            )}
            <div className="mt-8 grid grid-cols-3 gap-6 font-ui text-sm text-cream/30">
              <div className="flex flex-col items-center gap-1">
                <span className="text-cream/50 text-base">✍️</span>
                <span>章节大纲管理</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-cream/50 text-base">🌍</span>
                <span>世界观构建</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-cream/50 text-base">🤖</span>
                <span>AI 辅助写作</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-wood-900">
      <TopBar />
      <div className="flex flex-1 flex-row overflow-hidden pb-9">
        <ProjectSidebar />

        <div className="flex w-[260px] shrink-0 flex-col border-r border-gold/10 overflow-hidden min-h-0">
          <OutlinePanel />
          <MaterialPanel />
        </div>

        <div className="flex flex-1 flex-col overflow-hidden">
          <WritingArea />
        </div>

        <AIPanel />
      </div>
      <StatusBar />
    </div>
  )
}
