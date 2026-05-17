import { useState, useRef, useEffect, useCallback } from 'react'
import { Plus, Globe, Users, StickyNote, Trash2, Pencil, Check, X } from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import type { Material } from '@/types'
import { cn } from '@/lib/utils'

type MaterialTab = Material['type']

const tabs: { key: MaterialTab; label: string; icon: typeof Globe }[] = [
  { key: 'worldview', label: '世界观', icon: Globe },
  { key: 'character', label: '人物', icon: Users },
  { key: 'note', label: '笔记', icon: StickyNote },
]

function MaterialCard({
  material,
  onEdit,
  onDelete,
}: {
  material: Material
  onEdit: (material: Material) => void
  onDelete: (id: string) => void
}) {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      className="card cursor-pointer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => onEdit(material)}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-ui font-medium text-cream text-sm truncate flex-1">{material.name}</h4>
        {hovered && (
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              className="btn-icon"
              onClick={(e) => {
                e.stopPropagation()
                onEdit(material)
              }}
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              className="btn-icon"
              onClick={(e) => {
                e.stopPropagation()
                onDelete(material.id)
              }}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
      {material.content && (
        <p className="mt-1.5 font-body text-xs text-cream/50 line-clamp-2 leading-relaxed">
          {material.content}
        </p>
      )}
      {!material.content && (
        <p className="mt-1.5 font-ui text-xs text-cream/30 italic">暂无内容</p>
      )}
    </div>
  )
}

function MaterialEditor({
  material,
  onSave,
  onCancel,
}: {
  material: Material
  onSave: (material: Material) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(material.name)
  const [content, setContent] = useState(material.content)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    nameRef.current?.focus()
    nameRef.current?.select()
  }, [])

  const handleSave = () => {
    const trimmedName = name.trim()
    if (!trimmedName) return
    onSave({ ...material, name: trimmedName, content })
  }

  return (
    <div className="card border-gold/30">
      <input
        ref={nameRef}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSave()
          if (e.key === 'Escape') onCancel()
        }}
        placeholder="素材名称"
        className="w-full bg-wood-900/60 border border-gold/20 rounded-lg px-3 py-2 font-ui text-sm text-cream placeholder-cream/30 outline-none focus:border-gold/50"
      />
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="请输入内容..."
        className="input-field-resize mt-2 font-body text-sm text-cream/80 leading-relaxed"
        rows={5}
      />
      <div className="flex items-center justify-end gap-2 mt-3">
        <button className="btn-ghost text-xs" onClick={onCancel}>
          <X className="w-3.5 h-3.5" />
          <span className="ml-1">取消</span>
        </button>
        <button className="btn-primary text-xs" onClick={handleSave}>
          <Check className="w-3.5 h-3.5" />
          <span className="ml-1">保存</span>
        </button>
      </div>
    </div>
  )
}

export default function MaterialPanel() {
  const materials = useProjectStore((s) => s.materials)
  const createMaterial = useProjectStore((s) => s.createMaterial)
  const updateMaterial = useProjectStore((s) => s.updateMaterial)
  const deleteMaterial = useProjectStore((s) => s.deleteMaterial)

  const [activeTab, setActiveTab] = useState<MaterialTab>('worldview')
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const addInputRef = useRef<HTMLInputElement>(null)

  const filteredMaterials = materials.filter((m) => m.type === activeTab)
  const activeTabInfo = tabs.find((t) => t.key === activeTab)!

  useEffect(() => {
    if (adding && addInputRef.current) {
      addInputRef.current.focus()
    }
  }, [adding])

  const handleAdd = useCallback(async () => {
    const trimmed = newName.trim()
    if (!trimmed) return
    await createMaterial(activeTab, trimmed)
    setNewName('')
    setAdding(false)
  }, [newName, activeTab, createMaterial])

  const handleSave = useCallback(
    async (material: Material) => {
      await updateMaterial(material)
      setEditingId(null)
    },
    [updateMaterial]
  )

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteMaterial(id)
    },
    [deleteMaterial]
  )

  return (
    <div className="panel flex flex-col flex-1 min-h-0">
      <div className="panel-header shrink-0">
        <activeTabInfo.icon className="w-4 h-4 text-gold" />
        <span className="flex-1 font-ui text-sm">{activeTabInfo.label}</span>
        <button className="btn-icon" onClick={() => setAdding(true)}>
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="flex shrink-0 border-b border-gold/10">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key)
              setEditingId(null)
              setAdding(false)
            }}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 py-2.5 font-ui text-xs transition-all duration-150 border-b-2',
              activeTab === tab.key
                ? 'border-gold text-gold-light'
                : 'border-transparent text-cream/40 hover:text-cream/60'
            )}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filteredMaterials.length === 0 && !adding ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-cream/40 font-ui text-sm text-center">
            <activeTabInfo.icon className="w-8 h-8 opacity-30" />
            <span>暂无{activeTabInfo.label}素材</span>
            <button className="btn-ghost text-xs" onClick={() => setAdding(true)}>
              <Plus className="w-3.5 h-3.5" />
              <span className="ml-1">添加素材</span>
            </button>
          </div>
        ) : (
          filteredMaterials.map((material) =>
            editingId === material.id ? (
              <MaterialEditor
                key={material.id}
                material={material}
                onSave={handleSave}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <MaterialCard
                key={material.id}
                material={material}
                onEdit={(m) => setEditingId(m.id)}
                onDelete={handleDelete}
              />
            )
          )
        )}

        {adding && (
          <div className="flex items-center gap-2">
            <input
              ref={addInputRef}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={() => {
                if (!newName.trim()) setAdding(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAdd()
                if (e.key === 'Escape') {
                  setNewName('')
                  setAdding(false)
                }
              }}
              placeholder="输入素材名称..."
              className="input-field text-sm flex-1"
            />
            <button className="btn-icon text-gold" onClick={handleAdd}>
              <Check className="w-4 h-4" />
            </button>
            <button
              className="btn-icon"
              onClick={() => {
                setNewName('')
                setAdding(false)
              }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
