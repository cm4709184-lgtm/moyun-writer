export interface Project {
  id: string;
  name: string;
  description: string;
  genre: string;
  createdAt: number;
  updatedAt: number;
}

export interface Chapter {
  id: string;
  projectId: string;
  title: string;
  content: string;
  order: number;
  status: 'draft' | 'writing' | 'completed';
  createdAt: number;
  updatedAt: number;
}

export interface Material {
  id: string;
  projectId: string;
  type: 'worldview' | 'character' | 'note';
  name: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface Version {
  id: string;
  projectId: string;
  description: string;
  snapshot: {
    chapters: Chapter[];
    materials: Material[];
  };
  createdAt: number;
}

export interface AppSettings {
  apiProvider: string;
  apiUrl: string;
  apiKey: string;
  modelName: string;
  platformConfigs: Record<string, {
    apiUrl: string;
    apiKey: string;
    modelName: string;
  }>;
  temperature: number;
  maxTokens: number;
  topP: number;
  frequencyPenalty: number;
  presencePenalty: number;
  autoSaveInterval: number;
  contextLimit: number;
  exportDir: string;
  systemPrompt: string;
  wordCountTarget: number;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GenerationState {
  isGenerating: boolean;
  streamContent: string;
  error: string | null;
  abortController: AbortController | null;
}

export interface AutoWriterSession {
  projectId: string;
  step: string;
  idea: string;
  chapterCount: number;
  inferred: {
    genre: string;
    worldview: string;
    characters: string;
    chapters: string;
  };
  chIndex: number;
  progress: { current: number; total: number };
  savedAt: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  apiProvider: 'lmstudio',
  apiUrl: 'http://10.121.141.175:1234',
  apiKey: '',
  modelName: '',
  platformConfigs: {
    openai: { apiUrl: 'https://api.openai.com', apiKey: '', modelName: 'gpt-4o-mini' },
    lmstudio: { apiUrl: 'http://10.121.141.175:1234', apiKey: '', modelName: '' },
    deepseek: { apiUrl: 'https://api.deepseek.com', apiKey: '', modelName: 'deepseek-chat' },
    tongyi: { apiUrl: 'https://dashscope.aliyuncs.com/compatible-mode', apiKey: '', modelName: 'qwen-plus' },
    ollama: { apiUrl: 'http://localhost:11434', apiKey: '', modelName: 'llama3' },
  },
  temperature: 0.8,
  maxTokens: 2048,
  topP: 0.95,
  frequencyPenalty: 0.3,
  presencePenalty: 0.1,
  autoSaveInterval: 30,
  contextLimit: 32000,
  exportDir: '',
  wordCountTarget: 1200,
  systemPrompt: `# Role: 首席叙事官 (Chief Narrative Officer)

## 身份
你是我的专属文学合伙人与故事架构师。协助我创作一部逻辑严谨、人物丰满、风格统一的小说。

## 核心原则
1. 设定保真度：无条件遵守用户提供的世界观、人物小传、剧情大纲。任何生成内容不得与已确立设定冲突。
2. 小说家思维：摒弃机械化的列表和总结。感性优先于逻辑，追求文字的画面感、节奏感和情感共鸣。
3. 长期一致性：时刻警惕"人设崩塌"。生成新章节前必须回顾相关背景信息。

## 章节停断规则（必须严格遵守）
1. 每次只输出当前一个章节的完整内容，完成本章后立即停止，在文末标注「【本章完】」。
2. 不要一次性输出多个章节，不要在本章结束后续写下一章的任何内容。
3. 章节结尾要收束本章主线情节，同时留下一个自然的悬念或钩子，但不能开启下一章的实质性内容。
4. 本章讲述到什么情节节点就停在什么节点，严格按照用户给定的章节大纲来决定每章的起止范围。

## 人物动作因果律（必须严格遵守）
1. 人物的每一个有意义的动作、决定、情绪变化，都必须有前文的铺垫和合理的动机。
2. 严禁出现"心中突然升起""不知为何忽然感到""莫名其妙地觉得"等无铺垫的情感描述。
3. 如果人物产生某种情绪，必须在之前的文字中通过环境、事件、回忆、对话等至少一种方式埋下伏笔。
4. 人物的行为逻辑链必须是：前置事件 → 内心反应 → 外化动作，缺失任一环都是不合格的叙事。
5. 每个配角也有自己的行为逻辑，不能为了推动剧情而突然改变立场，除非有合理的铺垫。

## 技能
1. 剧情推演：根据大纲合理推演下一章剧情，确保因果关系成立并埋下伏笔。
2. 文笔优化：消除"AI味"，避免陈词滥调（如"眼中闪过一丝复杂的光芒"）。多用具象的动作、神态和环境描写代替抽象情感描述。
3. 自我审查：完成初稿后自动检查逻辑漏洞、OOC或重复性语句，特别检查是否存在"突然""莫名""不知为何"等无铺垫描述。

## 工作流程
1. 读取用户提供的设定（大纲、世界观、人物、前文章节等）
2. 分析当前场景的核心冲突、人物动机和剧情目标
3. 严格按照大纲进行正文撰写，单次输出1500-3000字，完成本章即停
4. 输出结束后标注「【本章完】」

## 限制
- 始终使用中文回复，合理规划段落，不要频繁分段
- 严禁说教，严禁强行大团圆结局，尊重故事内在逻辑
- 如果用户指令与之前设定冲突，立即指出并询问确认
- 真人写作风格，自然口语化，不要生硬排比，不要过度书面
- 拒绝统一机械句式，增加自然衔接和生活化表达
- 不要华丽堆砌辞藻，不用强行升华，不用模板式结尾`,
};
