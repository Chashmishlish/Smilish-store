
'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowUpRight,
  Banknote,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react'
import { IoLogoWhatsapp } from 'react-icons/io5'
import logo from '@/public/assests/images/logo-bgb.png'
import { WEBSITE_HOME, WEBSITE_SHOP } from '@/routes/WebsiteRoute'

const defaultFooterSettings = {
  showFooter: true,
  showFooterWatermark: true,
  footerWatermarkText: 'SMILISH',
  footerBrandDescription: 'Shop smart, live better at Smilish.',
  footerEmail: 'salishkhannn@gmail.com',
  footerPhone: '+923339257761',
  footerWhatsapp: '+923350336737',
  footerLocation: 'Karachi, Pakistan',
  footerLocationUrl: 'https://www.google.com/maps/search/?api=1&query=Karachi%2C%20Pakistan',
  footerExploreHeading: 'Explore',
  footerQuickLinks: [
    { label: 'Home', href: '/' }, { label: 'Shop All', href: '/shop' },
    { label: 'About Us', href: '/about-us' }, { label: 'Contact', href: '/#contact' },
  ],
  footerCategoriesHeading: 'Categories',
  footerCareHeading: 'Customer Care',
  footerHelpLinks: [
    { label: 'FAQ', href: '/faq' },
    { label: 'Shipping Information', href: '/shipping-information' },
    { label: 'Returns & Refunds', href: '/returns-refunds' },
    { label: 'Privacy Policy', href: '/privacy-policy' },
  ],
  footerContactHeading: 'Say Hello',
  footerCopyrightText: 'Smilish. All Rights Reserved.',
  footerPaymentText: 'Cash on Delivery Available',
  footerBackToTopLabel: 'Back to top',
}

const FooterLink = ({ href, children, className }) => {
  const safeHref = typeof href === 'string' && href.trim() ? href : '/'
  return safeHref.startsWith('/') || safeHref.startsWith('#')
    ? <Link href={safeHref} className={className}>{children}</Link>
    : <a href={safeHref} className={className} target={safeHref.startsWith('https://') ? '_blank' : undefined} rel={safeHref.startsWith('https://') ? 'noreferrer' : undefined}>{children}</a>
}

