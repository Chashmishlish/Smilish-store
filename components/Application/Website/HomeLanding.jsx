'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import axios from 'axios'
import { ArrowDownRight, ArrowRight, BadgeCheck, Heart, Sparkles } from 'lucide-react'
import ProductBox from './ProductBox'
import heroFallback from '@/public/assests/images/Slider1.png'
import { WEBSITE_SHOP } from '@/routes/WebsiteRoute'
import { isVideoMediaUrl } from '@/lib/media'
import { buildCategoryTree } from '@/lib/categoryTree'

function CategoryCircleBranch({ category, depth = 0 }) {
  const children = category.children
  const imageUrl = category.image?.secure_url

  return (
    <div className={`min-w-0 ${depth > 0 ? 'border-l border-[#eeece7] pl-3' : ''}`}>
      <Link
        href={`${WEBSITE_SHOP}?category=${encodeURIComponent(category.slug)}`}
        className="group flex min-w-0 flex-col items-center gap-2 text-center"
      >
        <span className={`relative overflow-hidden rounded-full bg-[#f1eee8] ${depth === 0 ? 'size-20 sm:size-24' : 'size-16 sm:size-20'}`}>
          {imageUrl && !isVideoMediaUrl(imageUrl) && (
            <Image
              src={imageUrl}
              alt={category.image?.alt || category.name}
              fill
              unoptimized
              sizes={depth === 0 ? '96px' : '80px'}
              className="object-cover transition duration-500 group-hover:scale-105"
            />
          )}
        </span>
        <span className="text-xs font-medium text-gray-700 group-hover:text-[#a75e70] sm:text-sm">
          {category.name}
        </span>
      </Link>
      {children.length > 0 && (
        <div className={`mt-4 grid grid-cols-2 gap-3 ${depth === 0 ? 'sm:grid-cols-3' : ''}`}>
          {children.map((child) => (
            <CategoryCircleBranch key={child._id} category={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function HomeLanding() {
  const [homepage, setHomepage] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    axios.get('/api/homepage')
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || 'Homepage could not be loaded.')
        if (active) setHomepage(data.data)
      })
      .catch((fetchError) => {
        if (active) setError(fetchError.message || 'Homepage could not be loaded.')
      })
    return () => { active = false }
  }, [])

  const settings = homepage?.settings
  const heroUrl = settings?.heroMedia?.secure_url
  const heroImage = heroUrl && !isVideoMediaUrl(heroUrl) ? heroUrl : heroFallback
  const rootCategories = buildCategoryTree(homepage?.categories || [])

  return (
    <div className="bg-[#faf9f6] text-[#20211f]">
      <section className="mx-auto max-w-[1440px] px-4 pb-8 pt-5 sm:px-7 sm:pb-12 lg:px-12 lg:pt-8">
        <div className="relative isolate aspect-video overflow-hidden rounded-[1.25rem] bg-[#eee8df] sm:rounded-[1.75rem]">
          <Image
            src={heroImage}
            alt={settings?.heroMedia?.alt || 'Smilish seasonal collection'}
            fill
            priority
            unoptimized={heroImage === heroUrl}
            sizes="100vw"
            className="absolute inset-0 -z-20 object-cover object-[58%_center]"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#161715]/75 via-[#161715]/35 to-transparent" />
          <div className="flex h-full flex-col justify-center px-4 text-white sm:justify-end sm:px-10 sm:pb-10 sm:pt-12 lg:max-w-[58%] lg:px-16 lg:pb-14">
            <span className="mb-2 flex w-fit items-center gap-1.5 rounded-full border border-white/35 bg-white/10 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] backdrop-blur sm:mb-5 sm:gap-2 sm:px-4 sm:py-2 sm:text-xs sm:tracking-[0.2em]">
              <Sparkles size={12} className="sm:size-[14px]" /> {settings?.eyebrow || 'The new season is here'}
            </span>
            <h1 className="max-w-3xl text-2xl font-semibold leading-[1.04] tracking-tight sm:text-5xl lg:text-7xl">
              {settings?.headline || 'Find your kind of everyday.'}
            </h1>
            <p className="mt-4 hidden max-w-lg text-sm leading-6 text-white/85 sm:block sm:text-base sm:leading-7">
              {settings?.description || 'Thoughtful fits, feel-good essentials, and the little details that make an outfit yours.'}
            </p>
            <Link
              href={settings?.buttonHref || WEBSITE_SHOP}
              className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-[#20211f] transition hover:bg-[#f5b2c1] sm:mt-7 sm:gap-3 sm:px-6 sm:py-3.5 sm:text-sm"
            >
              {settings?.buttonLabel || 'Explore the collection'} <ArrowRight size={15} className="sm:size-[17px]" />
            </Link>
            <div className="mt-8 hidden items-center gap-2 text-xs text-white/80 sm:flex">
              <span className="h-px w-8 bg-white/70" /> Shop your way, every day
            </div>
          </div>
          <div className="absolute bottom-6 right-6 hidden h-14 w-14 items-center justify-center rounded-full border border-white/60 text-white sm:flex">
            <ArrowDownRight size={22} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pb-12 sm:px-7 lg:px-12 lg:pb-20">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a75e70]">A good place to start</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Shop by category</h2>
          </div>
          <Link href={WEBSITE_SHOP} className="hidden items-center gap-2 pb-1 text-sm font-medium underline underline-offset-4 sm:flex">
            See everything <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rootCategories.map((rootCategory) => {
            const rootImage = rootCategory.image?.secure_url
            return (
              <article key={rootCategory._id} className="overflow-hidden rounded-2xl bg-white shadow-sm">
                <Link href={`${WEBSITE_SHOP}?category=${encodeURIComponent(rootCategory.slug)}`}
                  className="group relative flex min-h-56 items-end overflow-hidden bg-[#e8dfd5] p-5 text-white sm:min-h-64">
                  {rootImage && !isVideoMediaUrl(rootImage) && (
                    <Image src={rootImage} alt={rootCategory.image?.alt || rootCategory.name}
                      fill unoptimized sizes="(min-width: 1024px) 33vw, 100vw"
                      className="object-cover transition duration-700 group-hover:scale-[1.04]" />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                  <span className="relative text-2xl font-semibold sm:text-3xl">{rootCategory.name}</span>
                </Link>
                {rootCategory.children.length > 0 && (
                  <div className="grid grid-cols-3 gap-3 p-4">
                    {rootCategory.children.map((category) => (
                      <CategoryCircleBranch key={category._id} category={category} />
                    ))}
                  </div>
                )}
              </article>
            )
          })}
          {!rootCategories.length && (
            <p className="col-span-full py-8 text-center text-sm text-gray-500">No categories available.</p>
          )}
        </div>
        <Link href={WEBSITE_SHOP} className="mt-5 flex items-center justify-center gap-2 rounded-full border border-[#dedbd5] py-3 text-sm font-medium sm:hidden">
          Browse all products <ArrowRight size={16} />
        </Link>
      </section>

      <section className="border-y border-[#ece9e3] bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-12">
          <div className="mb-7 flex items-end justify-between gap-4 sm:mb-9">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a75e70]">Picked for you</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Fresh finds</h2>
            </div>
            <Link href={WEBSITE_SHOP} className="inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          {homepage?.products?.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {homepage.products.slice(0, 4).map((product) => <ProductBox key={product._id} product={product} />)}
            </div>
          ) : error ? (
            <p role="status" className="py-8 text-center text-sm text-gray-500">{error}</p>
          ) : (
            <p className="py-8 text-center text-sm text-gray-500">New arrivals are on their way.</p>
          )}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-5 px-4 py-12 sm:grid-cols-3 sm:px-7 sm:py-16 lg:px-12">
        {[
          { title: 'Made to feel good', text: 'Styles you will reach for, season after season.', icon: Sparkles },
          { title: 'Easy, thoughtful shopping', text: 'A smoother experience from first look to checkout.', icon: BadgeCheck },
          { title: 'Save what you love', text: 'Keep your wishlist close and come back anytime.', icon: Heart },
        ].map(({ title, text, icon: Icon }) => (
          <div key={title} className="flex gap-4 rounded-2xl bg-[#f1eee8] p-5 sm:flex-col sm:p-6">
            <Icon className="mt-0.5 shrink-0 text-[#a75e70]" size={21} />
            <div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-gray-600">{text}</p></div>
          </div>
        ))}
      </section>
    </div>
  )
}
