'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import Image from 'next/image'
import Link from 'next/link'
import { Banknote, Mail, MapPin, Phone } from 'lucide-react'
import { IoLogoWhatsapp } from 'react-icons/io5'
import logo from '@/public/assests/images/logo-bgb.png'
import { WEBSITE_HOME, WEBSITE_SHOP } from '@/routes/WebsiteRoute'

const contactEmail = 'salishkhannn@gmail.com'
const contactPhone = '+923350336737'
const locationLabel = 'Karachi, Pakistan'

const quickLinks = [
  { label: 'Home', href: WEBSITE_HOME },
  { label: 'Shop', href: WEBSITE_SHOP },
  { label: 'About', href: '/about-us' },
  { label: 'Contact', href: '#contact' },
]

const helpLinks = [
  { label: 'FAQ', href: `mailto:${contactEmail}?subject=${encodeURIComponent('Frequently asked question')}` },
  { label: 'Shipping Info', href: `mailto:${contactEmail}?subject=${encodeURIComponent('Shipping information')}` },
  { label: 'Returns & Refunds', href: '/terms-and-conditions#returns-refunds' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
]

const Footer = () => {
  const [categories, setCategories] = useState([])
  const [categoryLoading, setCategoryLoading] = useState(true)
  const [categoryError, setCategoryError] = useState('')

  useEffect(() => {
    let active = true

    axios.get('/api/category/navigation')
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message || 'Categories could not be loaded.')
        if (active) setCategories(data.data)
      })
      .catch((error) => {
        console.error('Footer category loading error:', error.message)
        if (active) setCategoryError('Categories are temporarily unavailable.')
      })
      .finally(() => {
        if (active) setCategoryLoading(false)
      })

    return () => { active = false }
  }, [])

  return (
    <footer id="contact" className="border-t border-gray-200 bg-white text-gray-800">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-x-8 gap-y-9 px-5 py-8 sm:grid-cols-2 sm:px-8 lg:grid-cols-12 lg:gap-y-6 lg:px-10">
        <section className="sm:col-span-2 lg:col-span-3 lg:border-r lg:border-gray-300 lg:pr-7">
          <Link href={WEBSITE_HOME} aria-label="Smilish homepage" className="inline-flex">
            <Image src={logo} width={383} height={146} alt="Smilish" className="w-28 sm:w-32" />
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-6 text-gray-600">
            Shop smart, live better — only at Smilish.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <a
              href={`https://wa.me/${contactPhone.replace(/\D/g, '')}`}
              aria-label="Chat with Smilish on WhatsApp"
              target="_blank"
              rel="noreferrer"
              className="flex size-8 items-center justify-center rounded-full bg-gray-100 text-gray-700 transition hover:bg-[#bd526d] hover:text-white"
            >
              <IoLogoWhatsapp size={17} />
            </a>
            <a
              href={`mailto:${contactEmail}`}
              aria-label="Email Smilish"
              className="flex size-8 items-center justify-center rounded-full bg-gray-100 text-gray-700 transition hover:bg-[#bd526d] hover:text-white"
            >
              <Mail size={16} />
            </a>
          </div>
        </section>

        <section className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-bold">Quick Links</h2>
          <ul className="space-y-2">
            {quickLinks.map((item) => (
              <li key={item.label}>
                <Link href={item.href} className="text-sm text-gray-600 transition hover:text-[#bd526d]">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-bold">Categories</h2>
          {categoryLoading ? (
            <p role="status" className="text-sm text-gray-500">Loading categories...</p>
          ) : categoryError ? (
            <p role="alert" className="text-sm text-gray-500">{categoryError}</p>
          ) : categories.length ? (
            <ul className="space-y-2">
              {categories.map((category) => (
                <li key={category._id}>
                  <Link
                    href={`${WEBSITE_SHOP}?category=${encodeURIComponent(category.slug)}`}
                    className={`text-sm text-gray-600 transition hover:text-[#bd526d] ${category.parentCategory ? 'pl-3' : ''}`}
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">No categories available.</p>
          )}
        </section>

        <section className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-bold">Need Help?</h2>
          <ul className="space-y-2">
            {helpLinks.map((item) => (
              <li key={item.label}>
                <Link href={item.href} className="text-sm text-gray-600 transition hover:text-[#bd526d]">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="sm:col-span-2 lg:col-span-3 lg:border-l lg:border-gray-300 lg:pl-7">
          <h2 className="mb-3 text-sm font-bold">Get in Touch</h2>
          <ul className="space-y-3">
            <li className="flex items-start gap-2">
              <Mail size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
              <a href={`mailto:${contactEmail}`} className="break-all text-sm text-gray-600 transition hover:text-[#bd526d]">
                {contactEmail}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Phone size={16} aria-hidden="true" className="shrink-0" />
              <a href={`tel:${contactPhone}`} className="text-sm text-gray-600 transition hover:text-[#bd526d]">
                +92-3350336737
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locationLabel)}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-gray-600 transition hover:text-[#bd526d]"
              >
                {locationLabel}
              </a>
            </li>
          </ul>
        </section>
      </div>

      <div className="border-t border-gray-200">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-4 text-center sm:px-8 md:flex-row md:text-left lg:px-10">
          <p className="text-xs text-gray-600">
            © {new Date().getFullYear()} Smilish. All Rights Reserved.
          </p>
          <p className="flex items-center gap-2 text-xs text-gray-600">
            <Banknote size={16} aria-hidden="true" />
            Cash on Delivery
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
