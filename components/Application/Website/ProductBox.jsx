// import Image from 'next/image'
// import React from 'react'
// import imgPlaceholder from '@/public/assests/images/img-placeholder.webp'
// import Link from 'next/link'
// import { WEBSITE_PRODUCT_DETAILS } from '@/routes/WebsiteRoute'
// import WishlistButton from './WishlistButton'
// import { isVideoMediaUrl } from '@/lib/media'
// const ProductBox = ({ product }) => {
//     const productImage = product?.media?.[0]?.secure_url
//     const imageSrc = productImage && !isVideoMediaUrl(productImage) ? productImage : imgPlaceholder.src
//     return (
//     <article className='group relative overflow-hidden rounded-xl border border-[#ece9e3] bg-white transition-shadow hover:shadow-lg'>
//         <div className="absolute right-2 top-2 z-10">
//             <WishlistButton product={product} />
//         </div>
//         <Link href={WEBSITE_PRODUCT_DETAILS(product.slug)} className="block">
//             <Image 
//             src={imageSrc}
//             width={400}
//             height={400}
//             alt={product?.media?.[0]?.alt || product?.name }
//             title={product?.media?.[0]?.title || product?.name }
//             className='aspect-[4/5] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]'
//             />
//             <div className='border-t border-[#f0eeea] p-3 sm:p-4'>
//             <h4 className="line-clamp-2 text-sm font-medium">{product?.name}</h4>
//             <p className="mt-2 text-sm font-semibold">
//                 {Number(product?.sellingPrice || 0).toLocaleString('en-PK', { style: 'currency', currency: 'PKR' })}
//             </p>
//             </div>
//         </Link>
//     </article>
//     )
// }

// export default ProductBox


import Image from 'next/image'
import React from 'react'
import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'
import imgPlaceholder from '@/public/assests/images/img-placeholder.webp'
import { WEBSITE_PRODUCT_DETAILS } from '@/routes/WebsiteRoute'
import WishlistButton from './WishlistButton'
import { isVideoMediaUrl } from '@/lib/media'

const ProductBox = ({ product }) => {
  const productImage = product?.media?.[0]?.secure_url

  const imageSrc =
    productImage && !isVideoMediaUrl(productImage)
      ? productImage
      : imgPlaceholder.src

  const productUrl = WEBSITE_PRODUCT_DETAILS(product.slug)

  return (
    <article className="group relative overflow-hidden rounded-xl border border-[#eee9e5] bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_35px_rgba(60,40,40,0.09)]">

      {/* Wishlist button */}
      <div className="absolute right-2 top-2 z-10">
        <WishlistButton product={product} />
      </div>

      {/* Product image */}
      <Link href={productUrl} className="relative block overflow-hidden">
        <Image
          src={imageSrc}
          width={400}
          height={500}
          alt={product?.media?.[0]?.alt || product?.name || 'Smilish product'}
          title={product?.media?.[0]?.title || product?.name}
          className="aspect-[4/5] w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
        />
      </Link>

      {/* Product information */}
      <div className="border-t border-[#f2eeeb] p-3 sm:p-4">

        <Link href={productUrl}>
          <h4 className="line-clamp-2 min-h-10 text-sm font-medium leading-5 text-[#302929] transition-colors hover:text-[#a77e83]">
            {product?.name}
          </h4>
        </Link>

        <p className="mt-2 text-sm font-semibold tracking-wide text-[#292323]">
          {Number(product?.sellingPrice || 0).toLocaleString('en-PK', {
            style: 'currency',
            currency: 'PKR',
            maximumFractionDigits: 0,
          })}
        </p>

        {/* Open product details to select available options */}
        <Link
          href={productUrl}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-[#d8c5c5] px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#594747] transition-all duration-300 hover:border-[#292323] hover:bg-[#292323] hover:text-white sm:text-xs"
        >
          <ShoppingBag size={15} strokeWidth={1.7} />
          Choose Options
        </Link>
      </div>
    </article>
  )
}

export default ProductBox
