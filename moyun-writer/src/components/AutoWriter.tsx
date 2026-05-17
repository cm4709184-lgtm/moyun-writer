import { useState, useRef, useCallback, useEffect } from 'react'
import {
  Sparkles, Rocket, CheckCircle, AlertCircle,
  Loader2, StopCircle, ChevronRight, Play, RefreshCw, History,
} from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import { useSettingsStore } from '@/store/settingsStore'
import { generateStream } from '@/services/lmStudio'
import { saveAutoWriterSession, loadAutoWriterSession, deleteAutoWriterSession } from '@/db'
import { abortAllGenerations, registerController, unregisterController } from '@/services/generationLock'
import type { ChatMessage } from '@/types'
import { cn } from '@/lib/utils'
import PerformanceMonitor from '@/components/PerformanceMonitor'

type Step = 'loading' | 'choice' | 'idea' | 'inferring' | 'review' | 'writing' | 'reviewing_ch' | 'polishing' | 'confirming' | 'paused' | 'done'

interface InferredSettings {
  genre: string
  worldview: string
  characters: string
  chapters: string
}

const EMPTY_INFERRED: InferredSettings = { genre: '', worldview: '', characters: '', chapters: '' }

function cleanChapterText(text: string): string {
  var afterEnd = text.replace(/【本章完】[\s\S]*$/, '').trim()
  if (afterEnd.length < 50) return afterEnd

  var lastPunct = Math.max(afterEnd.lastIndexOf('。'), afterEnd.lastIndexOf('"'), afterEnd.lastIndexOf('）'), afterEnd.lastIndexOf('！'), afterEnd.lastIndexOf('？'))
  if (lastPunct > afterEnd.length * 0.85 && lastPunct < afterEnd.length - 1) {
    afterEnd = afterEnd.slice(0, lastPunct + 1).trim()
  }

  return afterEnd
}

function formatOutlineText(chsText: string): string {
  var lines = chsText.split('\n').filter(function (l) { return l.trim() })
  var result: string[] = []
  result.push('【章节大纲】')
  result.push('')
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim()
    if (line) result.push(line)
  }
  return result.join('\n')
}

function cleanChapterTitle(raw: string): string {
  var t = raw
    // 移除前缀"第X章："
    .replace(/^第[一二三四五六七八九十百\d]+章[：:\s]*/, '')
    // 截断到" - "或"－"，移除概述内容
    .replace(/[\s]*[-－—][\s]*[\s\S]*$/, '')
    // 截断到任何标点分隔符
    .replace(/[：:；;，,。.].*$/, '')
    .trim()

  if (!t || t.length > 15) return ''
  if (/设定已就绪|指示|指令|注意|提示|规则|要求/.test(t)) return ''

  return t
}

function extractChapterTitles(chsText: string): string[] {
  var clean = chsText
    .replace(/---[\s\S]*$/, '')
    .replace(/\*\*.*?(?:设定已就绪|下一步|指示|指令).*\*\*[\s\S]*$/i, '')
    .replace(/(?:设定已就绪|请指示|接下来|下面).*/g, '')
    .trim()

  var matches: string[] = clean.match(/第[一二三四五六七八九十百\d]+章[：:\s]*[^\n]{1,30}/g) || []

  return matches
    .map(function (raw) { return cleanChapterTitle(raw) })
    .filter(function (t) { return t !== '' })
}

