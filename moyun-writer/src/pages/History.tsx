import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  History,
  Trash2,
  RotateCcw,
  Eye,
  GitCompare,
  Save,
  Clock,
} from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import { diffLines } from 'diff'
import { cn } from '@/lib/utils'
import type { Version } from '@/types'

type ViewMode = 'preview' | 'diff'

export default function HistoryPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const { versions, chapters, loadVersions, createVersion, restoreVersion, deleteVersion } =
    useProjectStore()

  const [selectedVersion, setSelectedVersion] = useState<Version | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('preview')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (projectId) {
      loadVersions(projectId)
    }
  }, [projectId, loadVersions])

  const sortedVersions = [...versions].sort(
    (a, b) => b.createdAt - a.createdAt
  )

  const handleSaveVersion = async () => {
    setIsSaving(true)
    try {
      const description = `保存于 ${new Date().toLocaleString('zh-CN')}`
      await createVersion(description)
    } finally {
      setIsSaving(false)
    }
  }

  const handleRestore = async (version: Version) => {
    if (window.confirm('确定要恢复到此版本吗？当前未保存的更改将丢失。')) {
      await restoreVersion(version)
    }
  }

  const formatTime = (timestamp: number) =>
    new Date(timestamp).toLocaleString('zh-CN')

  const getDiff = () => {
    if (!selectedVersion) return []
    const currentContent = chapters
      .map((c) => `## ${c.title}\n${c.content}`)
      .join('\n\n')
    const versionContent = selectedVersion.snapshot.chapters
      .map((c) => `## ${c.title}\n${c.content}`)
      .join('\n\n')
    return diffLines(versionContent, currentContent)
  }

  const diffs = viewMode === 'diff' && selectedVersion ? getDiff() : []

  return (
    <div className="h-screen bg-wood-900 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-cream/60 hover:text-cream font-ui text-sm transition-colors mb-6"
        >
          <ArrowLeft size={16} />
          返回
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <History size={28} className="text-gold" />
          <h1 className="font-display text-2xl text-cream">版本历史</h1>
        </div>

        <div className="panel mb-6">
          <div className="panel-header">
            <Save size={16} />
            <span>当前状态</span>
          </div>
          <div className="p-4">
            <p className="text-cream/60 font-ui text-sm mb-3">
              保存当前章节和素材的快照，以便日后恢复。
            </p>
            <button
              className="btn-primary text-sm"
              onClick={handleSaveVersion}
              disabled={isSaving}
            >
              {isSaving ? '保存中...' : '保存当前版本'}
            </button>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="font-ui text-sm text-cream/60 mb-3 flex items-center gap-2">
            <Clock size={14} />
            版本列表
          </h2>
          {sortedVersions.length === 0 ? (
            <div className="panel p-6 text-center text-cream/40 font-ui text-sm">
              暂无版本记录
            </div>
          ) : (
            <div className="space-y-2">
              {sortedVersions.map((version) => (
                <div
                  key={version.id}
                  className={cn(
                    'panel p-4 flex items-center justify-between gap-4',
                    selectedVersion?.id === version.id &&
                      'ring-1 ring-gold/40'
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-cream font-ui text-sm truncate">
                      {version.description}
                    </p>
                    <p className="text-cream/40 font-ui text-xs mt-0.5">
                      {formatTime(version.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      className="btn-ghost text-xs"
                      onClick={() => {
                        setSelectedVersion(version)
                        setViewMode('preview')
                      }}
                    >
                      <Eye size={14} className="mr-1 inline" />
                      查看详情
                    </button>
                    <button
                      className="btn-ghost text-xs"
                      onClick={() => handleRestore(version)}
                    >
                      <RotateCcw size={14} className="mr-1 inline" />
                      恢复
                    </button>
                    <button className="btn-ghost text-xs text-red-400 hover:text-red-300" onClick={() => deleteVersion(version.id)}>
                      <Trash2 size={14} className="mr-1 inline" />
                      删除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedVersion && (
          <div className="panel animate-fade-in">
            <div className="panel-header flex items-center justify-between">
              <span className="truncate">{selectedVersion.description}</span>
              <div className="flex gap-1 shrink-0">
                <button
                  className={cn(
                    'px-3 py-1 rounded-md text-xs font-ui transition-colors',
                    viewMode === 'preview'
                      ? 'bg-gold/20 text-gold-light'
                      : 'text-cream/50 hover:text-cream'
                  )}
                  onClick={() => setViewMode('preview')}
                >
                  <Eye size={13} className="mr-1 inline" />
                  内容预览
                </button>
                <button
                  className={cn(
                    'px-3 py-1 rounded-md text-xs font-ui transition-colors',
                    viewMode === 'diff'
                      ? 'bg-gold/20 text-gold-light'
                      : 'text-cream/50 hover:text-cream'
                  )}
                  onClick={() => setViewMode('diff')}
                >
                  <GitCompare size={13} className="mr-1 inline" />
                  差异对比
                </button>
              </div>
            </div>
            <div className="p-4 max-h-96 overflow-y-auto">
              {viewMode === 'preview' ? (
                <div className="space-y-6">
                  {selectedVersion.snapshot.chapters.map((chapter) => (
                    <div key={chapter.id}>
                      <h3 className="font-display text-lg text-gold mb-2">
                        {chapter.title}
                      </h3>
                      <p className="font-body text-cream/80 whitespace-pre-wrap text-sm leading-relaxed">
                        {chapter.content || '(空内容)'}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="font-mono text-sm leading-relaxed whitespace-pre-wrap break-all">
                  {diffs.map((part, i) => (
                    <span
                      key={i}
                      className={
                        part.added
                          ? 'bg-green-900/40 text-green-300'
                          : part.removed
                            ? 'bg-red-900/40 text-red-300'
                            : 'text-cream/60'
                      }
                    >
                      {part.value}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
