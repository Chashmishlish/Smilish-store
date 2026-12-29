// 'use client'
// import useFetch from '@/hooks/useFetch'
// import React, { useEffect, useMemo, useState } from 'react'
// import {
//   Accordion,
//   AccordionContent,
//   AccordionItem,
//   AccordionTrigger,
// } from "@/components/ui/accordion"
// import { Checkbox } from '@/components/ui/checkbox'
// import { Slider } from "@/components/ui/slider"
// import ButtonLoading from '../ButtonLoading'
// import { useRouter, useSearchParams } from 'next/navigation'
// import { WEBSITE_SHOP } from '@/routes/WebsiteRoute'
// import { Button } from '@/components/ui/button'
// import Link from 'next/link'
// import { buildCategoryTree } from '@/lib/categoryTree'

// function CategoryFilterNode({ category, depth, selectedCategory, onToggle }) {
//   return (
//     <li className="mb-3">
//       <label className="flex cursor-pointer items-center space-x-3" style={{ paddingLeft: `${depth * 12}px` }}>
//         <Checkbox
//           onCheckedChange={() => onToggle(category.slug)}
//           checked={selectedCategory.includes(category.slug)}
//         />
//         <span>{category.name}</span>
//       </label>
//       {category.children.length > 0 && (
//         <ul className="mt-3 border-l border-border pl-3">
//           {category.children.map((child) => (
//             <CategoryFilterNode
//               key={child._id}
//               category={child}
//               depth={depth + 1}
//               selectedCategory={selectedCategory}
//               onToggle={onToggle}
//             />
//           ))}
//         </ul>
//       )}
//     </li>
//   )
// }

// const Filter = () => {
//  const searchParams = useSearchParams()
//   const [priceFilter, setPriceFilter] = useState({ minPrice: 0, maxPrice: 3000 })
//   const [selectedCategory, setSelectedCategory] = useState([])
//   const [selectedColor, setSelectedColor] = useState([])
//   const [selectedSize, setSelectedSize] = useState([])

//   const { data: categoryData } = useFetch('/api/category/get-category')
//   const { data: colorData } = useFetch('/api/product-variant/colors')
//   const { data: sizeData } = useFetch('/api/product-variant/size')
//   const categoryTree = useMemo(
//     () => buildCategoryTree(categoryData?.success ? categoryData.data : []),
//     [categoryData]
//   )

//   const urlSearchParams = new URLSearchParams(searchParams.toString())
//   const router = useRouter()

//   useEffect(() => {
//     searchParams.get('category') ? setSelectedCategory(searchParams.get('category').split(',')) : setSelectedCategory([])

//     searchParams.get('size') ? setSelectedSize(searchParams.get('size').split(',')) : setSelectedSize([])

//     searchParams.get('color') ? setSelectedColor(searchParams.get('color').split(',')) : setSelectedColor([])
//   }, [searchParams])


//   const handlePriceChange = (value) => {
//     setPriceFilter({ minPrice: value[0], maxPrice: value[1] })
//   }

//   const handleCategoryFilter = (categorySlug) => {
//     let newSelectedCategory = [...selectedCategory];
//     if (newSelectedCategory.includes(categorySlug)) {
//       newSelectedCategory = newSelectedCategory.filter(cat => cat !== categorySlug);
//     } else {
//       newSelectedCategory.push(categorySlug);
//     }

//     setSelectedCategory(newSelectedCategory)

//     newSelectedCategory.length > 0 ? urlSearchParams.set('category', newSelectedCategory.join(',')) : urlSearchParams.delete('category')

//     router.push(`${WEBSITE_SHOP}?${urlSearchParams}`)
//   }


//   const handleColorFilter = (color) => {
//     let newSelectedColor = [...selectedColor];
//     if (newSelectedColor.includes(color)) {
//       newSelectedColor = newSelectedColor.filter(cat => cat !== color);
//     } else {
//       newSelectedColor.push(color);
//     }

//     setSelectedColor(newSelectedColor)

//     newSelectedColor.length > 0 ? urlSearchParams.set('color', newSelectedColor.join(',')) : urlSearchParams.delete('color')