export default function AutoWriter() {
  const [step, setStep] = useState<Step>('loading')
  const [idea, setIdea] = useState('')
  const [chapterCount, setChapterCount] = useState(12)
  const [inferred, setInferred] = useState<InferredSettings>(EMPTY_INFERRED)
  const [output, setOutput] = useState('')
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [isGenerating, setIsGenerating] = useState(false)
  const [pendingContent, setPendingContent] = useState('')
  const [pendingChapter, setPendingChapter] = useState<any>(null)
  const [pendingStep2, setPendingStep2] = useState('')
  const [perfKey, setPerfKey] = useState(0)

  const chapters = useProjectStore((s) => s.chapters)
  const loadChapters = useProjectStore((s) => s.loadChapters)
  const activeProjectId = useProjectStore((s) => s.activeProjectId)
  const settings = useSettingsStore((s) => s.settings)

  const [localWcTarget, setLocalWcTarget] = useState(settings.wordCountTarget || 1200)

  const abortRef = useRef<AbortController | null>(null)
  const outputRef = useRef<HTMLDivElement>(null)
  const chIndexRef = useRef(0)
  const inferredRef = useRef<InferredSettings>(inferred)
  const stepRef = useRef<Step>(step)
  const progressRef = useRef(progress)
  const ideaRef = useRef(idea)
  const chapterCountRef = useRef(chapterCount)
  const mountedRef = useRef(true)
  const sessionTimerRef = useRef<number>(0)
  const reviewChapterRef = useRef<any>(null)
  inferredRef.current = inferred
  stepRef.current = step
  progressRef.current = progress
  ideaRef.current = idea
  chapterCountRef.current = chapterCount

  // 组件挂载时中止所有残留推理
  useEffect(function () {
    mountedRef.current = true
    abortAllGenerations()
    return function () {
      mountedRef.current = false
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current)
      abortAllGenerations()
    }
  }, [])

  // 定期保存进度（每秒）
  useEffect(function () {
    if (sessionTimerRef.current) clearInterval(sessionTimerRef.current)
    sessionTimerRef.current = window.setInterval(function () {
      if (!mountedRef.current) return
      var st = stepRef.current
      if (st === 'loading' || st === 'idea' || st === 'done') return
      if (!activeProjectId) return
      saveAutoWriterSession({
        projectId: activeProjectId,
        step: st,
        idea: ideaRef.current,
        chapterCount: chapterCountRef.current,
        inferred: inferredRef.current,
        chIndex: chIndexRef.current,
        progress: progressRef.current,
        savedAt: Date.now(),
      })
    }, 1000)

    return function () { if (sessionTimerRef.current) clearInterval(sessionTimerRef.current) }
  }, [activeProjectId])

  const persist = useCallback(function () {
    if (!activeProjectId) return
    var st = stepRef.current
    if (st === 'loading' || st === 'idea' || st === 'done') return
    saveAutoWriterSession({
      projectId: activeProjectId,
      step: st,
      idea: ideaRef.current,
      chapterCount: chapterCountRef.current,
      inferred: inferredRef.current,
      chIndex: chIndexRef.current,
      progress: progressRef.current,
      savedAt: Date.now(),
    })
  }, [activeProjectId])

  // 加载会话 + 自动恢复
  useEffect(function () {
    if (!activeProjectId) { setStep('idea'); return }
    setStep('loading')
    abortAllGenerations()
    loadAutoWriterSession(activeProjectId).then(function (s) {
      if (!mountedRef.current) return
      if (s) {
        setIdea(s.idea)
        setChapterCount(s.chapterCount)
        setInferred(s.inferred)
        setProgress(s.progress)
        chIndexRef.current = s.chIndex
        // 如果之前是写作中/暂停，直接恢复写作
        if (s.step === 'paused' || s.step === 'writing' || s.step === 'reviewing_ch' || s.step === 'polishing') {
          setStep('choice')
        } else {
          setStep('choice')
        }
      } else {
        setStep('idea')
      }
    })
  }, [activeProjectId])

  var updateWcTarget = function (v: number) {
    setLocalWcTarget(v)
    useSettingsStore.getState().updateSettings({ wordCountTarget: v })
  }

  var doGenerate = useCallback(function (messages: ChatMessage[], onDone: (text: string) => void) {
    if (!mountedRef.current) return
    setIsGenerating(true)
    setOutput('')
    abortAllGenerations()
    var ac = new AbortController()
    registerController(ac)
    abortRef.current = ac
    var fullText = ''

    generateStream(
      { ...settings, temperature: 0.7, maxTokens: 4096 },
      messages,
      function (chunk) { if (!mountedRef.current) return; fullText += chunk; setOutput(fullText); if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight },
      function () { unregisterController(ac); if (!mountedRef.current) return; setIsGenerating(false); onDone(fullText) },
      function (err) { unregisterController(ac); if (!mountedRef.current) return; setIsGenerating(false); setOutput('生成失败: ' + err) },
      ac
    )
  }, [settings])

  var handleInfer = function () {
    if (!idea.trim() || !chapterCount) return
    setStep('inferring')
    doGenerate([{ role: 'user', content: '你是一个专业的小说架构师。请根据以下想法，为一部' + chapterCount + '章的小说生成完整设定。\n\n【用户想法】\n' + idea + '\n\n请严格按照以下格式输出（每个字段必须用【】包裹，内容在下一行）：\n\n【类型】\n（小说类型，如玄幻/都市/科幻等，一行）\n\n【世界观】\n（完整的世界观设定，包括时代背景、地理环境、势力分布、修炼体系、文化习俗等，50-200字）\n\n【人物设定】\n（主要人物，每人一行，格式：角色名-身份-性格特征-核心动机，至少3个角色）\n\n【章节大纲】\n（共' + chapterCount + '章。**每章必须严格按以下两行格式**：\n第一行：第X章：标题（只写标题文本，不包含概述）\n第二行：概述：情节概述（包含该章核心冲突、推进内容）\n\n示例：\n第1章：初入异世\n概述：主角意外穿越到陌生世界，在探索过程中发现了自身的特殊能力，为后续冒险埋下伏笔。\n\n请按上述两行格式写出全部' + chapterCount + '章的大纲。' }],
      function (text) {
        var genre = (text.match(/【类型】\s*\n([\s\S]*?)(?=【世界观】)/) || ['', ''])[1].trim()
        var worldview = (text.match(/【世界观】\s*\n([\s\S]*?)(?=【人物设定】)/) || ['', ''])[1].trim()
        var characters = (text.match(/【人物设定】\s*\n([\s\S]*?)(?=【章节大纲】)/) || ['', ''])[1].trim()
        var chs = (text.match(/【章节大纲】\s*\n([\s\S]*?)$/) || ['', ''])[1].trim()
        setInferred({ genre: genre || text.slice(0, 100), worldview: worldview, characters: characters, chapters: chs })
        setStep('review')
        persist()
      })
  }

  var handleApplySettings = function () { applyAndWrite() }

  var applyAndWrite = async function () {
    var inf = inferredRef.current
    var store = useProjectStore.getState()
    var existMats = store.materials
    var existWorldview = existMats.some(function (m) { return m.type === 'worldview' && m.name === '世界观设定' })
    var existChars = existMats.some(function (m) { return m.type === 'character' })

    if (!existWorldview && inf.worldview) {
      await createMaterialInternal('worldview', '世界观设定', inf.worldview)
    }
    if (!existChars && inf.characters) {
      var charLines = inf.characters.split('\n').filter(function (l) { return l.trim() })
      for (var i = 0; i < charLines.length; i++) {
        var line = charLines[i]
        var colonIdx = line.indexOf('-')
        if (colonIdx > 0) {
          await createMaterialInternal('character', line.slice(0, colonIdx).trim(), line.slice(colonIdx + 1).trim())
        } else if (line.trim()) {
          await createMaterialInternal('character', line.trim().slice(0, 30), line.trim())
        }
      }
    }

    var existOutlineNote = existMats.some(function (m) { return m.type === 'note' && m.name === '章节大纲' })
    if (!existOutlineNote && inf.chapters) {
      var outlineContent = formatOutlineText(inf.chapters)
      await createMaterialInternal('note', '章节大纲', outlineContent)
    }

    var existChs = store.chapters
    if (existChs.length === 0) {
      var titleMatches = extractChapterTitles(inf.chapters)
      for (var j = 0; j < titleMatches.length; j++) {
        var title = cleanChapterTitle(titleMatches[j])
        if (title) await store.createChapter(title)
      }
    }

    await loadChapters(activeProjectId!)
    var allChs = useProjectStore.getState().chapters
    var writtenCount = allChs.filter(function (ch) { return ch.content && ch.content.trim().length > 50 }).length
    chIndexRef.current = writtenCount
    setProgress({ current: writtenCount, total: allChs.length })
    persist()
    startAutoWrite()
  }

  var createMaterialInternal = async function (type: 'worldview' | 'character' | 'note', name: string, content: string) {
    var store = useProjectStore.getState()
    if (!store.activeProjectId) return
    await store.createMaterial(type, name, content)
  }

  var handleResume = function () {
    abortAllGenerations()
    setStep('writing')
    startAutoWrite()
  }

  var startAutoWrite = function () { setStep('writing'); persist(); writeNextChapter() }

  var writeNextChapter = useCallback(function () {
    if (!mountedRef.current) return
    var chs = useProjectStore.getState().chapters

    while (chIndexRef.current < chs.length) {
      var c = chs[chIndexRef.current]
      if (c.content && c.content.trim().length > 50) { chIndexRef.current++; continue }
      break
    }

    if (chIndexRef.current >= chs.length) {
      deleteAutoWriterSession(activeProjectId!)
      setStep('done')
      return
    }

    setProgress({ current: chIndexRef.current, total: chs.length })
    setStep('writing')
    persist()

    var chapter = chs[chIndexRef.current]
    var materials = useProjectStore.getState().materials
    var wc = settings.wordCountTarget || 1200
    var wcMin = Math.floor(wc * 0.8)
    var wcMax = Math.floor(wc * 1.2)

    var ctxParts: string[] = []

    var outlineNote = materials.find(function (m) { return m.type === 'note' && m.name === '章节大纲' })
    if (outlineNote) {
      ctxParts.push('【项目大纲】')
      ctxParts.push(outlineNote.content)
    }

    var worldview = materials.filter(function (m) { return m.type === 'worldview' })
    if (worldview.length) {
      ctxParts.push('【世界观设定】')
      worldview.forEach(function (m) { ctxParts.push(m.content) })
    }

    var characters = materials.filter(function (m) { return m.type === 'character' })
    if (characters.length) {
      ctxParts.push('【人物设定】')
      characters.forEach(function (m) { ctxParts.push(m.name + ': ' + m.content) })
    }

    var prevChapters = chs.slice(0, chIndexRef.current).filter(function (ch) { return ch.content && ch.content.trim().length > 50 })
    if (prevChapters.length) {
      ctxParts.push('【已完成章节完整内容】')
      prevChapters.forEach(function (ch) {
        var chContent = ch.content || ''
        ctxParts.push('—— ' + ch.title + ' ——')
        ctxParts.push(chContent)
      })
    }

    var outlinePreview = chs.map(function (ch) {
      var marker = ch.id === chapter.id ? ' ← 当前要写的章节' : ''
      var done = (ch.content && ch.content.trim().length > 50) ? ' [已完成]' : ''
      return ch.title + marker + done
    }).join('\n')

    var messages: ChatMessage[] = []
    if (ctxParts.length) { messages.push({ role: 'user', content: '以下是本项目的完整参考信息（大纲/设定/已完成章节），请仔细阅读后再进行创作：\n\n' + ctxParts.join('\n\n') }) }
    messages.push({ role: 'user', content: '【写作任务】\n\n全本章节列表：\n' + outlinePreview + '\n\n现在请只撰写「' + chapter.title + '」这一章的正文内容。\n\n严格遵循以下要求：\n1. 只写本章，不要写下一章或其他章节的内容\n2. 本章完成后，在末尾单独一行标注「【本章完】」\n3. 【字数命令】这是硬性约束：本章正文必须在' + wcMin + '字到' + wcMax + '字之间，不允许超出或不足。写完后请**务必检查实际字数**，如果不够或超过，请增删内容调整到此区间内再输出。\n4. 人物情绪变化必须有前置事件铺垫，禁用"突然""莫名""不知为何"等无铺垫描述\n5. 保持与已完成章节在风格、设定和情节上的连贯一致\n6. 确保整章内容连贯完整，不要在末尾留尾巴或预告下一章\n\n请开始撰写「' + chapter.title + '」：' })

    doGenerate(messages, function (text) {
      var cleanText = cleanChapterText(text)

      if (cleanText.length < 50) {
        cleanText = text.replace(/【本章完】[\s\S]*$/, '').trim()
      }

      reviewChapterRef.current(chapter, cleanText)
    })
  }, [doGenerate, activeProjectId, settings.wordCountTarget])

  var reviewCurrentChapter = useCallback(function (chapter: any, content: string) {
    setOutput('')
    doGenerate([
      { role: 'user', content: '作为严格的首席叙事审查官，审查以下章节：\n1. 是否有"突然""莫名""不知为何"等无铺垫描述\n2. 人物行为是否符合性格设定\n3. 剧情逻辑是否连贯\n4. 第一章是否有充足的环境和氛围铺垫\n\n审查后给出：\n【审查结论】通过/需修改\n【具体问题】\n\n章节：\n' + content },
    ], function (reviewText) {
      if (reviewText.includes('【审查结论】通过') || (reviewText.includes('通过') && !reviewText.includes('需修改'))) {
        setPendingContent(content)
        setPendingChapter(chapter)
        setPendingStep2('review_pass')
        setStep('confirming')
        return
      }
      setStep('polishing')
      persist()
      polishChapter(chapter, content, reviewText)
    })
  }, [doGenerate])

  reviewChapterRef.current = reviewCurrentChapter

  var polishChapter = useCallback(function (chapter: any, content: string, review: string) {
    setOutput('')
    var wc = settings.wordCountTarget || 1200
    var wcMin = Math.floor(wc * 0.8)
    var wcMax = Math.floor(wc * 1.2)
    doGenerate([
      { role: 'user', content: '根据审查意见修改章节。修正所有问题，消除无铺垫描述，保持故事框架。修改后标注「【本章完】」。\n【字数命令】这是硬性约束：正文必须在' + wcMin + '到' + wcMax + '字之间。写完后务必检查字数，不符合则调整。\n\n【审查】\n' + review + '\n\n【原文】\n' + content + '\n\n修改后的完整章节：' },
    ], function (polishedText) {
      var clean = cleanChapterText(polishedText)
      setPendingContent(clean)
      setPendingChapter(chapter)
      setPendingStep2('polish')
      setStep('confirming')
    })
  }, [doGenerate, settings.wordCountTarget])

  var handleConfirm = function () {
    if (pendingStep2 === 'write' || pendingStep2 === 'review_pass' || pendingStep2 === 'polish') {
      useProjectStore.getState().updateChapter({
        ...pendingChapter,
        content: pendingContent,
        status: 'completed',
        updatedAt: Date.now(),
      })
      chIndexRef.current++
      setPendingContent('')
      setPendingChapter(null)
      setStep('writing')
      persist()
      setTimeout(function () { writeNextChapter() }, 300)
      return
    }
  }

  var handleRegenerate = function () {
    setPendingContent('')
    setPendingChapter(null)
    setStep('writing')
    persist()
    setTimeout(function () { writeNextChapter() }, 300)
  }

  var handleStop = function () { abortRef.current?.abort(); abortAllGenerations(); setIsGenerating(false); setStep('paused'); persist() }

  var handleReset = function () {
    if (activeProjectId) deleteAutoWriterSession(activeProjectId)
    setIdea(''); setChapterCount(12); setInferred(EMPTY_INFERRED); setOutput('')
    setProgress({ current: 0, total: 0 }); chIndexRef.current = 0; setStep('idea')
    setPendingContent(''); setPendingChapter(null)
  }

  if (step === 'loading') {
    return (<div className="flex flex-col h-full items-center justify-center"><Loader2 size={20} className="animate-spin text-gold/40" /></div>)
  }

  return (
    <div className="flex flex-col h-full animate-fade-in">
      <div className="px-4 py-3 border-b border-gold/10">
        <div className="flex items-center gap-2 text-cream/80 font-ui text-sm"><Rocket size={16} className="text-gold" />自动创作</div>
      </div>

      {step !== 'idea' && step !== 'done' && step !== 'choice' && step !== 'confirming' && (
        <div className="px-4 py-2 border-b border-gold/5">
          <div className="flex items-center gap-2 text-cream/40 font-ui text-[10px]">
            {['想法', '推断', '审核', '写作', '审查', '润色'].map(function (label, i) {
              var current = ['idea', 'inferring', 'review', 'writing', 'reviewing_ch', 'polishing'].indexOf(step)
              var cls = 'text-cream/20'
              if (i < current) cls = 'text-emerald-400'
              else if (i === current) cls = 'text-gold'
              return (<span key={label} className={cn('flex items-center gap-0.5', cls)}>
                {i < current ? <CheckCircle size={10} /> : i === current && isGenerating ? <Loader2 size={10} className="animate-spin" /> : null}
                {label}{i < 5 && <ChevronRight size={10} className="text-cream/10" />}
              </span>)
            })}
          </div>
        </div>
      )}

      {step === 'confirming' && (
        <div className="flex-1 flex flex-col px-4 py-3 space-y-3">
          <div className="flex items-center gap-2 text-amber-400/80 font-ui text-xs">
            <AlertCircle size={14} />请确认AI生成内容
          </div>
          <div className="panel p-3 font-body text-sm text-cream/80 leading-relaxed whitespace-pre-wrap max-h-[400px] overflow-y-auto">
            {pendingContent || '(空内容)'}
          </div>
          <div className={cn('font-ui text-[10px] text-center', (function () {
            var len = pendingContent ? pendingContent.length : 0
            var wcMin2 = Math.floor(localWcTarget * 0.8)
            var wcMax2 = Math.floor(localWcTarget * 1.2)
            if (len > 0 && (len < wcMin2 || len > wcMax2)) return 'text-amber-400'
            return 'text-cream/40'
          })())}>
            字数: {pendingContent ? pendingContent.length : 0} / 目标: {localWcTarget}字
            {(() => {
              var len2 = pendingContent ? pendingContent.length : 0
              var wcMin3 = Math.floor(localWcTarget * 0.8)
              var wcMax3 = Math.floor(localWcTarget * 1.2)
              if (len2 > 0 && len2 < wcMin3) return '（偏短' + Math.round((wcMin3 - len2) / wcMin3 * 100) + '%）'
              if (len2 > 0 && len2 > wcMax3) return '（超出' + Math.round((len2 - wcMax3) / wcMax3 * 100) + '%）'
              return ''
            })()}
          </div>
          <div className="flex gap-2">
            <button className="btn-primary flex-1 flex items-center justify-center gap-1 py-2 text-xs" onClick={handleConfirm}>
              <CheckCircle size={14} />确认保存
            </button>
            <button className="btn-secondary flex-1 flex items-center justify-center gap-1 py-2 text-xs" onClick={handleRegenerate}>
              <RefreshCw size={14} />重新生成
            </button>
          </div>
          <button className="btn-ghost w-full text-xs" onClick={handleStop}>暂停</button>
        </div>
      )}

      {step === 'choice' && (
        <div className="px-4 py-3 space-y-3">
          <p className="font-ui text-xs text-cream/60">检测到上次保存的自动创作进度</p>
          <div className="panel p-3 space-y-1">
            <p className="font-ui text-xs text-cream/50">想法: <span className="text-cream/70">{idea.slice(0, 80)}...</span></p>
            <p className="font-ui text-xs text-cream/50">进度: 第{chIndexRef.current + 1}/{progress.total || chapterCount}章</p>
          </div>
          <button className="btn-primary w-full flex items-center justify-center gap-2" onClick={handleResume}><History size={14} />继续上次进度</button>
          <button className="btn-ghost w-full text-xs" onClick={handleReset}>放弃进度，重新开始</button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {step === 'idea' && (
          <div className="space-y-4 animate-slide-up">
            <div className="space-y-2">
              <label className="font-ui text-xs text-cream/40">你的小说想法</label>
              <textarea className="input-field-resize font-ui text-sm" rows={4} placeholder="例如：一个现代都市的普通上班族，意外获得了进入他人梦境的能力..." value={idea} onChange={function (e) { setIdea(e.target.value) }} />
            </div>
            <div className="space-y-1">
              <label className="font-ui text-xs text-cream/40">预期章节数</label>
              <input type="number" className="input-field text-sm w-24" min={3} max={100} value={chapterCount} onChange={function (e) { setChapterCount(Math.max(3, Math.min(100, parseInt(e.target.value) || 3))) }} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-ui text-xs text-cream/40">每章目标字数</label>
                <span className="font-ui text-xs text-gold-light">{localWcTarget}字</span>
              </div>
              <input type="range" min={500} max={3000} step={100} value={localWcTarget}
                onChange={function (e) { updateWcTarget(parseInt(e.target.value)) }}
                className="w-full h-1.5 bg-wood-700 rounded-full appearance-none cursor-pointer accent-gold" />
            </div>
            <button className="btn-primary w-full flex items-center justify-center gap-2" disabled={!idea.trim()} onClick={handleInfer}><Sparkles size={16} />AI 推断小说设定</button>
          </div>
        )}

        {(step === 'inferring' || step === 'writing' || step === 'reviewing_ch' || step === 'polishing') && (
          <div key={perfKey}>
            <PerformanceMonitor
              streamContent={output}
              isGenerating={isGenerating}
              onReset={function () { setPerfKey(function (k) { return k + 1 }) }}
            />
            <div className="flex items-center justify-between mb-2">
              <span className="font-ui text-xs text-cream/40">
                {step === 'inferring' ? 'AI 正在推断设定...'
                  : step === 'writing' ? '正在写 第' + (chIndexRef.current + 1) + '/' + progress.total + '章（目标' + localWcTarget + '字）'
                    : step === 'reviewing_ch' ? 'AI 正在审查本章...' : 'AI 正在润色...'}
              </span>
              <button className="font-ui text-xs text-red-400/60 hover:text-red-400" onClick={handleStop}><StopCircle size={12} className="inline mr-1" />停止</button>
            </div>
            {progress.total > 0 && (<div className="w-full h-1.5 bg-wood-700 rounded-full mb-3 overflow-hidden"><div className="h-full bg-gold rounded-full transition-all duration-500" style={{ width: (progress.current / progress.total) * 100 + '%' }} /></div>)}
            <div className="panel p-3 min-h-[200px] max-h-[400px] overflow-y-auto" ref={outputRef}>
              {isGenerating && output.length === 0 && (<div className="flex items-center gap-1.5 text-cream/40 font-ui text-xs"><Loader2 size={14} className="animate-spin" /><span>生成中</span></div>)}
              <div className="font-body text-sm text-cream/80 leading-relaxed whitespace-pre-wrap">{output}</div>
            </div>
          </div>
        )}

        {step === 'review' && (
          <div className="space-y-4 animate-slide-up">
            <p className="font-ui text-xs text-cream/40">AI 已推断出设定，请修改确认后开始自动创作（章节大纲将自动保存到笔记模块）</p>
            {['世界观', '人物设定', '章节大纲'].map(function (field) {
              var key = field === '世界观' ? 'worldview' : field === '人物设定' ? 'characters' : 'chapters'
              return (<div key={field} className="space-y-1">
                <label className="font-ui text-xs text-cream/50">{field}</label>
                <textarea className="input-field-resize font-ui text-xs" rows={field === '章节大纲' ? 10 : 4} value={(inferred as any)[key]} onChange={function (e) { setInferred(function (prev) { var n: any = { ...prev }; n[key] = e.target.value; return n }) }} />
              </div>)
            })}
            <button className="btn-primary w-full flex items-center justify-center gap-2" onClick={handleApplySettings}><Play size={16} />确认设定，开始自动创作</button>
          </div>
        )}

        {step === 'done' && (
          <div className="space-y-4 text-center animate-slide-up">
            <CheckCircle size={40} className="text-emerald-400 mx-auto" />
            <p className="font-ui text-sm text-cream/70">全部章节创作完成！</p>
            <p className="font-ui text-xs text-cream/30">共完成 {progress.total} 章，经AI自查润色确保人物情节逻辑无错</p>
            <button className="btn-secondary text-xs" onClick={handleReset}><RefreshCw size={12} className="inline mr-1" />开始新项目</button>
          </div>
        )}

        {step === 'paused' && (
          <div className="space-y-4 text-center animate-slide-up">
            <AlertCircle size={40} className="text-amber-400 mx-auto" />
            <p className="font-ui text-sm text-cream/70">已暂停（进度已保存）</p>
            <p className="font-ui text-xs text-cream/30">进度: 第{chIndexRef.current + 1}/{progress.total}章</p>
            <div className="flex gap-2 justify-center">
              <button className="btn-primary text-xs" onClick={handleResume}><Play size={12} className="inline mr-1" />继续</button>
              <button className="btn-ghost text-xs" onClick={handleReset}>放弃</button>
            </div>
          </div>
        )}

        {step === 'idea' && activeProjectId && (
          <div className="pt-2 border-t border-gold/5"><p className="font-ui text-[10px] text-cream/20">设定将自动填充世界观、人物与大纲。已手动编辑的章节将被自动跳过保留。每章目标 {localWcTarget} 字。章节大纲将自动保存至笔记模块。</p></div>
        )}
      </div>
    </div>
  )
}
