import { create } from 'zustand';
import type { AppSettings } from '@/types';
import { DEFAULT_SETTINGS } from '@/types';
import { getSettings, saveSettings } from '@/db';

interface SettingsState {
  settings: AppSettings;
  isLoading: boolean;
  isConnected: boolean;
  availableModels: string[];
  loadSettings: () => Promise<void>;
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  setConnected: (connected: boolean) => void;
  setAvailableModels: (models: string[]) => void;
  switchPlatform: (newProvider: string) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: { ...DEFAULT_SETTINGS },
  isLoading: true,
  isConnected: false,
  availableModels: [],

  loadSettings: async () => {
    const saved = await getSettings();
    if (saved) {
      var merged = { ...DEFAULT_SETTINGS, ...saved };
      // 确保 platformConfigs 中存在当前平台
      if (!merged.platformConfigs) merged.platformConfigs = { ...DEFAULT_SETTINGS.platformConfigs }
      var prov = merged.apiProvider || 'lmstudio'
      if (!merged.platformConfigs[prov]) merged.platformConfigs[prov] = { apiUrl: '', apiKey: '', modelName: '' }
      // 从 platformConfigs 恢复当前平台的字段（兼容旧数据没有 platformConfigs）
      var pc = merged.platformConfigs[prov]
      if (pc) {
        if (!merged.apiUrl || merged.apiUrl !== pc.apiUrl) merged.apiUrl = pc.apiUrl
        if (merged.apiKey !== pc.apiKey) merged.apiKey = pc.apiKey
        if (!merged.modelName || merged.modelName !== pc.modelName) merged.modelName = pc.modelName
      }
      set({ settings: merged, isLoading: false });
    } else {
      set({ isLoading: false });
    }
  },

  updateSettings: async (updates: Partial<AppSettings>) => {
    var current = get().settings;
    var newSettings = { ...current, ...updates };

    // 如果更新了 provider 专属字段，同步写入 platformConfigs
    var provider = newSettings.apiProvider || current.apiProvider || 'lmstudio'
    if (updates.apiUrl !== undefined || updates.apiKey !== undefined || updates.modelName !== undefined) {
      if (!newSettings.platformConfigs) newSettings.platformConfigs = { ...DEFAULT_SETTINGS.platformConfigs }
      if (!newSettings.platformConfigs[provider]) newSettings.platformConfigs[provider] = { apiUrl: '', apiKey: '', modelName: '' }
      var pc = { ...newSettings.platformConfigs[provider] }
      if (updates.apiUrl !== undefined) pc.apiUrl = updates.apiUrl
      if (updates.apiKey !== undefined) pc.apiKey = updates.apiKey
      if (updates.modelName !== undefined) pc.modelName = updates.modelName
      newSettings.platformConfigs = { ...newSettings.platformConfigs, [provider]: pc }
    }

    set({ settings: newSettings });
    await saveSettings(newSettings);
  },

  switchPlatform: async (newProvider: string) => {
    var current = get().settings;
    var oldProvider = current.apiProvider || 'lmstudio'

    // 1. 保存当前平台的配置
    var configs = { ...(current.platformConfigs || DEFAULT_SETTINGS.platformConfigs) }
    if (!configs[oldProvider]) configs[oldProvider] = { apiUrl: '', apiKey: '', modelName: '' }
    configs[oldProvider] = { apiUrl: current.apiUrl, apiKey: current.apiKey, modelName: current.modelName }

    // 2. 加载新平台的配置
    if (!configs[newProvider]) {
      var defaults = DEFAULT_SETTINGS.platformConfigs[newProvider as keyof typeof DEFAULT_SETTINGS.platformConfigs]
      configs[newProvider] = defaults || { apiUrl: '', apiKey: '', modelName: '' }
    }
    var newCfg = configs[newProvider]

    var newSettings: AppSettings = {
      ...current,
      apiProvider: newProvider,
      apiUrl: newCfg.apiUrl,
      apiKey: newCfg.apiKey,
      modelName: newCfg.modelName,
      platformConfigs: configs,
    }

    set({ settings: newSettings, isConnected: false, availableModels: [] })
    await saveSettings(newSettings)
  },

  setConnected: (connected: boolean) => set({ isConnected: connected }),

  setAvailableModels: (models: string[]) => set({ availableModels: models }),
}));
