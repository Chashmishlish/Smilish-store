import Image from 'next/image'
import React from 'react'
import imgPlaceholder from '@/public/assests/images/img-placeholder.webp'
import Link from 'next/link'
import { WEBSITE_PRODUCT_DETAILS } from '@/routes/WebsiteRoute'
import WishlistButton from './WishlistButton'
import { isVideoMediaUrl } from '@/lib/media'
const ProductBox = ({ product }) => {
    const productImage = product?.media?.[0]?.secure_url
    const imageSrc = productImage && !isVideoMediaUrl(productImage) ? productImage : imgPlaceholder.src
    return (
    <article className='group relative overflow-hidden rounded-xl border border-[#ece9e3] bg-white transition-shadow hover:shadow-lg'>
        <div className="absolute right-2 top-2 z-10">
            <WishlistButton product={product} />
        </div>
        <Link href={WEBSITE_PRODUCT_DETAILS(product.slug)} className="block">
            <Image 
            src={imageSrc}
            width={400}
            height={400}
            alt={product?.media?.[0]?.alt || product?.name }
            title={product?.media?.[0]?.title || product?.name }
            className='aspect-[4/5] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]'
            />
            <div className='border-t border-[#f0eeea] p-3 sm:p-4'>
            <h4 className="line-clamp-2 text-sm font-medium">{product?.name}</h4>
            <p className="mt-2 text-sm font-semibold">
                {Number(product?.sellingPrice || 0).toLocaleString('en-PK', { style: 'currency', currency: 'PKR' })}
            </p>
            </div>
        </Link>
    </article>
    )
}

export default ProductBox
