import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  List,
  Undo2,
  Redo2,
  Wand2,
} from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import { cn } from '@/lib/utils'

interface HistoryEntry {
  title: string
  content: string
}

interface FormatAction {
  icon: React.ComponentType<{ size?: number | string; className?: string }>
  label: string
  prefix: string
  suffix: string
  block: boolean
}

const FORMAT_ACTIONS: FormatAction[] = [
  { icon: Bold, label: '加粗', prefix: '**', suffix: '**', block: false },
  { icon: Italic, label: '斜体', prefix: '*', suffix: '*', block: false },
  { icon: Underline, label: '下划线', prefix: '<u>', suffix: '</u>', block: false },
  { icon: Heading1, label: '标题1', prefix: '# ', suffix: '', block: true },
  { icon: Heading2, label: '标题2', prefix: '## ', suffix: '', block: true },
  { icon: Heading3, label: '标题3', prefix: '### ', suffix: '', block: true },
  { icon: Quote, label: '引用', prefix: '> ', suffix: '', block: true },
  { icon: List, label: '列表', prefix: '- ', suffix: '', block: true },
]

export default function WritingArea() {
  const activeChapterId = useProjectStore((s) => s.activeChapterId)
  const chapters = useProjectStore((s) => s.chapters)
  const updateChapter = useProjectStore((s) => s.updateChapter)
  const getActiveChapter = useProjectStore((s) => s.getActiveChapter)

  const chapter = getActiveChapter()

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const [selectedLength, setSelectedLength] = useState(0)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>()
  const isUndoRedoRef = useRef(false)

  useEffect(() => {
    if (chapter) {
      setTitle(chapter.title)
      setContent(chapter.content)
      setHistory([{ title: chapter.title, content: chapter.content }])
      setHistoryIndex(0)
    } else {
      setTitle('')
      setContent('')
      setHistory([])
      setHistoryIndex(-1)
      setShowPreview(false)
    }
  }, [activeChapterId, chapters])

  const save = useCallback(
    (newTitle: string, newContent: string) => {
      if (!chapter) return
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        updateChapter({
          ...chapter,
          title: newTitle,
          content: newContent,
          updatedAt: Date.now(),
        })
      }, 2000)
    },
    [chapter, updateChapter]
  )

  const pushHistory = useCallback(
    (newTitle: string, newContent: string) => {
      if (isUndoRedoRef.current) return
      setHistory((prev) => {
        const trimmed = prev.slice(0, historyIndex + 1)
        const last = trimmed[trimmed.length - 1]
        if (last && last.title === newTitle && last.content === newContent) {
          return trimmed
        }
        return [...trimmed, { title: newTitle, content: newContent }]
      })
      setHistoryIndex((prev) => prev + 1)
    },
    [historyIndex]
  )

  const handleTitleChange = (value: string) => {
    setTitle(value)
    pushHistory(value, content)
    save(value, content)
  }

  const handleContentChange = (value: string) => {
    setContent(value)
    pushHistory(title, value)
    save(title, value)
  }

  const handleTextSelect = () => {
    const textarea = textareaRef.current
    if (!textarea) return
    setSelectedLength(textarea.value.substring(textarea.selectionStart, textarea.selectionEnd).length)
  }

  const applyFormat = (action: FormatAction) => {
    const textarea = textareaRef.current
    if (!textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selected = textarea.value.substring(start, end)

    if (action.block) {
      const beforeStart = textarea.value.lastIndexOf('\n', start - 1)
      const lineStart = beforeStart === -1 ? 0 : beforeStart + 1
      const lineEnd = textarea.value.indexOf('\n', end)
      const actualEnd = lineEnd === -1 ? textarea.value.length : lineEnd
      const lineContent = textarea.value.substring(lineStart, actualEnd)

      let newLine: string
      if (lineContent.startsWith(action.prefix)) {
        newLine = lineContent.slice(action.prefix.length)
      } else {
        newLine = action.prefix + lineContent
      }

      const newValue = textarea.value.substring(0, lineStart) + newLine + textarea.value.substring(actualEnd)
      setContent(newValue)
      handleContentChange(newValue)

      setTimeout(() => {
        textarea.focus()
        textarea.selectionStart = lineStart
        textarea.selectionEnd = lineStart + newLine.length
      }, 0)
    } else {
      const wrapped = action.prefix + selected + action.suffix

      let newValue: string
      let newStart: number
      let newEnd: number

      if (selected.startsWith(action.prefix) && selected.endsWith(action.suffix) && selected.length > action.prefix.length + action.suffix.length) {
        newValue =
          textarea.value.substring(0, start) +
          selected.slice(action.prefix.length, selected.length - action.suffix.length) +
          textarea.value.substring(end)
        newStart = start
        newEnd = end - action.prefix.length - action.suffix.length
      } else if (selected.length === 0) {
        newValue =
          textarea.value.substring(0, start) + action.prefix + action.suffix + textarea.value.substring(end)
        newStart = start + action.prefix.length
        newEnd = newStart
      } else {
        newValue = textarea.value.substring(0, start) + wrapped + textarea.value.substring(end)
        newStart = start
        newEnd = end + action.prefix.length + action.suffix.length
      }

      setContent(newValue)
      handleContentChange(newValue)

      setTimeout(() => {
        textarea.focus()
        textarea.selectionStart = newStart
        textarea.selectionEnd = newEnd
      }, 0)
    }
  }

  const handleUndo = () => {
    if (historyIndex <= 0) return
    const newIndex = historyIndex - 1
    const entry = history[newIndex]
    isUndoRedoRef.current = true
    setTitle(entry.title)
    setContent(entry.content)
    setHistoryIndex(newIndex)
    save(entry.title, entry.content)
    requestAnimationFrame(() => {
      isUndoRedoRef.current = false
    })
  }

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return
    const newIndex = historyIndex + 1
    const entry = history[newIndex]
    isUndoRedoRef.current = true
    setTitle(entry.title)
    setContent(entry.content)
    setHistoryIndex(newIndex)
    save(entry.title, entry.content)
    requestAnimationFrame(() => {
      isUndoRedoRef.current = false
    })
  }

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0
  const charCount = content.length

  const renderPreview = (text: string) => {
    let html = text
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/<u>(.+?)<\/u>/g, '<u>$1</u>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br/>')
    html = '<p>' + html + '</p>'
    html = html.replace(/<p><h([123])>/g, '<h$1>')
    html = html.replace(/<\/h([123])><\/p>/g, '</h$1>')
    html = html.replace(/<p><blockquote>/g, '<blockquote>')
    html = html.replace(/<\/blockquote><\/p>/g, '</blockquote>')
    html = html.replace(/<p><li>/g, '<ul><li>')
    html = html.replace(/<\/li><\/p>/g, '</li></ul>')
    html = html.replace(/<br\/><li>/g, '<li>')
    html = html.replace(/<\/li><br\/>/g, '</li>')
    return html
  }

  if (!chapter) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center animate-fade-in">
        <Wand2 size={48} className="text-gold/20 mb-6" />
        <p className="text-cream/40 font-body text-lg">选择一个章节开始写作</p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col h-full animate-fade-in">
      <div className="flex items-center gap-1 px-4 py-2 border-b border-gold/10 bg-wood-800/60">
        <div className="flex items-center gap-0.5">
          {FORMAT_ACTIONS.map((action) => (
            <button
              key={action.label}
              className="btn-icon"
              title={action.label}
              onClick={() => applyFormat(action)}
            >
              <action.icon size={18} />
            </button>
          ))}
        </div>
        <div className="mx-2 w-px h-5 bg-gold/15" />
        <div className="flex items-center gap-0.5">
          <button
            className="btn-icon"
            title="撤销"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
          >
            <Undo2 size={18} />
          </button>
          <button
            className="btn-icon"
            title="重做"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
          >
            <Redo2 size={18} />
          </button>
        </div>
        {selectedLength > 0 && (
          <span className="ml-auto text-cream/40 font-ui text-xs">
            已选 {selectedLength} 字符
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <button
            className={cn(
              'font-ui text-xs px-3 py-1 rounded-md transition-colors',
              !showPreview ? 'bg-gold/20 text-gold-light' : 'text-cream/50 hover:text-cream/80'
            )}
            onClick={() => setShowPreview(false)}
          >
            编辑
          </button>
          <button
            className={cn(
              'font-ui text-xs px-3 py-1 rounded-md transition-colors',
              showPreview ? 'bg-gold/20 text-gold-light' : 'text-cream/50 hover:text-cream/80'
            )}
            onClick={() => setShowPreview(true)}
          >
            预览
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center overflow-auto px-6 py-8">
        <div className="w-full max-w-[720px] flex flex-col flex-1">
          <input
            className="w-full bg-transparent font-display text-2xl text-gold-light placeholder-cream/20 outline-none mb-6 text-center"
            placeholder="章节标题..."
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
          />

          {showPreview ? (
            <div
              className="writing-content flex-1 font-body text-cream/90 text-base leading-relaxed"
              dangerouslySetInnerHTML={{ __html: renderPreview(content) }}
            />
          ) : (
            <textarea
              ref={textareaRef}
              className="flex-1 w-full bg-wood-800 rounded-lg p-8 font-body text-cream/85 text-base leading-relaxed resize-none outline-none shadow-[inset_0_2px_8px_rgba(0,0,0,0.25)] min-h-[60vh] placeholder-cream/25"
              placeholder="开始创作..."
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              onSelect={handleTextSelect}
              onMouseUp={handleTextSelect}
              onKeyUp={handleTextSelect}
            />
          )}
        </div>
      </div>

      <div className="flex items-center justify-between px-6 py-2 border-t border-gold/10 bg-wood-800/40">
        <span className="text-cream/40 font-ui text-xs">
          字数: {wordCount.toLocaleString()} · 字符: {charCount.toLocaleString()}
        </span>
        <span className="text-cream/30 font-ui text-xs">
          {chapter.status === 'draft' ? '草稿' : chapter.status === 'writing' ? '写作中' : '已完成'}
        </span>
      </div>
    </div>
  )
}
