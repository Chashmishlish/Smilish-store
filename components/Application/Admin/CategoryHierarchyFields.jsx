'use client'

import useFetch from '@/hooks/useFetch'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'

function categoryPath(category, categoriesById) {
  const parts = [category.name]
  const visited = new Set([String(category._id)])
  let parentId = category.parentCategory

  while (parentId) {
    const parentKey = String(parentId)
    if (visited.has(parentKey)) break
    visited.add(parentKey)
    const parent = categoriesById.get(parentKey)
    if (!parent) break
    parts.push(parent.name)
    parentId = parent.parentCategory
  }

  return parts.reverse().join(' / ')
}

export default function CategoryHierarchyFields({ control, currentId, required = false }) {
  const { data: response } = useFetch('/api/category?deleteType=SD&size=1000000')
  const categories = response?.success ? response.data : []
  const categoriesById = new Map(categories.map((category) => [String(category._id), category]))

  const excludedIds = new Set()
  if (currentId) {
    excludedIds.add(String(currentId))
    let foundDescendant = true
    while (foundDescendant) {
      foundDescendant = false
      for (const category of categories) {
        const categoryId = String(category._id)
        if (
          !excludedIds.has(categoryId) &&
          category.parentCategory &&
          excludedIds.has(String(category.parentCategory))
        ) {
          excludedIds.add(categoryId)
          foundDescendant = true
        }
      }
    }
  }

  return (
    <FormField
      control={control}
      name="parentCategory"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Parent Category</FormLabel>
          <FormControl>
            <select
              {...field}
              required={required}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {!required && <option value="">Top-level category</option>}
              {categories
                .filter((category) => !excludedIds.has(String(category._id)))
                .sort((left, right) => (
                  categoryPath(left, categoriesById).localeCompare(categoryPath(right, categoriesById))
                ))
                .map((category) => (
                  <option key={category._id} value={category._id}>
                    {categoryPath(category, categoriesById)}
                  </option>
                ))}
            </select>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
