import type { AppSettings, ChatMessage } from '@/types'
import './api' // 加载适配器注册（副作用）
import {
  streamChat as providerStreamChat,
  checkConnection as providerCheckConnection,
  fetchModels as providerFetchModels,
} from './api'

export async function checkConnection(apiUrl: string, settings?: AppSettings): Promise<boolean> {
  if (settings) {
    return providerCheckConnection(settings)
  }
  try {
    const response = await fetch(`${apiUrl}/v1/models`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    })
    return response.ok
  } catch {
    return false
  }
}

export async function fetchModels(apiUrl: string, settings?: AppSettings): Promise<string[]> {
  if (settings) {
    return providerFetchModels(settings)
  }
  try {
    const response = await fetch(`${apiUrl}/v1/models`, {
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return []
    const data = await response.json()
    return data.data?.map((m: { id: string }) => m.id) ?? []
  } catch {
    return []
  }
}

export function generateStream(
  settings: AppSettings,
  messages: ChatMessage[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (error: string) => void,
  abortController: AbortController
): void {
  providerStreamChat(settings, messages, onChunk, onDone, onError, abortController)
}
