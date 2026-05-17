# Security Policy

## Supported Versions
| Version | Supported |
|---------|-----------|
| 1.0.x   | ✅ Active |

## Reporting
Report vulnerabilities privately via GitHub Issues (not public).

## Security
- API keys stored locally in IndexedDB, never transmitted elsewhere
- `contextIsolation: true` and `nodeIntegration: false` in Electron
- No telemetry or analytics collection
