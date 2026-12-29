'use client'

import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { buildCategoryTree } from '@/lib/categoryTree'
import { WEBSITE_SHOP } from '@/routes/WebsiteRoute'

function flattenCategories(categories, parentName = '') {
  return categories.flatMap((category) => [
    { ...category, parentName },
    ...flattenCategories(category.children || [], parentName || category.name),
  ])
}

function StoryItem({ category, activeSlug, tabIndex }) {
  const isActive = activeSlug === category.slug
  return (
    <Link
      href={`${WEBSITE_SHOP}?category=${encodeURIComponent(category.slug)}`}
      tabIndex={tabIndex}
      aria-current={isActive ? 'page' : undefined}
      className="group flex w-[76px] shrink-0 flex-col items-center gap-2 text-center sm:w-[88px]"
    >
      <span className={`relative block size-[68px] rounded-full p-[3px] transition-transform duration-300 group-hover:scale-105 sm:size-[76px] ${isActive ? 'bg-[#a75e70]' : 'bg-gradient-to-br from-[#e6b85e] via-[#c76876] to-[#8b5da4]'}`}>
        <span className="relative block size-full overflow-hidden rounded-full border-[3px] border-[#fffdfb] bg-[#f1e7e2]">
          {category.image?.secure_url ? (
            <Image src={category.image.secure_url} alt="" fill unoptimized sizes="76px" className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center bg-gradient-to-br from-[#f4ded8] to-[#ead8df] font-serif text-lg font-semibold text-[#805564]">
              {category.name.slice(0, 1).toUpperCase()}
            </span>
          )}
        </span>
      </span>
      <span className="w-full truncate text-[11px] font-medium leading-tight text-[#554b49] group-hover:text-[#a75e70] sm:text-xs">{category.name}</span>
      {category.parentName && <span className="-mt-2 w-full truncate text-[9px] text-[#a0918d]">{category.parentName}</span>}
    </Link>
  )
}

export default function ShopCategoryStories() {
  const [categories, setCategories] = useState([])
  const searchParams = useSearchParams()
  const activeSlug = searchParams.get('category') || ''

  useEffect(() => {
    let active = true
    axios.get('/api/category/storefront')
      .then(({ data }) => {
        if (active && data.success) setCategories(buildCategoryTree(data.data || []))
      })
      .catch((error) => console.error('Shop category stories error:', error.message))
    return () => { active = false }
  }, [])

  const stories = useMemo(() => flattenCategories(categories), [categories])
  if (stories.length === 0) return null

  return (
    <section aria-label="Browse all categories" className="relative border-y border-[#efe7e2] bg-[#fffdfb] py-5 sm:py-6">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-12">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-[#a75e70]">Find your style</p>
            <h2 className="mt-1 font-serif text-lg font-semibold text-[#292323] sm:text-xl">Browse categories</h2>
          </div>
          <Link href={WEBSITE_SHOP} className="pb-0.5 text-xs font-semibold text-[#a75e70] underline underline-offset-4">All products</Link>
        </div>

        <div className="category-stories-window overflow-hidden">
          <div className="category-stories-track flex w-max items-start">
            {[0, 1].map((copy) => (
              <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-start gap-4 pr-4 sm:gap-5 sm:pr-5">
                {stories.map((category) => (
                  <StoryItem
                    key={`${copy}-${category._id}`}
                    category={category}
                    activeSlug={activeSlug}
                    tabIndex={copy === 1 ? -1 : undefined}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <style jsx global>{`
        @keyframes shopCategoryStoriesScroll {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .category-stories-track {
          animation: shopCategoryStoriesScroll 38s linear infinite;
        }
        .category-stories-window:hover .category-stories-track,
        .category-stories-window:focus-within .category-stories-track {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .category-stories-track { animation: none; }
        }
      `}</style>
    </section>
  )
}
