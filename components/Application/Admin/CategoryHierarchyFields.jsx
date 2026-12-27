'use client'

import useFetch from '@/hooks/useFetch'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'

export default function CategoryHierarchyFields({ control, currentId }) {
  const { data: response } = useFetch('/api/category?deleteType=SD&size=1000000')
  const categories = response?.success ? response.data : []
  const rootCategories = categories.filter((category) => !category.parentCategory && category._id !== currentId)

  return (
    <div className="mb-5 grid gap-5 sm:grid-cols-2">
      <FormField
        control={control}
        name="department"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Department</FormLabel>
            <FormControl>
              <select {...field} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="men">Men</option>
                <option value="women">Women</option>
                <option value="unisex">Unisex</option>
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="parentCategory"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Parent category (optional)</FormLabel>
            <FormControl>
              <select {...field} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Top-level category</option>
                {rootCategories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name} ({category.department})
                  </option>
                ))}
              </select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  )
}
