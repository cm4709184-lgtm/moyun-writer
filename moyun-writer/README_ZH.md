<div align="center">
  <h1>墨韵写作助手</h1>
  <p><strong>AI 驱动的小说创作工具</strong></p>
  <p>
    <img src="https://img.shields.io/badge/版本-1.0.0-gold" alt="版本">
    <img src="https://img.shields.io/badge/许可-MIT-green" alt="许可">
  </p>
</div>

---

## 项目介绍

**墨韵写作助手**是一款面向小说创作者的 AI 辅助写作桌面应用，基于 Electron + React 构建。深度集成 DeepSeek、OpenAI、通义千问等主流大语言模型 API，提供从世界观设定、角色构建、章节大纲到正文写作的全流程智能辅助。

### 核心特色

- **双模式创作**：手动模式（设定完善 → 大纲生成 → 章节写作）与自动模式（一键生成全本）
- **多平台 AI 支持**：支持 LM Studio、DeepSeek、OpenAI、通义千问、Ollama
- **AI 审查润色**：生成后自动检查逻辑漏洞、无铺垫情感描述等叙事问题
- **实时性能监控**：追踪字数、Token 消耗、生成速度、耗时
- **上下文感知**：将已完成章节完整内容发送给 AI
- **上下文超限警告**：实时监控 Token 消耗，超限自动提醒
- **章节导出**：按项目分文件夹，每章独立 TXT 文件
- **会话持久化**：自动创作进度在应用重启后不丢失
- **平台配置隔离**：每个 AI 平台配置独立保存

## 快速开始

### 环境要求
- Node.js >= 18, npm >= 9

### 安装运行
```bash
git clone https://github.com/CM4709184-LGTM/moyun-writer.git
cd moyun-writer
npm install
npm run dev
```

### 构建
```bash
npm run build
npm run build:exe
node scripts/build-distributable.cjs
```

## 开源许可

MIT
