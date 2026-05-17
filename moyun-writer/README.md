<div align="center">
  <h1>墨韵写作助手</h1>
  <p><strong>Mòyùn Writer</strong> — AI-Powered Novel Writing Assistant</p>
  <p>
    <a href="./README_ZH.md">中文版</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/version-1.0.0-gold" alt="Version">
    <img src="https://img.shields.io/badge/license-MIT-green" alt="License">
    <img src="https://img.shields.io/badge/React-18-61DAFB" alt="React">
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6" alt="TypeScript">
    <img src="https://img.shields.io/badge/Electron-42-47848F" alt="Electron">
  </p>
</div>

---

## About

**Mòyùn Writer** is an AI-powered desktop novel writing application built with Electron and React. It integrates multiple large language model APIs (OpenAI-compatible, DeepSeek, Qwen, Ollama, etc.) to provide full-process intelligent assistance — from worldbuilding and character design to chapter outlining and prose writing.

### Features

- **Dual Modes**: Manual (refine → outline → write) and Auto (one-click full novel generation)
- **Multi-Platform AI**: Supports LM Studio, OpenAI, DeepSeek, Tongyi (Qwen), Ollama
- **AI Review & Polish**: Auto-checks for logic flaws and narrative consistency
- **Real-Time Performance Monitor**: Tracks tokens, speed, and elapsed time
- **Context-Aware**: Sends complete previous chapters for character/plot consistency
- **Context Limit Warning**: Monitors token consumption against user-set limit
- **Chapter Export**: Exports as individual .txt files by project folder
- **Session Persistence**: Auto-writer progress survives app restarts
- **Platform Config Isolation**: Each provider's API key/URL/model saved independently

## Quick Start

### Prerequisites
- Node.js >= 18, npm >= 9

### Install & Run
```bash
git clone https://github.com/CM4709184-LGTM/moyun-writer.git
cd moyun-writer
npm install
npm run dev
```

### Build
```bash
npm run build
npm run build:exe
node scripts/build-distributable.cjs
```

## Tech Stack

React 18, TypeScript 5.8, Vite 6, Tailwind CSS 3.4, Zustand 5, Electron 42, IndexedDB

## License

MIT
