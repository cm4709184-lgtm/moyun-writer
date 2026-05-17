import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Settings } from 'lucide-react'
import { useSettingsStore } from '@/store/settingsStore'
import { checkConnection, fetchModels } from '@/services/lmStudio'
import { DEFAULT_SETTINGS } from '@/types'
import type { AppSettings } from '@/types'
import { PROVIDER_REGISTRY } from '@/services/api/types'

type ConnectionStatus = '未测试' | '连接正常' | '连接失败'

export default function SettingsPage() {
  const {
    settings,
    isConnected,
    availableModels,
    updateSettings,
    switchPlatform,
    setConnected,
    setAvailableModels,
  } = useSettingsStore()

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    isConnected ? '连接正常' : '未测试'
  )
  const [isTesting, setIsTesting] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  var provider = PROVIDER_REGISTRY[settings.apiProvider as keyof typeof PROVIDER_REGISTRY] || PROVIDER_REGISTRY.lmstudio

  useEffect(function () {
    if (!settings.apiUrl) {
      var cfg = PROVIDER_REGISTRY[settings.apiProvider as keyof typeof PROVIDER_REGISTRY]
      if (cfg) updateSettings({ apiUrl: cfg.baseUrl })
    }
  }, [settings.apiProvider])

  const update = (updates: Partial<AppSettings>) => {
    updateSettings(updates)
  }

  const handleProviderChange = async (newProvider: string) => {
    await switchPlatform(newProvider)
    setConnectionStatus('未测试')
  }

  const handleTestConnection = async () => {
    setIsTesting(true)
    try {
      const ok = await checkConnection(settings.apiUrl, settings)
      setConnected(ok)
      setConnectionStatus(ok ? '连接正常' : '连接失败')
    } catch {
      setConnected(false)
      setConnectionStatus('连接失败')
    } finally {
      setIsTesting(false)
    }
  }

  const handleRefreshModels = async () => {
    setIsRefreshing(true)
    try {
      const models = await fetchModels(settings.apiUrl, settings)
      setAvailableModels(models)
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleReset = () => {
    updateSettings(DEFAULT_SETTINGS)
    setConnectionStatus('未测试')
    setConnected(false)
    setAvailableModels([])
  }

  const statusColor =
    connectionStatus === '连接正常'
      ? 'text-green-400'
      : connectionStatus === '连接失败'
        ? 'text-red-400'
        : 'text-cream/50'

  return (
    <div className="h-screen bg-wood-900 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-6 py-8 pb-24">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-cream/60 hover:text-cream font-ui text-sm transition-colors mb-6"
        >
          <ArrowLeft size={16} />
          返回
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <Settings size={28} className="text-gold" />
          <h1 className="font-display text-2xl text-cream">设置</h1>
        </div>

        <div className="panel mb-6">
          <div className="panel-header">
            <span>AI 平台</span>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-cream/70 font-ui text-sm mb-1.5">
                API 平台
              </label>
              <select
                className="input-field"
                value={settings.apiProvider}
                onChange={(e) => handleProviderChange(e.target.value)}
              >
                {Object.values(PROVIDER_REGISTRY).map(function (p) {
                  return (
                    <option key={p.provider} value={p.provider}>
                      {p.label} — {p.description}
                    </option>
                  )
                })}
              </select>
            </div>

            <div>
              <label className="block text-cream/70 font-ui text-sm mb-1.5">
                {provider.apiKeyLabel}
              </label>
              <input
                type="password"
                className="input-field"
                value={settings.apiKey}
                onChange={(e) => update({ apiKey: e.target.value })}
                placeholder={provider.apiKeyPlaceholder}
              />
            </div>

            <div>
              <label className="block text-cream/70 font-ui text-sm mb-1.5">
                API 地址
              </label>
              <input
                type="text"
                className="input-field"
                value={settings.apiUrl}
                onChange={(e) => update({ apiUrl: e.target.value })}
                placeholder={provider.baseUrl}
              />
            </div>

            {provider.supportsModels && (
              <div>
                <label className="block text-cream/70 font-ui text-sm mb-1.5">
                  模型选择
                </label>
                <div className="flex gap-2">
                  <select
                    className="input-field flex-1"
                    value={settings.modelName}
                    onChange={(e) => update({ modelName: e.target.value })}
                  >
                    <option value="">-- 请选择模型 --</option>
                    {availableModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <button
                    className="btn-secondary text-sm whitespace-nowrap"
                    onClick={handleRefreshModels}
                    disabled={isRefreshing}
                  >
                    {isRefreshing ? '刷新中...' : '刷新模型列表'}
                  </button>
                </div>
              </div>
            )}

            {!provider.supportsModels && (
              <div>
                <label className="block text-cream/70 font-ui text-sm mb-1.5">
                  模型名称
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={settings.modelName}
                  onChange={(e) => update({ modelName: e.target.value })}
                  placeholder={provider.defaultModel || '模型名称'}
                />
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                className="btn-secondary text-sm"
                onClick={handleTestConnection}
                disabled={isTesting}
              >
                {isTesting ? '测试中...' : '测试连接'}
              </button>
              <span className={`font-ui text-sm ${statusColor}`}>
                {connectionStatus}
              </span>
            </div>

            <div>
              <label className="block text-cream/70 font-ui text-sm mb-1.5">
                系统提示词
              </label>
              <textarea
                className="input-field resize-y"
                rows={4}
                value={settings.systemPrompt}
                onChange={(e) => update({ systemPrompt: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="panel mb-6">
          <div className="panel-header">
            <span>生成参数</span>
          </div>
          <div className="p-4 space-y-5">
            <SliderField
              label="创造性 (Temperature)"
              value={settings.temperature}
              min={0}
              max={2}
              step={0.1}
              onChange={(v) => update({ temperature: v })}
            />
            <SliderField
              label="最大长度 (Max Tokens)"
              value={settings.maxTokens}
              min={256}
              max={8192}
              step={256}
              onChange={(v) => update({ maxTokens: v })}
            />
            <SliderField
              label="Top-P"
              value={settings.topP}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => update({ topP: v })}
            />
            <SliderField
              label="频率惩罚 (Frequency Penalty)"
              value={settings.frequencyPenalty}
              min={-2}
              max={2}
              step={0.1}
              onChange={(v) => update({ frequencyPenalty: v })}
            />
            <SliderField
              label="存在惩罚 (Presence Penalty)"
              value={settings.presencePenalty}
              min={-2}
              max={2}
              step={0.1}
              onChange={(v) => update({ presencePenalty: v })}
            />
          </div>
        </div>

        <div className="panel mb-6">
          <div className="panel-header">
            <span>章节配置</span>
          </div>
          <div className="p-4">
            <SliderField
              label="每章目标字数"
              value={settings.wordCountTarget}
              min={500}
              max={3000}
              step={100}
              onChange={(v) => update({ wordCountTarget: v })}
              formatValue={(v) => `${v}字`}
            />
          </div>
        </div>

        <div className="panel mb-6">
          <div className="panel-header">
            <span>上下文配置</span>
          </div>
          <div className="p-4 space-y-2">
            <div>
              <label className="block text-cream/70 font-ui text-sm mb-1.5">
                上下文上限
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  className="input-field w-28"
                  min={1}
                  max={999}
                  value={Math.round(settings.contextLimit / 1000)}
                  onChange={(e) => {
                    var k = parseInt(e.target.value)
                    if (!isNaN(k) && k >= 1 && k <= 999) {
                      update({ contextLimit: k * 1000 })
                    }
                  }}
                />
                <span className="font-ui text-sm text-cream/50">k tokens</span>
              </div>
            </div>
            <p className="font-ui text-[10px] text-cream/30">超出上限时，项目侧边栏会显示超限警告，提醒压缩正文</p>
          </div>
        </div>

        <div className="panel mb-6">
          <div className="panel-header">
            <span>自动保存</span>
          </div>
          <div className="p-4">
            <SliderField
              label="自动保存间隔"
              value={settings.autoSaveInterval}
              min={10}
              max={300}
              step={10}
              onChange={(v) => update({ autoSaveInterval: v })}
              formatValue={(v) => `${v}秒`}
            />
          </div>
        </div>

        <div className="panel mb-6">
          <div className="panel-header">
            <span>导出配置</span>
          </div>
          <div className="p-4 space-y-3">
            <div>
              <label className="block text-cream/70 font-ui text-sm mb-1.5">
                默认导出目录
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="input-field flex-1"
                  value={settings.exportDir}
                  onChange={(e) => update({ exportDir: e.target.value })}
                  placeholder="留空则使用「文档」"
                />
                <button
                  className="btn-secondary text-sm whitespace-nowrap"
                  onClick={async function () {
                    try {
                      var res = await fetch('/api/pick-folder', { method: 'POST' })
                      var data = await res.json()
                      if (data.path) update({ exportDir: data.path })
                    } catch {}
                  }}
                >
                  选择文件夹
                </button>
              </div>
              <p className="font-ui text-[10px] text-cream/30 mt-1">点击顶部栏导出按钮时，将优先在此目录下创建项目文件夹</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button className="btn-secondary text-sm" onClick={handleReset}>
            恢复默认
          </button>
        </div>
      </div>
    </div>
  )
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  formatValue,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  formatValue?: (value: number) => string
}) {
  const display = formatValue
    ? formatValue(value)
    : step >= 1
      ? String(value)
      : step >= 0.1
        ? value.toFixed(1)
        : value.toFixed(2)

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-cream/70 font-ui text-sm">{label}</label>
        <span className="font-ui text-sm text-gold-light tabular-nums">
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-2 bg-wood-700 rounded-lg appearance-none cursor-pointer
                   accent-gold
                   [&::-webkit-slider-thumb]:appearance-none
                   [&::-webkit-slider-thumb]:w-4
                   [&::-webkit-slider-thumb]:h-4
                   [&::-webkit-slider-thumb]:rounded-full
                   [&::-webkit-slider-thumb]:bg-gold
                   [&::-webkit-slider-thumb]:shadow-md"
      />
    </div>
  )
}
