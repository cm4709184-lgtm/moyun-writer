import { useState, useRef, useCallback, useEffect } from 'react'
import {
  ChevronRight,
  ChevronLeft,
  Sparkles,
  StopCircle,
  AlertCircle,
  Loader2,
  Copy,
  Plus,
  BookOpen,
  PenLine,
  FileText,
  Rocket,
} from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import { useSettingsStore } from '@/store/settingsStore'
import { generateStream } from '@/services/lmStudio'
import { abortAllGenerations, registerController, unregisterController } from '@/services/generationLock'
import type { ChatMessage, Chapter, Material } from '@/types'
import { cn } from '@/lib/utils'
import AutoWriter from '@/components/AutoWriter'
import PerformanceMonitor from '@/components/PerformanceMonitor'

type AIMode = 'outline' | 'write' | 'refine' | 'auto'

const MODES: { key: AIMode; label: string; icon: typeof BookOpen }[] = [
  { key: 'refine', label: '设定完善', icon: FileText },
  { key: 'outline', label: '大纲生成', icon: BookOpen },
  { key: 'write', label: '章节写作', icon: PenLine },
  { key: 'auto', label: '自动创作', icon: Rocket },
]

function buildContext(
  chapters: Chapter[],
  materials: Material[],
  activeChapter: Chapter | undefined,
  mode: AIMode
): string {
  const parts: string[] = []

  const worldview = materials.filter((m) => m.type === 'worldview')
  const characters = materials.filter((m) => m.type === 'character')
  const notes = materials.filter((m) => m.type === 'note')

  if (worldview.length > 0) {
    parts.push('【世界观设定】')
    worldview.forEach((m) => {
      parts.push(`- ${m.name}：${m.content}`)
    })
  }

  if (characters.length > 0) {
    parts.push('\n【人物设定】')
    characters.forEach((m) => {
      parts.push(`- ${m.name}：${m.content}`)
    })
  }

  if (notes.length > 0) {
    parts.push('\n【创作笔记】')
    notes.forEach((m) => {
      parts.push(`- ${m.name}：${m.content}`)
    })
  }

  if (chapters.length > 0) {
    parts.push('\n【已完成章节完整内容】')
    chapters.forEach((ch) => {
      if (!ch.content || ch.content.trim().length <= 50) return
      if (activeChapter && ch.id === activeChapter.id) return
      parts.push('—— ' + ch.title + ' ——')
      parts.push(ch.content)
    })
  }

  if (mode === 'write' && activeChapter) {
    parts.push('\n【当前章节】')
    parts.push(`标题：${activeChapter.title}`)
    parts.push(`状态：${activeChapter.status}`)
    if (activeChapter.content) {
      parts.push(`已有内容：\n${activeChapter.content}`)
    } else {
      parts.push('(新章节，尚无内容)')
    }
  }

  return parts.join('\n')
}

function getModePrompt(mode: AIMode): string {
  switch (mode) {
    case 'outline':
      return `请根据以上世界观和人物设定，为这部小说生成一份详细的章节大纲。
要求：
1. 每章包含一个明确的标题和3-5句话的内容概述
2. 章节之间要有清晰的因果逻辑和节奏起伏
3. 标明每个章节的核心冲突和高潮点
4. 总章数控制在10-30章之间，根据故事复杂度合理规划
请以下列格式输出：
第一章：标题
概述：...
第二章：标题
概述：...`
    case 'write':
      return `请根据以上设定和大纲，撰写当前章节的正文内容。

【停断规则】
- 只写本章的内容，写完本章后立即停止，在文末标注「【本章完】」。
- 不要续写下一章的任何内容。本章大纲对应的情节结束就结束。
- 严格按照大纲中本章对应的情节节点收笔。

【因果律】
- 人物的每个动作和情绪必须有前文铺垫，禁用"突然""莫名""不知为何"等无铺垫描述。
- 行为逻辑链：前置事件 → 内心反应 → 外化动作。

【写作要求】
1. 严格遵循已有人物性格和世界观设定
2. 单次输出1500-2500字
3. 注重场景描写、人物心理和对话
4. 结尾要有悬念或推动力，但不能越界写入下一章内容
5. 写作风格自然流畅，避免AI味`
    case 'refine':
      return `请根据已有的世界观和人物设定，识别其中不完善或有矛盾的地方，并给出优化建议。
如果发现有缺失的设定（如关键配角、地理环境、势力关系等），请补充完善。
对于每个人物，检查其行为逻辑是否与性格设定一致。
输出格式：先指出现有问题，再给出具体的补充/修改建议。`
  }
}

