import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCustomFetch } from '../../app/composables/useCustomFetch'
import { useFiltersStore } from '../../app/stores/filters'

vi.mock('../../app/composables/useCustomFetch', () => ({
  useCustomFetch: vi.fn()
}))

describe('useFiltersStore.fetchLocations', () => {
  const cachedLocations: { id: number; name: string; image_path: string }[] = []
  const refreshedLocations = [
    { id: 2, name: 'Living Room', image_path: 'living.jpg' }
  ]
  const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn()
  }

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    localStorageMock.getItem.mockReturnValue(JSON.stringify({
      data: cachedLocations,
      timestamp: Date.now()
    }))
    vi.stubGlobal('localStorage', localStorageMock)
    vi.mocked(useCustomFetch).mockImplementation(async <T>() => ({
      data: refreshedLocations
    } as T))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('does not let an empty cache suppress the locations API request', async () => {
    const filtersStore = useFiltersStore()

    await filtersStore.fetchLocations()

    expect(useCustomFetch).toHaveBeenCalledTimes(1)
    expect(useCustomFetch).toHaveBeenCalledWith('/api/locations')
    expect(filtersStore.locations).toEqual([
      { ...refreshedLocations[0], slug: 'living-room' }
    ])
  })

  it('bypasses populated state and cache when explicitly refreshed', async () => {
    const filtersStore = useFiltersStore()
    localStorageMock.getItem.mockReturnValue(JSON.stringify({
      data: [{ id: 1, name: 'Old Room', image_path: 'old.jpg' }],
      timestamp: Date.now()
    }))

    await filtersStore.fetchLocations({ force: true })

    expect(useCustomFetch).toHaveBeenCalledTimes(1)
    expect(filtersStore.locations).toEqual([
      { ...refreshedLocations[0], slug: 'living-room' }
    ])
  })
})

describe('useFiltersStore catalogue API paths', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.mocked(useCustomFetch)
      .mockResolvedValueOnce({ data: [] } as never)
      .mockResolvedValueOnce({ data: { subcategories: [] } } as never)
      .mockResolvedValueOnce({ data: { subcategory: { id: 25, name: 'Sofas' } } } as never)
  })

  it('requests categories and subcategories without trailing slashes', async () => {
    const filtersStore = useFiltersStore()

    await filtersStore.fetchCategories()
    await filtersStore.fetchSubcategories(25)
    await filtersStore.fetchSubcategoryDetails(25)

    expect(useCustomFetch).toHaveBeenNthCalledWith(1, '/api/categories')
    expect(useCustomFetch).toHaveBeenNthCalledWith(
      2,
      '/api/subcategories?category_id=25'
    )
    expect(useCustomFetch).toHaveBeenNthCalledWith(3, '/api/subcategories/25')
  })
})
