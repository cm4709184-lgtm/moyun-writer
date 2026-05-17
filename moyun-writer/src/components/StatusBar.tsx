import { useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { useProjectStore } from '@/store/projectStore'
import { useSettingsStore } from '@/store/settingsStore'

const saveStatusLabel: Record<string, string> = {
  saved: '已保存',
  saving: '保存中...',
  unsaved: '有未保存更改',
  error: '保存失败',
}

function wordCount(text: string): number {
  if (!text) return 0
  const chineseChars = (text.match(/[\u4e00-\u9fff\uff00-\uffef]/g) || []).length
  const englishWords = (text.match(/[a-zA-Z0-9]+/g) || []).length
  return chineseChars + englishWords
}

export default function StatusBar() {
  const { isConnected } = useSettingsStore()
  const { saveStatus, chapters, activeChapterId, activeProjectId } = useProjectStore()
  const autoSaveInterval = useSettingsStore((s) => s.settings.autoSaveInterval)

  const [countdown, setCountdown] = useState(autoSaveInterval)
  const prevSaveStatus = useRef(saveStatus)

  useEffect(() => {
    if (saveStatus === 'unsaved' && prevSaveStatus.current !== 'unsaved') {
      setCountdown(autoSaveInterval)
    }
    prevSaveStatus.current = saveStatus
  }, [saveStatus, autoSaveInterval])

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) return autoSaveInterval
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [autoSaveInterval])

  const activeChapter = chapters.find((c) => c.id === activeChapterId)
  const wordTotal = activeChapter ? wordCount(activeChapter.content || '') : 0

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-50 flex h-9 items-center justify-between border-t border-gold/10 bg-wood-900/95 px-4 font-ui text-xs text-cream/60 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'inline-block h-2 w-2 rounded-full',
            isConnected ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]' : 'bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.5)]'
          )}
        />
        <span>{isConnected ? '已连接' : '未连接'}</span>
      </div>

      <div className="flex items-center gap-1">
        <span
          className={cn(
            'inline-block h-1.5 w-1.5 rounded-full',
            saveStatus === 'saved' && 'bg-emerald-400',
            saveStatus === 'saving' && 'bg-amber-400 animate-pulse-soft',
            saveStatus === 'unsaved' && 'bg-amber-500',
            saveStatus === 'error' && 'bg-red-400'
          )}
        />
        <span>
          {saveStatusLabel[saveStatus] || saveStatusLabel.saved}
        </span>
      </div>

      <div className="flex items-center gap-4">
        {activeProjectId && (
          <span
            className={cn(
              'tabular-nums',
              countdown <= 5 && 'text-amber-400'
            )}
          >
            自动保存: {countdown}秒
          </span>
        )}
        <span className="tabular-nums">
          {activeProjectId && activeChapter ? `字数: ${wordTotal.toLocaleString()}` : null}
        </span>
      </div>
    </footer>
  )
}

