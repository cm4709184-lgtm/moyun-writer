# Contributing to 墨韵写作助手

## Pull Requests
1. Fork from `main`
2. Run checks: `npm run check`, `npm run lint`, `npm run build`
3. Use conventional commits: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`
4. Update CHANGELOG.md under `[Unreleased]`

## Development
```bash
git clone https://github.com/CM4709184-LGTM/moyun-writer.git
cd moyun-writer
npm install
npm run dev
```

## Code Style
- TypeScript strict mode, avoid `any`
- Functional components with hooks
- Zustand for global state
- Tailwind utility classes preferred