function getQuickPrompts(mode: AIMode): { label: string; prompt: string }[] {
  switch (mode) {
    case 'outline':
      return [
        { label: '完整大纲', prompt: getModePrompt('outline') },
        { label: '简要大纲', prompt: '请根据设定生成一份简洁的章节列表，每章一行标题即可，不需要概述。' },
        { label: '扩展现有大纲', prompt: '请基于已有的章节大纲，补充更多细节和伏笔设计。' },
      ]
    case 'write':
      return [
        { label: '完成本章', prompt: `请根据大纲中本章的计划内容，完成当前章节的完整写作。写完本章后标注「【本章完】」并停止。严格遵循人物因果律，所有情绪变化必须有前置铺垫。` },
        { label: '延续当前章节', prompt: '请从当前章节已有内容的结尾处，自然流畅地继续写作本章剩余内容。保持一致的文风和节奏。只写本章的内容，不要越界。' },
        { label: '场景描写深化', prompt: '请对当前场景进行更加细腻的环境和氛围描写，注重感官细节。人物心理反应必须建立在当前环境和已经发生事件的基础上。' },
        { label: '人物对话', prompt: '请插入一段自然的人物对话，对话要推进剧情并展现角色性格。角色的每一句台词必须与其身份、情绪和当前处境相符。' },
        { label: '情节推进', prompt: '请设计一个合理的情节推进，引入新的冲突或揭示一个伏笔。确保新情节与已有铺垫的伏笔相呼应，不得凭空出现转折。' },
      ]
    case 'refine':
      return [
        { label: '检查设定一致性', prompt: getModePrompt('refine') },
        { label: '丰富世界观', prompt: '请根据已有世界观，补充更多细节：地理环境、历史背景、势力分布、文化习俗等。' },
        { label: '深化人物', prompt: '请为每个人物补充更多背景故事、性格细节和行为动机，使人物更加立体。' },
        { label: '完善伏笔设计', prompt: '请基于现有大纲和设定，设计一套贯穿全书的伏笔和暗线。' },
      ]
  }
}

