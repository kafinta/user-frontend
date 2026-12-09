import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCustomFetch } from '../../app/composables/useCustomFetch'
import { useNotifications } from '../../app/composables/useNotifications'

vi.mock('../../app/composables/useCustomFetch', () => ({
  useCustomFetch: vi.fn()
}))

describe('useNotifications endpoints', () => {
  afterEach(() => {
    useNotifications().reset()
    vi.clearAllMocks()
  })

  it('uses the user-wide notification endpoints', async () => {
    vi.mocked(useCustomFetch).mockResolvedValue({
      data: { notifications: [], unread_count: 0 }
    } as never)

    const notifications = useNotifications()
    await notifications.fetchNotifications()
    await notifications.fetchUnreadCount()
    await notifications.markRead(12)
    await notifications.markAllRead()
    await notifications.removeNotification(12)

    expect(useCustomFetch).toHaveBeenNthCalledWith(
      1,
      '/api/notifications?per_page=20',
      expect.objectContaining({ method: 'GET' })
    )
    expect(useCustomFetch).toHaveBeenNthCalledWith(
      2,
      '/api/notifications/unread-count',
      expect.objectContaining({ method: 'GET' })
    )
    expect(useCustomFetch).toHaveBeenNthCalledWith(
      3,
      '/api/notifications/12/read',
      expect.objectContaining({ method: 'POST' })
    )
    expect(useCustomFetch).toHaveBeenNthCalledWith(
      4,
      '/api/notifications/mark-all-read',
      expect.objectContaining({ method: 'POST' })
    )
    expect(useCustomFetch).toHaveBeenNthCalledWith(
      5,
      '/api/notifications/12',
      expect.objectContaining({ method: 'DELETE' })
    )
  })

  it('loads and saves per-notification email and in-app preferences', async () => {
    const preferenceMap = {
      order_placed: { email_enabled: true, app_enabled: true },
      order_shipped: { email_enabled: false, app_enabled: true }
    }
    vi.mocked(useCustomFetch).mockResolvedValue({
      data: { preferences: preferenceMap }
    } as never)

    const notifications = useNotifications()
    expect(await notifications.fetchPreferences()).toBe(true)
    expect(notifications.preferences.value).toEqual(preferenceMap)

    expect(await notifications.updatePreferences(preferenceMap)).toBe(true)
    expect(useCustomFetch).toHaveBeenNthCalledWith(
      1,
      '/api/notifications/preferences',
      expect.objectContaining({ method: 'GET' })
    )
    expect(useCustomFetch).toHaveBeenNthCalledWith(
      2,
      '/api/notifications/preferences',
      expect.objectContaining({
        method: 'PUT',
        body: { preferences: preferenceMap }
      })
    )
  })
})