//     router.push(`${WEBSITE_SHOP}?${urlSearchParams}`)


//   }

//   const handleSizeFilter = (size) => {
//     let newSelectedSize = [...selectedSize];
//     if (newSelectedSize.includes(size)) {
//       newSelectedSize = newSelectedSize.filter(cat => cat !== size);
//     } else {
//       newSelectedSize.push(size);
//     }

//     setSelectedSize(newSelectedSize)

//     newSelectedSize.length > 0 ? urlSearchParams.set('size', newSelectedSize.join(',')) : urlSearchParams.delete('size')

//     router.push(`${WEBSITE_SHOP}?${urlSearchParams}`)
//   }

//   const handlePriceFilter = () => {
//     urlSearchParams.set('minPrice', priceFilter.minPrice)
//     urlSearchParams.set('maxPrice', priceFilter.maxPrice)
//     router.push(`${WEBSITE_SHOP}?${urlSearchParams}`)
//   }

//   return (
//     <div>
//       {searchParams.size > 0 && (
//         <Button type="button" variant="destructive" className="w-full" asChild>
//           <Link href={WEBSITE_SHOP}>
//             Clear Filter
//           </Link>
//         </Button>
//       )}
//       <Accordion type="multiple" defaultValue={['1', '2', '3', '4']}>
//         <AccordionItem value="1">
//           <AccordionTrigger className="uppercase font-semibold hover:no-underline">category</AccordionTrigger>
//           <AccordionContent>
//             <div className='max-h-48 overflow-auto'>
//               <ul>
//                 {categoryTree.map((category) => (
//                   <CategoryFilterNode
//                     key={category._id}
//                     category={category}
//                     depth={0}
//                     selectedCategory={selectedCategory}
//                     onToggle={handleCategoryFilter}
//                   />
//                 ))}
//               </ul>
//             </div>
//           </AccordionContent>
//         </AccordionItem>
//         <AccordionItem value="2">
//           <AccordionTrigger className="uppercase font-semibold hover:no-underline">color</AccordionTrigger>
//           <AccordionContent>
//             <div className='max-h-48 overflow-auto'>
//               <ul>
//                 {colorData && colorData.success && colorData.data.map((color) => (
//                   <li key={color} className='mb-3'>
//                     <label className='flex items-center space-x-3 cursor-pointer'>
//                       <Checkbox
//                         onCheckedChange={() => handleColorFilter(color)}
//                         checked={selectedColor.includes(color)}
//                       />
//                       <span>{color}</span>
//                     </label>
//                   </li>
//                 ))}
//               </ul>

//             </div>
//           </AccordionContent>
//         </AccordionItem>
//         <AccordionItem value="3">
//           <AccordionTrigger className="uppercase font-semibold hover:no-underline">size</AccordionTrigger>
//           <AccordionContent>
//             <div className='max-h-48 overflow-auto'>
//               <ul>
//                 {sizeData && sizeData.success && sizeData.data.map((size) => (
//                   <li key={size} className='mb-3'>
//                     <label className='flex items-center space-x-3 cursor-pointer'>
//                       <Checkbox
//                         onCheckedChange={() => handleSizeFilter(size)}
//                         checked={selectedSize.includes(size)}
//                       />
//                       <span>{size}</span>
//                     </label>
//                   </li>
//                 ))}
//               </ul>

//             </div>
//           </AccordionContent>
//         </AccordionItem>
//         <AccordionItem value="4">
//           <AccordionTrigger className="uppercase font-semibold hover:no-underline">price</AccordionTrigger>
//           <AccordionContent>
//             <Slider defaultValue={[0, 3000]} max={3000} step={1} onValueChange=
//               {handlePriceChange} />
//             <div className='flex justify-between items-center pt-2'>
//               <span>{priceFilter.minPrice.toLocaleString('en-PK', { style: 'currency', currency: 'PKR' })}</span>
//               <span>{priceFilter.maxPrice.toLocaleString('en-PK', { style: 'currency', currency: 'PKR' })}</span>
//             </div>

