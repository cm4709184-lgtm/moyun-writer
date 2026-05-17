const controllers: Set<AbortController> = new Set()

export function registerController(ac: AbortController) {
  controllers.add(ac)
  // 当控制器被中止时，自动从集合中移除
  ac.signal.addEventListener('abort', () => {
    controllers.delete(ac)
  })
}

export function unregisterController(ac: AbortController) {
  controllers.delete(ac)
}

export function setGlobalAbortController(ac: AbortController | null) {
  // 中止并清理旧的控制器
  for (const ctrl of controllers) {
    try { ctrl.abort() } catch {}
  }
  controllers.clear()
  
  if (ac) {
    registerController(ac)
  }
}

export function abortAllGenerations() {
  for (const ac of controllers) {
    try {
      ac.abort()
    } catch {}
  }
  controllers.clear()
}