export default function AIPanel() {
  const [collapsed, setCollapsed] = useState(false)
  const [mode, setMode] = useState<AIMode>('refine')
  const [prompt, setPrompt] = useState('')
  const [localTemperature, setLocalTemperature] = useState(0.8)
  const [localMaxTokens, setLocalMaxTokens] = useState(2048)
  const [hasCompleted, setHasCompleted] = useState(false)
  const [copied, setCopied] = useState(false)
  const [perfKey, setPerfKey] = useState(0)
  const [reviewStep, setReviewStep] = useState<'idle' | 'reviewing' | 'review_done' | 'polishing' | 'polish_done' | 'done'>('idle')
  const [originalContent, setOriginalContent] = useState('')

  const generation = useProjectStore((s) => s.generation)
  const getActiveChapter = useProjectStore((s) => s.getActiveChapter)
  const updateChapter = useProjectStore((s) => s.updateChapter)
  const createChapter = useProjectStore((s) => s.createChapter)
  const chapters = useProjectStore((s) => s.chapters)
  const materials = useProjectStore((s) => s.materials)
  const startGeneration = useProjectStore((s) => s.startGeneration)
  const appendGenerationChunk = useProjectStore((s) => s.appendGenerationChunk)
  const setGenerationError = useProjectStore((s) => s.setGenerationError)
  const stopGeneration = useProjectStore((s) => s.stopGeneration)
  const settings = useSettingsStore((s) => s.settings)

  const abortControllerRef = useRef<AbortController | null>(null)
  const outputRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return () => { abortAllGenerations() }
  }, [])

  const chapter = getActiveChapter()
  const wordCount = chapter?.content.trim()
    ? chapter.content.trim().split(/\s+/).length
    : 0

  const contextText = buildContext(chapters, materials, chapter, mode)

  const handleResetPerf = useCallback(function () {
    setPerfKey(function (k) { return k + 1 })
  }, [])

  const handleGenerate = useCallback(() => {
    const finalPrompt = prompt.trim() || getModePrompt(mode)
    if (!finalPrompt) return

    setHasCompleted(false)
    setCopied(false)
    setReviewStep('idle')
    setOriginalContent('')

    const messages: ChatMessage[] = []

    if (contextText.trim()) {
      messages.push({
        role: 'user',
        content: `以下是本项目的小说创作设定和上下文信息，请仔细阅读理解：\n\n${contextText}`,
      })
    }

    messages.push({ role: 'user', content: finalPrompt })

    const abortController = new AbortController()
    abortAllGenerations()
    registerController(abortController) // 注册新的控制器
    abortControllerRef.current = abortController
    startGeneration(abortController)

    const mergedSettings = {
      ...settings,
      temperature: localTemperature,
      maxTokens: localMaxTokens,
    }

    generateStream(
      mergedSettings,
      messages,
      (chunk) => {
        appendGenerationChunk(chunk)
        if (outputRef.current) {
          outputRef.current.scrollTop = outputRef.current.scrollHeight
        }
      },
      () => {
        unregisterController(abortController) // 完成时取消注册
        setHasCompleted(true)
      },
      (error) => {
        unregisterController(abortController) // 出错时也取消注册
        setGenerationError(error)
      },
      abortController
    )
  }, [
    contextText,
    prompt,
    mode,
    settings,
    localTemperature,
    localMaxTokens,
    startGeneration,
    appendGenerationChunk,
    setGenerationError,
  ])

  const handleStop = () => {
    abortControllerRef.current?.abort()
    stopGeneration()
    setHasCompleted(true)
  }

  const handleInsert = () => {
    if (!chapter || !generation.streamContent) return
    var content = generation.streamContent.replace(/【本章完】[\s\S]*$/, '').trim() || generation.streamContent
    updateChapter({
      ...chapter,
      content: chapter.content
        ? chapter.content + '\n\n' + content
        : content,
      status: 'completed',
      updatedAt: Date.now(),
    })
    setReviewStep('done')
  }

  var handleReviewWrite = function () {
    if (!generation.streamContent) return
    var content = generation.streamContent.replace(/【本章完】[\s\S]*$/, '').trim() || generation.streamContent
    setOriginalContent(content)
    setReviewStep('reviewing')
    setHasCompleted(false)

    var ac = new AbortController()
    abortAllGenerations()
    registerController(ac)
    abortControllerRef.current = ac
    startGeneration(ac)

    generateStream(
      { ...settings, temperature: 0.3, maxTokens: 1024 },
      [{ role: 'user', content: '作为严格的首席叙事审查官，审查以下章节：\n1. 是否有"突然""莫名""不知为何"等无铺垫描述\n2. 人物行为是否符合性格设定\n3. 剧情逻辑是否连贯\n4. 第一章是否有充足的环境和氛围铺垫\n\n审查后给出：\n【审查结论】通过/需修改\n【具体问题】\n\n章节：\n' + content }],
      function (chunk) {
        appendGenerationChunk(chunk)
        if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight
      },
      function () {
         unregisterController(ac)
         setHasCompleted(true)
         setReviewStep('review_done')
       },
      function (err) {
        unregisterController(ac)
        setGenerationError(err)
        setReviewStep('idle')
        setHasCompleted(true)
      },
      ac
    )
  }

  var handlePolishWrite = function () {
    if (!originalContent) return
    setReviewStep('polishing')
    setHasCompleted(false)

    var reviewText = generation.streamContent
    var wc = settings.wordCountTarget || 1200
    var wcMin = Math.floor(wc * 0.8)
    var wcMax = Math.floor(wc * 1.2)

    var ac = new AbortController()
    abortAllGenerations()
    registerController(ac)
    abortControllerRef.current = ac
    startGeneration(ac)

    generateStream(
      { ...settings, temperature: 0.5, maxTokens: localMaxTokens },
      [{ role: 'user', content: '根据审查意见修改章节。修正所有问题，消除无铺垫描述，保持故事框架。修改后标注「【本章完】」。\n【字数命令】正文必须在' + wcMin + '到' + wcMax + '字之间。\n\n【审查】\n' + reviewText + '\n\n【原文】\n' + originalContent + '\n\n修改后的完整章节：' }],
      function (chunk) {
        appendGenerationChunk(chunk)
        if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight
      },
      function () {
        unregisterController(ac)
        setHasCompleted(true)
        setReviewStep('polish_done')
      },
      function (err) {
        unregisterController(ac)
        setGenerationError(err)
        setReviewStep('idle')
        setHasCompleted(true)
      },
      ac
    )
  }

  const handleParseOutline = async () => {
    if (!generation.streamContent) return
    const lines = generation.streamContent.split('\n').filter((l) => {
      const t = l.trim()
      return t && (t.startsWith('第') || /^[一二三四五六七八九十百]+[、，。]/.test(t)) && t.includes('章')
    })

    if (lines.length === 0) {
      const titleMatch = generation.streamContent.match(/第[一二三四五六七八九十百\d]+章[：:\s]*[^\n]{1,30}/g)
      if (titleMatch) {
        for (const title of titleMatch) {
          await createChapter(title.trim())
        }
      }
      return
    }

    for (const line of lines) {
      const cleaned = line
        .replace(/^[\d一二三四五六七八九十百]+[、，。\s]*/, '')
        .replace(/[：:]/g, '：')
        .trim()
      if (cleaned) {
        await createChapter(cleaned)
      }
    }
  }

  const handleCopy = async () => {
    if (!generation.streamContent) return
    try {
      await navigator.clipboard.writeText(generation.streamContent)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
    }
  }

  const handleQuickPrompt = (promptText: string) => {
    setPrompt(promptText)
  }

  const handleModeChange = (newMode: AIMode) => {
    abortAllGenerations()
    setMode(newMode)
    setPrompt('')
    setHasCompleted(false)
    setReviewStep('idle')
    setOriginalContent('')
  }

  const toggle = () => {
    setCollapsed((prev) => !prev)
  }

  const modeInfo = MODES.find((m) => m.key === mode)!
  const quickPrompts = getQuickPrompts(mode)

  if (collapsed) {
    return (
      <div className="flex flex-row-reverse items-start">
        <button
          onClick={toggle}
          className="btn-icon rounded-l-lg rounded-r-none border border-gold/10 border-r-0 bg-wood-800/60 h-10 w-10 flex items-center justify-center"
          title="展开AI面板"
        >
          <ChevronLeft size={18} />
        </button>
        <div
          className="flex items-center justify-center bg-wood-800/60 border border-gold/10 rounded-l-lg px-1.5 py-3 cursor-pointer hover:bg-wood-700/60 transition-colors"
          style={{ writingMode: 'vertical-rl' }}
          onClick={toggle}
        >
          <span className="font-ui text-xs text-cream/50 tracking-widest select-none">AI辅助</span>
        </div>
      </div>
    )
  }

  if (mode === 'auto') {
    return (
      <div className="flex flex-col w-[520px] shrink-0 h-full border-l border-gold/10 bg-wood-800/60 animate-slide-up">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gold/10">
          <h3 className="font-ui font-medium text-cream/80 text-sm flex items-center gap-2">
            <Rocket size={16} className="text-gold" />
            自动创作
          </h3>
          <div className="flex items-center gap-1">
            {MODES.filter((m) => m.key !== 'auto').map((m) => (
              <button key={m.key} className="btn-icon" onClick={() => handleModeChange(m.key)} title={m.label}>
                <m.icon size={14} />
              </button>
            ))}
            <button onClick={toggle} className="btn-icon" title="收起面板">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <AutoWriter />
      </div>
    )
  }

  return (
    <div className="flex flex-col w-80 h-full border-l border-gold/10 bg-wood-800/60 animate-slide-up">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gold/10">
        <h3 className="font-ui font-medium text-cream/80 text-sm flex items-center gap-2">
          <Sparkles size={16} className="text-gold" />
          AI 写作辅助
        </h3>
        <button onClick={toggle} className="btn-icon" title="收起面板">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="flex shrink-0 border-b border-gold/10">
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => handleModeChange(m.key)}
            className={cn(
              'flex-1 flex items-center justify-center gap-1 py-2.5 font-ui text-xs transition-all duration-150 border-b-2',
              mode === m.key
                ? 'border-gold text-gold-light'
                : 'border-transparent text-cream/40 hover:text-cream/60'
            )}
          >
            <m.icon size={12} />
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="px-4 py-3 border-b border-gold/5 space-y-1">
          {chapter && mode === 'write' ? (
            <>
              <p className="font-ui text-xs text-cream/40">当前章节</p>
              <p className="font-body text-sm text-cream/70 truncate">{chapter.title}</p>
              <p className="font-ui text-xs text-cream/30">字数: {wordCount.toLocaleString()}</p>
            </>
          ) : (
            <p className="font-ui text-xs text-cream/40">
              <modeInfo.icon size={12} className="inline mr-1 text-gold" />
              {modeInfo.label}模式
              {!chapter && mode === 'write' && (
                <span className="text-amber-400 ml-1">⚠ 未选择章节</span>
              )}
            </p>
          )}
        </div>

        {contextText && (
          <details className="px-4 py-2 border-b border-gold/5">
            <summary className="font-ui text-xs text-cream/30 cursor-pointer hover:text-cream/50 select-none">
              📋 AI将读取以下设定（{contextText.length}字）
            </summary>
            <pre className="mt-2 font-ui text-[10px] text-cream/40 whitespace-pre-wrap max-h-24 overflow-y-auto leading-relaxed">
              {contextText}
            </pre>
          </details>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          <div className="space-y-2">
            <label className="font-ui text-xs text-cream/40">写作指令</label>
            <textarea
              className="input-field-resize font-ui text-sm"
              rows={3}
              placeholder={
                mode === 'outline'
                  ? '描述你想要的章节数量和结构，或留空使用默认大纲指令...'
                  : mode === 'write'
                    ? '输入具体的写作要求，或留空使用默认写作指令...'
                    : '描述你希望完善的设定方面，或留空使用默认分析指令...'
              }
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((qp) => (
              <button
                key={qp.label}
                className="font-ui text-xs px-2.5 py-1 rounded-md bg-wood-700/40 text-cream/50 border border-gold/10 hover:text-cream/80 hover:border-gold/30 hover:bg-wood-700/60 transition-all"
                onClick={() => handleQuickPrompt(qp.prompt)}
              >
                {qp.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-ui text-xs text-cream/40">创造性</label>
                <span className="font-ui text-xs text-gold-light">{localTemperature.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={localTemperature}
                onChange={(e) => setLocalTemperature(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-wood-700 rounded-full appearance-none cursor-pointer accent-gold"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-ui text-xs text-cream/40">长度</label>
                <span className="font-ui text-xs text-gold-light">{localMaxTokens}</span>
              </div>
              <input
                type="range"
                min="256"
                max="8192"
                step="256"
                value={localMaxTokens}
                onChange={(e) => setLocalMaxTokens(parseInt(e.target.value))}
                className="w-full h-1.5 bg-wood-700 rounded-full appearance-none cursor-pointer accent-gold"
              />
            </div>
          </div>

          {!generation.isGenerating && (
            <button
              className="btn-primary w-full flex items-center justify-center gap-2"
              disabled={mode === 'write' && !chapter}
              onClick={handleGenerate}
            >
              <Sparkles size={16} />
              {mode === 'outline' ? '生成大纲' : mode === 'write' ? '生成正文' : '分析设定'}
            </button>
          )}

          {generation.isGenerating && (
            <button
              className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 font-ui font-medium hover:bg-red-500/30 transition-colors"
              onClick={handleStop}
            >
              <StopCircle size={16} />
              停止
            </button>
          )}

          {(generation.isGenerating || generation.streamContent) && (
            <div key={perfKey}>
              <PerformanceMonitor
                streamContent={generation.streamContent}
                isGenerating={generation.isGenerating}
                onReset={handleResetPerf}
              />
              <div className="panel p-3 space-y-2 min-h-[120px] max-h-[360px] overflow-y-auto" ref={outputRef}>
              {generation.isGenerating && (
                <div className="flex items-center gap-1.5 text-cream/40 font-ui text-xs">
                  <Loader2 size={14} className="animate-spin" />
                  <span>AI 正在创作</span>
                  <span className="flex gap-0.5 ml-1">
                    <span className="w-1 h-1 rounded-full bg-gold animate-pulse-soft" />
                    <span className="w-1 h-1 rounded-full bg-gold animate-pulse-soft" style={{ animationDelay: '0.3s' }} />
                    <span className="w-1 h-1 rounded-full bg-gold animate-pulse-soft" style={{ animationDelay: '0.6s' }} />
                  </span>
                </div>
              )}
              {generation.streamContent && (
                <div className="font-body text-sm text-cream/80 leading-relaxed whitespace-pre-wrap">
                  {generation.streamContent}
                </div>
              )}
            </div>
            </div>
          )}

          {hasCompleted && generation.streamContent && (
            <div className="space-y-1.5">
              {mode === 'write' && chapter && reviewStep === 'idle' && (
                <>
                  <button className="btn-secondary w-full flex items-center justify-center gap-1.5 text-xs py-2" onClick={handleReviewWrite}>
                    <Sparkles size={14} />
                    AI 审查本章
                  </button>
                  <button className="btn-ghost w-full flex items-center justify-center gap-1.5 text-xs py-2" onClick={handleInsert}>
                    <Plus size={14} />
                    直接插入到「{chapter.title}」
                  </button>
                </>
              )}
              {mode === 'write' && chapter && reviewStep === 'review_done' && (
                <>
                  <div className="font-ui text-[10px] text-cream/40 text-center py-1">审查完毕，可选择润色或直接插入</div>
                  <button className="btn-secondary w-full flex items-center justify-center gap-1.5 text-xs py-2" onClick={handlePolishWrite}>
                    <Sparkles size={14} />
                    按审查意见润色
                  </button>
                  <button className="btn-ghost w-full flex items-center justify-center gap-1.5 text-xs py-2" onClick={handleInsert}>
                    <Plus size={14} />
                    直接插入到「{chapter.title}」
                  </button>
                </>
              )}
              {mode === 'write' && chapter && reviewStep === 'polishing' && (
                <>
                  <div className="flex items-center gap-1.5 text-cream/40 font-ui text-xs p-2">
                    <Loader2 size={14} className="animate-spin" />
                    <span>审查完成，正在润色...</span>
                  </div>
                  <div className="font-ui text-[10px] text-cream/30 text-center">审查发现问题，AI 正在自动修正</div>
                </>
              )}
              {mode === 'write' && chapter && reviewStep === 'polish_done' && (
                <>
                  <button className="btn-secondary w-full flex items-center justify-center gap-1.5 text-xs py-2" onClick={handleInsert}>
                    <Plus size={14} />
                    插入润色后内容到「{chapter.title}」
                  </button>
                  <button className="btn-ghost w-full flex items-center justify-center gap-1.5 text-xs py-2" onClick={handleCopy}>
                    {copied ? <span className="text-green-400">已复制</span> : <><Copy size={14} />复制到剪贴板</>}
                  </button>
                </>
              )}
              {mode === 'write' && chapter && reviewStep === 'done' && (
                <div className="text-center font-ui text-xs text-emerald-400 py-1">已插入到章节 ✓</div>
              )}
              {mode === 'outline' && (
                <button className="btn-secondary w-full flex items-center justify-center gap-1.5 text-xs py-2" onClick={handleParseOutline}>
                  <BookOpen size={14} />
                  解析大纲并创建章节
                </button>
              )}
              {mode !== 'write' && (
                <button className="btn-ghost w-full flex items-center justify-center gap-1.5 text-xs" onClick={handleCopy}>
                  {copied ? <span className="text-green-400">已复制</span> : <><Copy size={14} />复制到剪贴板</>}
                </button>
              )}
            </div>
          )}

          {generation.error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
              <AlertCircle size={16} className="text-red-400 mt-0.5 shrink-0" />
              <p className="font-ui text-xs text-red-400">{generation.error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
