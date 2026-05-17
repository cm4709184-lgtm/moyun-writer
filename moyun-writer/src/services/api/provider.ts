import type { AppSettings, ChatMessage } from '@/types'
import type { ApiProvider, ProviderConfig } from './types'
import { PROVIDER_REGISTRY } from './types'

export interface ProviderAdapter {
  provider: ApiProvider

  checkConnection(settings: AppSettings): Promise<boolean>

  fetchModels(settings: AppSettings): Promise<string[]>

  buildHeaders(settings: AppSettings): Record<string, string>
  buildPayload(settings: AppSettings, messages: ChatMessage[], stream: boolean): Record<string, any>

  streamChat(
    settings: AppSettings,
    messages: ChatMessage[],
    onChunk: (text: string) => void,
    onDone: () => void,
    onError: (error: string) => void,
    abortController: AbortController
  ): void
}

export function getProviderConfig(settings: AppSettings): ProviderConfig {
  var provider = settings.apiProvider || 'lmstudio'
  return PROVIDER_REGISTRY[provider] || PROVIDER_REGISTRY.lmstudio
}

var adapterCache: Record<string, ProviderAdapter> = {}

export function getAdapter(settings: AppSettings): ProviderAdapter {
  var provider = settings.apiProvider || 'lmstudio'
  if (adapterCache[provider]) return adapterCache[provider]

  throw new Error('Unknown provider: ' + provider + '. Call registerAdapter first.')
}

export function registerAdapter(adapter: ProviderAdapter) {
  adapterCache[adapter.provider] = adapter
}

export function getAllAdapters(): ProviderAdapter[] {
  return Object.values(adapterCache)
}

export function streamChat(
  settings: AppSettings,
  messages: ChatMessage[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (error: string) => void,
  abortController: AbortController
): void {
  try {
    var adapter = getAdapter(settings)
    adapter.streamChat(settings, messages, onChunk, onDone, onError, abortController)
  } catch (e: any) {
    onError(e.message || 'Unknown adapter error')
  }
}

export async function checkConnection(settings: AppSettings): Promise<boolean> {
  try {
    var adapter = getAdapter(settings)
    return await adapter.checkConnection(settings)
  } catch {
    return false
  }
}

export async function fetchModels(settings: AppSettings): Promise<string[]> {
  try {
    var adapter = getAdapter(settings)
    return await adapter.fetchModels(settings)
  } catch {
    return []
  }
}

export { PROVIDER_REGISTRY } from './types'
