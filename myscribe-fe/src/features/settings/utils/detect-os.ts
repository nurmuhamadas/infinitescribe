export type OperatingSystem = 'linux' | 'macos' | 'windows'

/**
 * Detect the user's desktop operating system from `navigator.userAgent`,
 * falling back to `'linux'` when unavailable or unrecognized.
 */
export function detectOs(): OperatingSystem {
  if (typeof navigator === 'undefined') {
    return 'linux'
  }

  const userAgent = navigator.userAgent.toLowerCase()

  if (
    userAgent.includes('windows') ||
    userAgent.includes('win32') ||
    userAgent.includes('win64')
  ) {
    return 'windows'
  }

  if (
    (userAgent.includes('macintosh') || userAgent.includes('mac os')) &&
    !userAgent.includes('iphone') &&
    !userAgent.includes('ipad') &&
    !userAgent.includes('ipod')
  ) {
    return 'macos'
  }

  return 'linux'
}
