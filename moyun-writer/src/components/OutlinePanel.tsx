import { useState, useRef, useEffect, useCallback } from 'react'
import { BookOpen, Plus, Trash2, GripVertical } from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import type { Chapter } from '@/types'
import { cn } from '@/lib/utils'

const statusBadge: Record<Chapter['status'], { label: string; className: string }> = {
  draft: { label: '草稿', className: 'bg-wood-700/60 text-cream/50' },
  writing: { label: '写作中', className: 'bg-gold/20 text-gold-light' },
  completed: { label: '已完成', className: 'bg-emerald-500/20 text-emerald-400' },
}

function ChapterItem({
  chapter,
  isActive,
  onSelect,
  onDelete,
  onUpdateTitle,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
  onContextMenu,
}: {
  chapter: Chapter
  isActive: boolean
  onSelect: () => void
  onDelete: () => void
  onUpdateTitle: (id: string, title: string) => void
  onDragStart: (e: React.DragEvent, index: number) => void
  onDragOver: (e: React.DragEvent, index: number) => void
  onDragEnd: () => void
  onDrop: (e: React.DragEvent) => void
  onContextMenu: (e: React.MouseEvent, chapter: Chapter) => void
}) {
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(chapter.title)
  const [hovered, setHovered] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editing])

  const handleDoubleClick = () => {
    setEditTitle(chapter.title)
    setEditing(true)
  }

  const handleSave = () => {
    const trimmed = editTitle.trim()
    if (trimmed && trimmed !== chapter.title) {
      onUpdateTitle(chapter.id, trimmed)
    }
    setEditing(false)
  }

  const badge = statusBadge[chapter.status]

  return (
    <div
      className={cn(
        'group flex items-center gap-1.5 px-3 py-2 cursor-pointer transition-all duration-150 border-l-2',
        isActive
          ? 'border-gold bg-gold/10 text-cream'
          : 'border-transparent text-cream/60 hover:bg-wood-700/30 hover:text-cream/80'
      )}
      onClick={onSelect}
      onDoubleClick={handleDoubleClick}
      onContextMenu={(e) => onContextMenu(e, chapter)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      draggable={!editing}
      onDragStart={(e) => onDragStart(e, chapter.order)}
      onDragOver={(e) => onDragOver(e, chapter.order)}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
    >
      <GripVertical className="w-3.5 h-3.5 shrink-0 text-cream/30 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity" />

      {editing ? (
        <input
          ref={inputRef}
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave()
            if (e.key === 'Escape') {
              setEditTitle(chapter.title)
              setEditing(false)
            }
          }}
          className="flex-1 bg-wood-900/80 border border-gold/40 rounded px-2 py-0.5 font-ui text-xs text-cream outline-none"
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <span className="flex-1 font-ui text-sm truncate">{chapter.title}</span>
      )}

      {!editing && (
        <span className={cn('shrink-0 font-ui text-[10px] px-1.5 py-0.5 rounded-full', badge.className)}>
          {badge.label}
        </span>
      )}

      {hovered && !editing && (
        <button
          className="btn-icon shrink-0"
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}

export default function OutlinePanel() {
  const chapters = useProjectStore((s) => s.chapters)
  const activeChapterId = useProjectStore((s) => s.activeChapterId)
  const setActiveChapter = useProjectStore((s) => s.setActiveChapter)
  const createChapter = useProjectStore((s) => s.createChapter)
  const updateChapter = useProjectStore((s) => s.updateChapter)
  const deleteChapter = useProjectStore((s) => s.deleteChapter)
  const reorderChapters = useProjectStore((s) => s.reorderChapters)

  const [adding, setAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; chapter: Chapter } | null>(null)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const addInputRef = useRef<HTMLInputElement>(null)

  const handleAdd = useCallback(async () => {
    const trimmed = newTitle.trim()
    if (!trimmed) return
    await createChapter(trimmed)
    setNewTitle('')
    setAdding(false)
  }, [newTitle, createChapter])

  const handleUpdateTitle = useCallback(
    async (id: string, title: string) => {
      const chapter = chapters.find((c) => c.id === id)
      if (chapter) {
        await updateChapter({ ...chapter, title })
      }
    },
    [chapters, updateChapter]
  )

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteChapter(id)
    },
    [deleteChapter]
  )

  const handleContextMenu = useCallback((e: React.MouseEvent, chapter: Chapter) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, chapter })
  }, [])

  const handleContextAction = useCallback(
    async (action: 'up' | 'down' | 'delete') => {
      if (!contextMenu) return
      const { chapter } = contextMenu
      if (action === 'delete') {
        await deleteChapter(chapter.id)
      } else {
        const idx = chapters.findIndex((c) => c.id === chapter.id)
        if (idx < 0) return
        const targetIdx = action === 'up' ? idx - 1 : idx + 1
        if (targetIdx < 0 || targetIdx >= chapters.length) return
        const reordered = [...chapters]
        ;[reordered[idx], reordered[targetIdx]] = [reordered[targetIdx], reordered[idx]]
        const updated = reordered.map((c, i) => ({ ...c, order: i }))
        await reorderChapters(updated)
      }
      setContextMenu(null)
    },
    [contextMenu, chapters, deleteChapter, reorderChapters]
  )

  useEffect(() => {
    const close = () => setContextMenu(null)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])

  useEffect(() => {
    if (adding && addInputRef.current) {
      addInputRef.current.focus()
    }
  }, [adding])

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDragEnd = () => {
    setDragIndex(null)
  }

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null)
      return
    }
    const reordered = [...chapters]
    const [moved] = reordered.splice(dragIndex, 1)
    reordered.splice(targetIndex, 0, moved)
    const updated = reordered.map((c, i) => ({ ...c, order: i }))
    await reorderChapters(updated)
    setDragIndex(null)
  }

  return (
    <div className="panel flex flex-col flex-1 min-h-0">
      <div className="panel-header shrink-0">
        <BookOpen className="w-4 h-4 text-gold" />
        <span className="flex-1 font-ui text-sm">目录大纲</span>
        <button
          className="btn-icon"
          onClick={() => setAdding(true)}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-1">
        {chapters.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-cream/40 font-ui text-sm px-4 text-center">
            <BookOpen className="w-8 h-8 opacity-30" />
            <span>暂无章节，点击 + 创建</span>
          </div>
        ) : (
          chapters.map((chapter) => (
            <ChapterItem
              key={chapter.id}
              chapter={chapter}
              isActive={chapter.id === activeChapterId}
              onSelect={() => setActiveChapter(chapter.id)}
              onDelete={() => handleDelete(chapter.id)}
              onUpdateTitle={handleUpdateTitle}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
              onDrop={(e) => handleDrop(e, chapter.order)}
              onContextMenu={handleContextMenu}
            />
          ))
        )}
      </div>

      {adding && (
        <div className="px-3 pb-3 pt-1 shrink-0">
          <input
            ref={addInputRef}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onBlur={() => {
              if (!newTitle.trim()) setAdding(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd()
              if (e.key === 'Escape') {
                setNewTitle('')
                setAdding(false)
              }
            }}
            placeholder="输入章节名称..."
            className="input-field text-sm"
          />
        </div>
      )}

      {contextMenu && (
        <div
          className="fixed z-50 bg-wood-800 border border-gold/20 rounded-lg shadow-xl py-1 min-w-[120px]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <button
            className="w-full px-3 py-1.5 text-left font-ui text-sm text-cream/70 hover:bg-wood-700/60 hover:text-cream transition-colors"
            onClick={() => handleContextAction('up')}
          >
            上移
          </button>
          <button
            className="w-full px-3 py-1.5 text-left font-ui text-sm text-cream/70 hover:bg-wood-700/60 hover:text-cream transition-colors"
            onClick={() => handleContextAction('down')}
          >
            下移
          </button>
          <div className="border-t border-gold/10 my-1" />
          <button
            className="w-full px-3 py-1.5 text-left font-ui text-sm text-red-400/80 hover:bg-red-400/10 hover:text-red-400 transition-colors"
            onClick={() => handleContextAction('delete')}
          >
            删除
          </button>
        </div>
      )}
    </div>
  )
}