//             <div className='mt-4'>
//               <ButtonLoading onClick={handlePriceFilter}
//                 type="button"
//                 text="Filter Price"
//                 className="rounded-full bg-gradient-to-r from-primary via-primary/80 to-primary/60 text-white px-6 py-2 shadow-lg hover:opacity-90 transition"
//               />


//             </div>
//           </AccordionContent>
//         </AccordionItem>
//       </Accordion>
//     </div>
//   )
// }

// export default Filter
// // $ npx shadcn@latest add accordion
// //npx shadcn@latest add slider


'use client'

import useFetch from '@/hooks/useFetch'
import React, { useEffect, useMemo, useState } from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import ButtonLoading from '../ButtonLoading'
import { useRouter, useSearchParams } from 'next/navigation'
import { WEBSITE_SHOP } from '@/routes/WebsiteRoute'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { buildCategoryTree } from '@/lib/categoryTree'

const MIN_PRICE = 250
const MAX_PRICE = 100000

function CategoryFilterNode({
  category,
  depth,
  selectedCategory,
  onToggle,
}) {
  return (
    <li className="mb-3">
      <label
        className="flex cursor-pointer items-center gap-3"
        style={{ paddingLeft: `${depth * 12}px` }}
      >
        <Checkbox
          onCheckedChange={() => onToggle(category.slug)}
          checked={selectedCategory.includes(category.slug)}
        />

        <span className="text-sm text-[#554b4b]">
          {category.name}
        </span>
      </label>

      {category.children.length > 0 && (
        <ul className="mt-3 border-l border-[#e9dfdf] pl-3">
          {category.children.map((child) => (
            <CategoryFilterNode
              key={child._id}
              category={child}
              depth={depth + 1}
              selectedCategory={selectedCategory}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

const Filter = () => {
  const searchParams = useSearchParams()
  const router = useRouter()

  const [priceFilter, setPriceFilter] = useState({
    minPrice: MIN_PRICE,
    maxPrice: MAX_PRICE,
  })

  const [selectedCategory, setSelectedCategory] = useState([])
  const [selectedColor, setSelectedColor] = useState([])
  const [selectedSize, setSelectedSize] = useState([])

  const { data: categoryData } = useFetch('/api/category/get-category')
  const { data: colorData } = useFetch('/api/product-variant/colors')
  const { data: sizeData } = useFetch('/api/product-variant/size')

  const categoryTree = useMemo(
    () => buildCategoryTree(categoryData?.success ? categoryData.data : []),
    [categoryData]
  )

  // Keep selected filters in sync with the URL
  useEffect(() => {
    setSelectedCategory(
      searchParams.get('category')?.split(',') || []
    )

    setSelectedSize(
      searchParams.get('size')?.split(',') || []
    )

    setSelectedColor(
      searchParams.get('color')?.split(',') || []
    )

    setPriceFilter({
      minPrice: Number(searchParams.get('minPrice')) || MIN_PRICE,
      maxPrice: Number(searchParams.get('maxPrice')) || MAX_PRICE,
    })
  }, [searchParams])

  const updateUrl = (params) => {
    const query = params.toString()
    router.push(query ? `${WEBSITE_SHOP}?${query}` : WEBSITE_SHOP)
  }

  const handleCategoryFilter = (categorySlug) => {
    const params = new URLSearchParams(searchParams.toString())

    const updated = selectedCategory.includes(categorySlug)
      ? selectedCategory.filter((item) => item !== categorySlug)
      : [...selectedCategory, categorySlug]

    setSelectedCategory(updated)

    updated.length
      ? params.set('category', updated.join(','))
      : params.delete('category')

    updateUrl(params)
  }

  const handleColorFilter = (color) => {
    const params = new URLSearchParams(searchParams.toString())

    const updated = selectedColor.includes(color)
      ? selectedColor.filter((item) => item !== color)
      : [...selectedColor, color]

    setSelectedColor(updated)

    updated.length
      ? params.set('color', updated.join(','))
      : params.delete('color')

    updateUrl(params)
  }

  const handleSizeFilter = (size) => {
    const params = new URLSearchParams(searchParams.toString())

    const updated = selectedSize.includes(size)
      ? selectedSize.filter((item) => item !== size)
      : [...selectedSize, size]

    setSelectedSize(updated)

    updated.length
      ? params.set('size', updated.join(','))
      : params.delete('size')

    updateUrl(params)
  }

  const handlePriceChange = (value) => {
    setPriceFilter({
      minPrice: value[0],
      maxPrice: value[1],
    })
  }

  const handlePriceFilter = () => {
    const params = new URLSearchParams(searchParams.toString())

    params.set('minPrice', priceFilter.minPrice)
    params.set('maxPrice', priceFilter.maxPrice)

    updateUrl(params)
  }

  return (
    <div className="text-[#403737]">

      {/* Clear filters */}
      {searchParams.size > 0 && (
        <Button
          type="button"
          variant="destructive"
          className="mb-4 w-full rounded-lg"
          asChild
        >
          <Link href={WEBSITE_SHOP}>
            Clear All Filters
          </Link>
        </Button>
      )}

      <Accordion
        type="multiple"
        defaultValue={['1', '2', '3', '4']}
        className="w-full"
      >

        {/* Categories */}
        <AccordionItem value="1">
          <AccordionTrigger className="text-xs font-semibold uppercase tracking-[0.15em] hover:no-underline">
            Category
          </AccordionTrigger>

          <AccordionContent>
            <div className="max-h-48 overflow-auto">
              <ul>
                {categoryTree.map((category) => (
                  <CategoryFilterNode
                    key={category._id}
                    category={category}
                    depth={0}
                    selectedCategory={selectedCategory}
                    onToggle={handleCategoryFilter}
                  />
                ))}
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Colors */}
        <AccordionItem value="2">
          <AccordionTrigger className="text-xs font-semibold uppercase tracking-[0.15em] hover:no-underline">
            Color
          </AccordionTrigger>

          <AccordionContent>
            <div className="max-h-48 overflow-auto">
              <ul>
                {colorData?.success &&
                  colorData.data.map((color) => (
                    <li key={color} className="mb-3">
                      <label className="flex cursor-pointer items-center gap-3">
                        <Checkbox
                          onCheckedChange={() => handleColorFilter(color)}
                          checked={selectedColor.includes(color)}
                        />

                        <span className="text-sm">{color}</span>
                      </label>
                    </li>
                  ))}
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Sizes */}
        <AccordionItem value="3">
          <AccordionTrigger className="text-xs font-semibold uppercase tracking-[0.15em] hover:no-underline">
            Size
          </AccordionTrigger>

          <AccordionContent>
            <div className="max-h-48 overflow-auto">
              <ul>
                {sizeData?.success &&
                  sizeData.data.map((size) => (
                    <li key={size} className="mb-3">
                      <label className="flex cursor-pointer items-center gap-3">
                        <Checkbox
                          onCheckedChange={() => handleSizeFilter(size)}
                          checked={selectedSize.includes(size)}
                        />

                        <span className="text-sm">{size}</span>
                      </label>
                    </li>
                  ))}
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Price */}
        <AccordionItem value="4">
          <AccordionTrigger className="text-xs font-semibold uppercase tracking-[0.15em] hover:no-underline">
            Price Range
          </AccordionTrigger>

          <AccordionContent>
            <Slider
              value={[priceFilter.minPrice, priceFilter.maxPrice]}
              min={MIN_PRICE}
              max={MAX_PRICE}
              step={250}
              onValueChange={handlePriceChange}
              className="mt-4"
            />

            <div className="flex items-center justify-between gap-2 pt-4 text-xs font-medium">
              <span>
                {priceFilter.minPrice.toLocaleString('en-PK', {
                  style: 'currency',
                  currency: 'PKR',
                  maximumFractionDigits: 0,
                })}
              </span>

              <span>
                {priceFilter.maxPrice.toLocaleString('en-PK', {
                  style: 'currency',
                  currency: 'PKR',
                  maximumFractionDigits: 0,
                })}
              </span>
            </div>

            <div className="mt-5">
              <ButtonLoading
                onClick={handlePriceFilter}
                type="button"
                text="Apply Price"
                className="w-full rounded-full bg-[#292323] px-6 py-2 text-white shadow-sm transition hover:bg-[#a77e83]"
              />
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  )
}

export default Filter
