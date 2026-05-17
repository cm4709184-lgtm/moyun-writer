# Changelog

## [1.0.0] — 2025-05-17

### Added
- Multi-Platform AI Adapter Layer (OpenAI, DeepSeek, LM Studio, Tongyi, Ollama)
- Platform Configuration Isolation (each provider saves own config independently)
- AI Review & Polish Pipeline (write → review → polish → confirm)
- Chapter Export (native directory picker → per-chapter .txt files)
- Context Monitoring (real-time token consumption + progress bar + limit warning)
- Performance Monitor (words, tokens, tok/s, elapsed time)
- Word Count Slider in Auto-Writer compose UI
- Expanded Project Sidebar (64px → 208px with context info)
- Writing Area dark theme
- Tab order: Refine → Outline → Write → Auto
- MIT License + PDF user manual (14-page A4)

### Fixed
- Connection status inconsistency (Workspace now passes full settings object)
- Hardcoded "LM Studio" label in TopBar (dynamic provider name)
- Auto-Writer chapter status (all confirmed chapters set to 'completed')
- Context in write mode (full chapter content instead of 200-char preview)
- Build tree-shaking (adapter registration eliminated by Vite/Rollup)
