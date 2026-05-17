export type ApiProvider = 'openai' | 'lmstudio' | 'deepseek' | 'tongyi' | 'ollama'

export interface ProviderConfig {
  provider: ApiProvider
  label: string
  description: string
  baseUrl: string
  apiKeyLabel: string
  apiKeyPlaceholder: string
  supportsModels: boolean
  defaultModel: string
}

export const PROVIDER_REGISTRY: Record<ApiProvider, ProviderConfig> = {
  openai: {
    provider: 'openai',
    label: 'OpenAI',
    description: 'OpenAI 官方 API（含兼容代理）',
    baseUrl: 'https://api.openai.com',
    apiKeyLabel: 'API Key',
    apiKeyPlaceholder: 'sk-...',
    supportsModels: true,
    defaultModel: 'gpt-4o-mini',
  },
  lmstudio: {
    provider: 'lmstudio',
    label: 'LM Studio',
    description: '本地 LM Studio 服务',
    baseUrl: 'http://10.121.141.175:1234',
    apiKeyLabel: 'API Key（可选）',
    apiKeyPlaceholder: '留空即可',
    supportsModels: true,
    defaultModel: '',
  },
  deepseek: {
    provider: 'deepseek',
    label: 'DeepSeek',
    description: 'DeepSeek 官方 API',
    baseUrl: 'https://api.deepseek.com',
    apiKeyLabel: 'API Key',
    apiKeyPlaceholder: 'sk-...',
    supportsModels: false,
    defaultModel: 'deepseek-chat',
  },
  tongyi: {
    provider: 'tongyi',
    label: '通义千问',
    description: '阿里云通义千问 API',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode',
    apiKeyLabel: 'API Key（DASHSCOPE）',
    apiKeyPlaceholder: 'sk-...',
    supportsModels: false,
    defaultModel: 'qwen-plus',
  },
  ollama: {
    provider: 'ollama',
    label: 'Ollama',
    description: '本地 Ollama 服务',
    baseUrl: 'http://localhost:11434',
    apiKeyLabel: 'API Key（可选）',
    apiKeyPlaceholder: '留空即可',
    supportsModels: true,
    defaultModel: 'llama3',
  },
}
