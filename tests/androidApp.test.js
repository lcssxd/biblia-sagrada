import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchAndroidVersion, isNewerVersion } from '~/utils/androidApp'

describe('versão do app Android', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([
    ['4.2.0', '4.1.0', true],
    ['v4.1.1', '4.1.0', true],
    ['4.10.0', '4.9.1', true],
    ['5.0.0', '4.9.9', true],
    ['4.1.0', '4.1.0', false],
    ['4.0.9', '4.1.0', false],
    ['3.9.9', '4.0.0', false]
  ])('%s é mais nova que %s: %s', (candidate, current, expected) => {
    expect(isNewerVersion(candidate, current)).toBe(expected)
  })

  const respond = (body, ok = true) => vi.stubGlobal('fetch', vi.fn(async () => ({ ok, status: ok ? 200 : 403, json: async () => body })))

  it('só considera releases que já têm o APK', async () => {
    respond({ tag_name: 'v4.2.0', assets: [{ name: 'biblia-sagrada.apk' }] })
    expect(await fetchAndroidVersion()).toBe('4.2.0')
    respond({ tag_name: 'v4.2.0', assets: [] })
    expect(await fetchAndroidVersion()).toBeNull()
  })

  it('falha quando o GitHub não responde bem', async () => {
    respond({}, false)
    await expect(fetchAndroidVersion()).rejects.toThrow('403')
  })
})
