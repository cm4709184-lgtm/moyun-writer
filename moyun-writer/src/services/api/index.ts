import { registerAdapter } from './provider'
import { createOpenAICompatibleAdapter } from './openai'
import tongyiAdapter from './tongyi'

var openai = createOpenAICompatibleAdapter('openai')
var lmstudio = createOpenAICompatibleAdapter('lmstudio')
var deepseek = createOpenAICompatibleAdapter('deepseek')
var ollama = createOpenAICompatibleAdapter('ollama')

registerAdapter(openai)
registerAdapter(lmstudio)
registerAdapter(deepseek)
registerAdapter(ollama)
registerAdapter(tongyiAdapter)

export { registerAdapter, streamChat, checkConnection, fetchModels, getAdapter, getProviderConfig, PROVIDER_REGISTRY } from './provider'