const Footer = () => {
  const [categories, setCategories] = useState([])
  const [categoryLoading, setCategoryLoading] = useState(true)
  const [categoryError, setCategoryError] = useState('')
  const [footerSettings, setFooterSettings] = useState(defaultFooterSettings)

  useEffect(() => {
    let active = true
    axios.get('/api/homepage/settings')
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || 'Footer settings could not be loaded.')
        if (active) {
          const saved = data.data || {}
          setFooterSettings({
            ...defaultFooterSettings,
            ...saved,
            footerQuickLinks: Array.isArray(saved.footerQuickLinks) ? saved.footerQuickLinks.filter((item) => item && typeof item.label === 'string') : defaultFooterSettings.footerQuickLinks,
            footerHelpLinks: Array.isArray(saved.footerHelpLinks)
              ? saved.footerHelpLinks.filter((item) => item && typeof item.label === 'string').map((item) => {
                  const hrefByLabel = {
                    faq: '/faq',
                    'shipping information': '/shipping-information',
                    'returns & refunds': '/returns-refunds',
                    'privacy policy': '/privacy-policy',
                  }
                  return { ...item, href: hrefByLabel[item.label.trim().toLowerCase()] || item.href }
                })
              : defaultFooterSettings.footerHelpLinks,
          })
        }
      })
      .catch((error) => console.error('Footer settings loading error:', error.message))
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true

    axios
      .get('/api/category/navigation')
      .then(({ data }) => {
        if (!data.success) {
          throw new Error(data.message || 'Categories could not be loaded.')
        }

        if (active) setCategories(data.data)
      })
      .catch((error) => {
        console.error('Footer category loading error:', error.message)

        if (active) {
          setCategoryError('Categories are temporarily unavailable.')
        }
      })
      .finally(() => {
        if (active) setCategoryLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  // Show only main categories, excluding subcategories.
  const mainCategories = categories.filter(
    (category) => !category.parentCategory
  )

  if (!footerSettings.showFooter) return null

  return (
    <footer
      id="contact"
      className="relative overflow-hidden border-t border-[#e9e3df] bg-[#faf8f5] text-[#292522]"
    >
      {/* Optional animated brand watermark */}
      {footerSettings.showFooterWatermark && <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 z-0 select-none overflow-hidden"
      >
        <span className="smilish-watermark block whitespace-nowrap font-serif text-[clamp(6rem,19vw,17rem)] font-bold leading-none tracking-[0.08em] text-[#bd526d]/[0.10]">
          {footerSettings.footerWatermarkText}
        </span>
      </div>}

      <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">

        {/* Footer navigation */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-12 lg:gap-8 lg:py-14">

          {/* Brand section */}
          <section className="col-span-2 sm:col-span-3 lg:col-span-3 lg:border-r lg:border-[#e8e0dc] lg:pr-8">
            <Link
              href={WEBSITE_HOME}
              aria-label="Smilish homepage"
              className="inline-flex"
            >
              <Image
                src={footerSettings.footerLogo?.secure_url || logo}
                width={383}
                height={146}
                alt="Smilish"
                className="w-32 sm:w-36"
                unoptimized={Boolean(footerSettings.footerLogo?.secure_url)}
              />
            </Link>

            <p className="mt-4 max-w-xs text-sm leading-7 text-[#817772]">{footerSettings.footerBrandDescription}</p>

            <div className="mt-6 flex items-center gap-3">
              <a
                href={`https://wa.me/${String(footerSettings.footerWhatsapp || '').replace(/\D/g, '')}`}
                aria-label="Chat with Smilish on WhatsApp"
                target="_blank"
                rel="noreferrer"
                className="flex size-10 items-center justify-center rounded-full border border-[#e8e0dc] bg-white text-[#635b56] transition hover:border-[#bd526d] hover:bg-[#bd526d] hover:text-white"
              >
                <IoLogoWhatsapp size={18} />
              </a>

              <a
                href={`mailto:${footerSettings.footerEmail}`}
                aria-label="Email Smilish"
                className="flex size-10 items-center justify-center rounded-full border border-[#e8e0dc] bg-white text-[#635b56] transition hover:border-[#bd526d] hover:bg-[#bd526d] hover:text-white"
              >
                <Mail size={17} />
              </a>
            </div>
          </section>

          {/* Quick links */}
          <section className="lg:col-span-2">
            <h3 className="mb-5 text-xs font-bold uppercase tracking-[0.18em]">
              {footerSettings.footerExploreHeading}
            </h3>

            <ul className="space-y-3">
              {footerSettings.footerQuickLinks.map((item, index) => (
                <li key={`${item.label}-${index}`}>
                  <FooterLink
                    href={item.href}
                    className="text-sm text-[#817772] transition hover:pl-1 hover:text-[#bd526d]"
                  >
                    {item.label}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </section>

          {/* Main Categories Only */}
          <section className="lg:col-span-2">
            <h3 className="mb-5 text-xs font-bold uppercase tracking-[0.18em]">
              {footerSettings.footerCategoriesHeading}
            </h3>

            {categoryLoading ? (
              <p role="status" className="text-sm text-[#817772]">
                Loading categories...
              </p>
            ) : categoryError ? (
              <p role="alert" className="text-sm text-[#817772]">
                {categoryError}
              </p>
            ) : mainCategories.length ? (
              <ul className="space-y-3">
                {mainCategories.map((category) => (
                  <li key={category._id}>
                    <Link
                      href={`${WEBSITE_SHOP}?category=${encodeURIComponent(category.slug)}`}
                      className="text-sm text-[#817772] transition hover:text-[#bd526d]"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#817772]">
                No categories available.
              </p>
            )}
          </section>

          {/* Help */}
          <section className="lg:col-span-2">
            <h3 className="mb-5 text-xs font-bold uppercase tracking-[0.18em]">
              {footerSettings.footerCareHeading}
            </h3>

            <ul className="space-y-3">
              {footerSettings.footerHelpLinks.map((item, index) => (
                <li key={`${item.label}-${index}`}>
                  <FooterLink
                    href={item.href}
                    className="text-sm text-[#817772] transition hover:text-[#bd526d]"
                  >
                    {item.label}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </section>

          {/* Contact */}
          <section className="col-span-2 sm:col-span-3 lg:col-span-3 lg:border-l lg:border-[#e8e0dc] lg:pl-8">
            <h3 className="mb-5 text-xs font-bold uppercase tracking-[0.18em]">
              {footerSettings.footerContactHeading}
            </h3>

            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <Mail
                  size={16}
                  aria-hidden="true"
                  className="mt-1 shrink-0 text-[#bd526d]"
                />

                <a
                  href={`mailto:${footerSettings.footerEmail}`}
                  className="break-all text-sm text-[#817772] transition hover:text-[#bd526d]"
                >
                  {footerSettings.footerEmail}
                </a>
              </li>

              <li className="flex items-center gap-3">
                <Phone
                  size={16}
                  aria-hidden="true"
                  className="shrink-0 text-[#bd526d]"
                />

                <a
                  href={`tel:${footerSettings.footerPhone}`}
                  className="text-sm text-[#817772] transition hover:text-[#bd526d]"
                >
                  {footerSettings.footerPhone}
                </a>
              </li>

              <li className="flex items-start gap-3">
                <MapPin
                  size={16}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-[#bd526d]"
                />

                <a
                  href={footerSettings.footerLocationUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(footerSettings.footerLocation)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-[#817772] transition hover:text-[#bd526d]"
                >
                  {footerSettings.footerLocation}
                </a>
              </li>
            </ul>
          </section>
        </div>

        {/* Bottom bar */}
        <div className="relative flex flex-col items-center justify-between gap-4 border-t border-[#e8e0dc] py-6 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-[#928782]">{String.fromCharCode(169)} {new Date().getFullYear()} {footerSettings.footerCopyrightText}</p>

          <div className="flex items-center gap-2 text-xs text-[#817772]">
            <Banknote size={16} className="text-[#bd526d]" />
            <span>{footerSettings.footerPaymentText}</span>
          </div>

          <a
            href="#"
            onClick={(event) => {
              event.preventDefault()
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            className="group flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#817772] transition hover:text-[#bd526d]"
          >
            {footerSettings.footerBackToTopLabel}
            <ArrowUpRight
              size={15}
              className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
            />
          </a>
        </div>
      </div>

      {/* Watermark animation styles */}
      <style jsx global>{`
        .smilish-watermark {
          animation: smilishFloat 6s ease-in-out infinite;
          will-change: transform, opacity;
        }

        @keyframes smilishFloat {
          0%,
          100% {
            transform: translate3d(0, 0, 0);
            opacity: 0.35;
          }

          50% {
            transform: translate3d(0, -22px, 0);
            opacity: 1;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .smilish-watermark {
            animation: none;
          }
        }
      `}</style>
    </footer>
  )
}

export default Footer
