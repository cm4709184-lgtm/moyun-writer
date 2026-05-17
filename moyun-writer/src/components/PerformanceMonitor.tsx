import { useState, useRef, useEffect, useCallback } from 'react'
import { RefreshCw } from 'lucide-react'

interface PerfData {
  totalChars: number
  totalTokens: number
  tokensPerSec: number
  elapsed: number
}

export default function PerformanceMonitor({ streamContent, isGenerating, onReset }: {
  streamContent: string
  isGenerating: boolean
  onReset: () => void
}) {
  var [data, setData] = useState<PerfData>({ totalChars: 0, totalTokens: 0, tokensPerSec: 0, elapsed: 0 })
  var startTimeRef = useRef<number | null>(null)
  var lastCharsRef = useRef(0)
  var rafRef = useRef<number>(0)
  var mountedRef = useRef(true)

  var estimateTokens = useCallback(function (text: string) {
    var cnChars = (text.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g) || []).length
    var enChars = text.length - cnChars
    return Math.round(cnChars * 1.5 + enChars / 4)
  }, [])

  useEffect(function () {
    mountedRef.current = true
    return function () {
      mountedRef.current = false
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  useEffect(function () {
    if (isGenerating && !startTimeRef.current) {
      startTimeRef.current = Date.now()
      lastCharsRef.current = 0
    }
    if (!isGenerating) {
      startTimeRef.current = null
    }
  }, [isGenerating])

  useEffect(function () {
    if (!isGenerating || !startTimeRef.current) return

    var update = function () {
      if (!mountedRef.current) return
      var elapsed = (Date.now() - startTimeRef.current!) / 1000
      var chars = streamContent.length
      var tokens = estimateTokens(streamContent)
      var tps = elapsed > 1 ? tokens / elapsed : 0

      setData({ totalChars: chars, totalTokens: tokens, tokensPerSec: tps, elapsed: elapsed })

      rafRef.current = requestAnimationFrame(update)
    }

    rafRef.current = requestAnimationFrame(update)
    return function () { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [isGenerating, streamContent, estimateTokens])

  useEffect(function () {
    if (!isGenerating && data.totalChars > 0) {
      var finalTokens = estimateTokens(streamContent)
      var elapsed = data.elapsed || 1
      setData(function (prev) { return { ...prev, totalTokens: finalTokens, tokensPerSec: finalTokens / elapsed } })
    }
  }, [isGenerating])

  return (
    <div className="flex items-center gap-3 px-3 py-1.5 bg-wood-800/90 border-t border-gold/10 font-ui text-[10px] text-cream/50 shrink-0 overflow-hidden">
      <span className="flex items-center gap-1">
        <span className="text-cream/30">字数</span>
        <span className="text-gold-light font-medium tabular-nums transition-all duration-300 ease-out">
          {data.totalChars.toLocaleString()}
        </span>
      </span>
      <span className="w-px h-3 bg-gold/10" />
      <span className="flex items-center gap-1">
        <span className="text-cream/30">Tokens</span>
        <span className="text-gold-light font-medium tabular-nums transition-all duration-300 ease-out">
          {data.totalTokens.toLocaleString()}
        </span>
      </span>
      <span className="w-px h-3 bg-gold/10" />
      <span className="flex items-center gap-1">
        <span className="text-cream/30">速度</span>
        <span className="text-emerald-400 font-medium tabular-nums transition-all duration-300 ease-out">
          {data.tokensPerSec.toFixed(1)}
        </span>
        <span className="text-cream/20">tok/s</span>
      </span>
      <span className="w-px h-3 bg-gold/10" />
      <span className="flex items-center gap-1">
        <span className="text-cream/30">耗时</span>
        <span className="text-cream/60 tabular-nums">
          {data.elapsed < 60 ? data.elapsed.toFixed(1) + 's' : Math.floor(data.elapsed / 60) + 'm' + Math.floor(data.elapsed % 60) + 's'}
        </span>
      </span>
      <button
        className="ml-auto btn-icon p-1 hover:text-cream/80"
        title="重置统计"
        onClick={onReset}
      >
        <RefreshCw size={10} />
      </button>
    </div>
  )
}
