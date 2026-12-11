import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useFiltersStore } from '~/stores/filters'

export interface BreadcrumbItem {
  label: string
  route?: any
  active?: boolean
}

export const useMarketplaceBreadcrumbs = () => {
  const route = useRoute()
  const filtersStore = useFiltersStore()

  /**
   * Generate marketplace breadcrumbs using category and subcategory hierarchy.
   *
   * @param currentPageLabel - The label for the current page (e.g., "Products", "Categories")
   * @param currentPageRoute - Optional route for the current page (if it should be clickable)
   */
  const generateBreadcrumbs = (currentPageLabel: string, currentPageRoute?: any): BreadcrumbItem[] => {
    const items: BreadcrumbItem[] = []

    // Get current selections from URL
    const categorySlug = typeof route.query.category === 'string' ? route.query.category : ''
    const subcategorySlug = typeof route.query.subcategory === 'string' ? route.query.subcategory : ''

    // Add Category if selected
    const categoryId = route.query.category_id
    const category = filtersStore.categories.find(c => c.slug === categorySlug) ||
      filtersStore.categories.find(c => String(c.id) === String(categoryId || ''))
    if (category) {
      items.push({
        label: category.name,
        route: {
          path: '/marketplace/products',
          query: {
            category_id: category.id,
            ...(category.slug && { category: category.slug })
          }
        }
      })
    }

    // Add Subcategory if selected
    if (subcategorySlug) {
      const subcategory = filtersStore.subcategories.find(s => s.slug === subcategorySlug)
      if (subcategory) {
        const categoryId = route.query.category_id ||
          filtersStore.categories.find(c => c.slug === categorySlug)?.id
        items.push({
          label: subcategory.name,
          route: { 
            path: '/marketplace/products',
            query: { 
              ...(categorySlug && { category: categorySlug }),
              ...(categoryId && { category_id: categoryId }),
              subcategory: subcategorySlug
            } 
          }
        })
      }
    }

    // Add current page
    items.push({
      label: currentPageLabel,
      route: currentPageRoute,
      active: !currentPageRoute // If no route provided, mark as active
    })

    return items
  }

  /**
   * Computed breadcrumbs for Categories page
   */
  const categoriesBreadcrumbs = computed(() => {
    return generateBreadcrumbs('Categories')
  })

  /**
   * Computed breadcrumbs for Locations page  
   */
  const locationsBreadcrumbs = computed(() => {
    return generateBreadcrumbs('Locations')
  })

  /**
   * Computed breadcrumbs for Subcategories page
   */
  const subcategoriesBreadcrumbs = computed(() => {
    return generateBreadcrumbs('Subcategories')
  })

  /**
   * Computed breadcrumbs for Products page
   */
  const productsBreadcrumbs = computed(() => {
    return generateBreadcrumbs('Products')
  })

  /**
   * Computed breadcrumbs for Search Results
   */
  const searchBreadcrumbs = computed(() => {
    return generateBreadcrumbs('Search Results')
  })

  return {
    generateBreadcrumbs,
    categoriesBreadcrumbs,
    locationsBreadcrumbs, 
    subcategoriesBreadcrumbs,
    productsBreadcrumbs,
    searchBreadcrumbs
  }
}
