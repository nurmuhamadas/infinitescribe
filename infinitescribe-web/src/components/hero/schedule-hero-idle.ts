export function scheduleHeroIdle(
  callback: () => void,
  afterLoad = false,
): void {
  const runIdle = () => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(callback, { timeout: 1500 })
    } else {
      globalThis.setTimeout(callback, 120)
    }
  }

  if (!afterLoad) {
    runIdle()
    return
  }

  if (document.readyState === 'complete') {
    window.requestAnimationFrame(runIdle)
  } else {
    window.addEventListener(
      'load',
      () => {
        window.requestAnimationFrame(runIdle)
      },
      { once: true },
    )
  }
}
