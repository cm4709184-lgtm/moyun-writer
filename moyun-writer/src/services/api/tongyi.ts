import type { AppSettings, ChatMessage } from '@/types'
import type { ProviderAdapter } from './provider'

var _provider = 'tongyi'

function buildUrl(settings: AppSettings): string {
  var base = settings.apiUrl || 'https://dashscope.aliyuncs.com/compatible-mode'
  if (base.endsWith('/')) base = base.slice(0, -1)
  return base + '/v1/chat/completions'
}

function buildHeaders(settings: AppSettings): Record<string, string> {
  var headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (settings.apiKey) {
    headers['Authorization'] = 'Bearer ' + settings.apiKey
  }
  return headers
}

function buildPayload(settings: AppSettings, messages: ChatMessage[], stream: boolean): Record<string, any> {
  var payload: Record<string, any> = {
    model: settings.modelName || 'qwen-plus',
    messages: [
      { role: 'system', content: settings.systemPrompt },
      ...messages,
    ],
    temperature: settings.temperature,
    max_tokens: settings.maxTokens,
    top_p: settings.topP,
    stream: stream,
    enable_search: false,
  }

  return payload
}

function streamChat(
  settings: AppSettings,
  messages: ChatMessage[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (error: string) => void,
  abortController: AbortController
): void {
  var url = buildUrl(settings)
  var headers = buildHeaders(settings)
  var payload = buildPayload(settings, messages, true)

  fetch(url, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify(payload),
    signal: abortController.signal,
  })
    .then(async function (response) {
      if (!response.ok) {
        var errorText = ''
        try { errorText = await response.text() } catch {}
        throw new Error('[通义千问] API 请求失败 (' + response.status + '): ' + errorText.slice(0, 200))
      }

      var reader = response.body?.getReader()
      if (!reader) throw new Error('无法读取响应流')

      var decoder = new TextDecoder()
      var buffer = ''

      while (true) {
        var result = await reader.read()
        if (result.done) break

        buffer += decoder.decode(result.value, { stream: true })
        var lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (var j = 0; j < lines.length; j++) {
          var trimmed = lines[j].trim()
          if (!trimmed || !trimmed.startsWith('data:')) continue

          var data = trimmed.slice(5).trim()
          if (data === '[DONE]') {
            onDone()
            return
          }

          try {
            var parsed = JSON.parse(data)
            var content = parsed.choices?.[0]?.delta?.content || parsed.output?.text
            if (content) onChunk(content)
          } catch {}
        }
      }
      onDone()
    })
    .catch(function (error: any) {
      if (error.name === 'AbortError') {
        onDone()
      } else {
        onError(error.message || '[通义千问] 生成失败')
      }
    })
}

async function checkConnection(settings: AppSettings): Promise<boolean> {
  try {
    var base = (settings.apiUrl || 'https://dashscope.aliyuncs.com/compatible-mode').replace(/\/$/, '')
    var headers: Record<string, string> = {}
    if (settings.apiKey) headers['Authorization'] = 'Bearer ' + settings.apiKey

    var res = await fetch(base + '/v1/models', {
      method: 'GET',
      headers: headers,
      signal: AbortSignal.timeout(5000),
    })
    return res.ok
  } catch {
    return false
  }
}

async function fetchModelsFn(settings: AppSettings): Promise<string[]> {
  try {
    var base = (settings.apiUrl || 'https://dashscope.aliyuncs.com/compatible-mode').replace(/\/$/, '')
    var headers: Record<string, string> = {}
    if (settings.apiKey) headers['Authorization'] = 'Bearer ' + settings.apiKey

    var res = await fetch(base + '/v1/models', {
      method: 'GET',
      headers: headers,
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return []
    var data = await res.json()
    return data.data?.map(function (m: { id: string }) { return m.id }) ?? []
  } catch {
    return ['qwen-turbo', 'qwen-plus', 'qwen-max']
  }
}

var tongyiAdapter: ProviderAdapter = {
  provider: 'tongyi',
  checkConnection,
  fetchModels: fetchModelsFn,
  buildHeaders,
  buildPayload,
  streamChat,
}

export default tongyiAdapter
