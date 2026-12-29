// 'use client'
// import React, { useState } from 'react'
// import { WEBSITE_SHOP } from '@/routes/WebsiteRoute'
// import WebsiteBreadcrumb from '@/components/Application/Website/WebsiteBreadcrumb'
// import Filter from '@/components/Application/Website/Filter'
// import Sorting from '@/components/Application/Website/Sorting'
// import {
//   Sheet,
//   SheetContent,
//   SheetHeader,
//   SheetTitle,
// } from "@/components/ui/sheet"
// import useWindowSize from '@/hooks/useWindowSize'
// import { useSearchParams } from 'next/navigation'
// import axios from 'axios'
// import { useInfiniteQuery } from '@tanstack/react-query'
// import ProductBox from '@/components/Application/Website/ProductBox'
// import ButtonLoading from '@/components/Application/ButtonLoading'
// import { Button } from '@/components/ui/button'

// const breadcrumb = {
//   title: 'Shop',
//   links: [
//     { label: 'Shop', href: WEBSITE_SHOP }
//   ]
// }

// const Shop = () => {
//   const searchParams = useSearchParams().toString()
//   const [limit, setLimit] = useState(9)
//   const [sorting, setSorting] = useState('default_sorting')
//   const [isMobileFilter, setIsMobileFilter] = useState(false)
//   const windowSize = useWindowSize()

//   // ✅ API call with debug log
//   const fetchProduct = async (pageParam = 0) => {
//     const { data: getProduct } = await axios.get(
//       `/api/shop?page=${pageParam}&limit=${limit}&sort=${sorting}&${searchParams}`
//     )

//     // console.log("🔍 API RAW RESPONSE:", getProduct) // 👈 Debug 1

//     if (!getProduct.success) {
//       throw new Error(getProduct.message || 'Unable to load products')
//     }

//     return {
//       products: getProduct.data?.products || [],
//       nextPage: getProduct.data?.nextPage ?? null,
//     }
//   }

//   // ✅ Infinite query with debug log
//   const {
//     error,
//     data,
//     isFetching,
//     fetchNextPage,
//     hasNextPage,
//   } = useInfiniteQuery({
//     queryKey: ['products', limit, sorting, searchParams],
//     queryFn: ({ pageParam = 0 }) => fetchProduct(pageParam), // start 0-based
//     initialPageParam: 0, // ✅ as you want
//     getNextPageParam: (lastPage) => lastPage?.nextPage ?? null,
//   })
//   // console.log("🟢 useInfiniteQuery DATA:", data) // 👈 Debug 2

//   return (
//     <div>
//       <WebsiteBreadcrumb props={breadcrumb} />
//       <section className='lg:flex xl:px-32 lg:px-10 px-4 my-10 sm:my-16 lg:my-20'>

//         {windowSize.width >= 1024 ? (
//           <div className='xl:w-72 w-60 shrink-0 me-4'>
//             <div className='sticky top-20 bg-pink-50 p-4 rounded'>
//               <Filter />
//             </div>
//           </div>
//         ) : (
//           <Sheet open={isMobileFilter} onOpenChange={() => setIsMobileFilter(false)}>
//             <SheetContent side='left' className='block'>
//               <SheetHeader className="border-b">
//                 <SheetTitle>Filter</SheetTitle>
//               </SheetHeader>
//               <div className=" p-4 overflow-auto h-[calc(100vh-80px)]">
//                 <Filter />
//               </div>
//             </SheetContent>
//           </Sheet>
//         )}

//         <div className="flex-1 min-w-0">
//           <Sorting
//             limit={limit}
//             setLimit={setLimit}
//             sorting={sorting}
//             setSorting={setSorting}
//             mobileFilterOpen={isMobileFilter}
//             setMobileFilterOpen={setIsMobileFilter}
//           />

//           {isFetching && <div className='p-3 font-semibold text-center'>Loading...</div>}
//           {error && <div className='p-3 font-semibold text-center'>{error.message}</div>}

//           <div className='grid md:grid-cols-3 grid-cols-2 xl:gap-10 sm:gap-5 gap-3 mt-6 sm:mt-10'>
//             {data?.pages.map((page, i) => {
//               // console.log("📦 Page Data:", page) // 👈 Debug 3
//               return page.products.map((product, idx) => (
//                 <ProductBox key={`${i}-${idx}`} product={product} />
//               ))
//             })}
//           </div>

//           <div className='flex justify-center mt-10 text-center'>
//             {hasNextPage ? (
//               <Button
//                 onClick={() => fetchNextPage()}
//                 className="px-6 py-2 bg-gradient-to-r from-pink-500 to-pink-800 text-white rounded-lg shadow-md hover:from-pink-600 hover:to-silver-900 transition-all duration-300"
//               >
//                 Load More
//               </Button>
//             ) : (
//               <p className="text-gray-500 font-medium">No more data found</p>
//             )}
//           </div>
//         </div>
//       </section>
//     </div>
//   )
// }


// export default Shop
// // export default Shop
// // npx shadcn@latest add sheet



// // // code by me
// // 'use client'
// // import React, { useState } from 'react'
// // import { WEBSITE_SHOP } from '@/routes/WebsiteRoute'
// // import WebsiteBreadcrumb from '@/components/Application/Website/WebsiteBreadcrumb'
// // import Filter from '@/components/Application/Website/Filter'
// // import Sorting from '@/components/Application/Website/Sorting'
// // import {
// //   Sheet,
// //   SheetContent,
// //   SheetHeader,
// //   SheetTitle,
// // } from "@/components/ui/sheet"
// // import useWindowSize from '@/hooks/useWindowSize'
// // import { useSearchParams } from 'next/navigation'
// // import axios from 'axios'
// // import { useInfiniteQuery } from '@tanstack/react-query'
// // import ProductBox from '@/components/Application/Website/ProductBox'

// // const breadcrumb = {
// //   title: 'Shop',
// //   links: [
// //     { label: 'Shop', href: WEBSITE_SHOP }
// //   ]
// // }
// // const Shop = () => {
// //   const searchParams = useSearchParams().toString()
// //   const [limit, setLimit] = useState(9)
// //   const [sorting, setSorting] = useState('default_sorting')
// //   const [isMobileFilter, setIsMobileFilter] = useState(false)
// //   const windowSize = useWindowSize()

// //   const fetchProduct = async (pageParam) => {
// //     const { data: getProduct } = await axios.get(
// //       `/api/shop?page=${pageParam}&limit=${limit}&sort=${sorting}&${searchParams}`
// //     );

// //     if (!getProduct.success) {
// //        return { products: [], nextPage: null };
// //       // return null;
// //     }

// //     return {
// //     products: getProduct.data?.products || [],
// //     nextPage: getProduct.data?.nextPage ?? null,
// //     };
// //   };

// //   const { error, data, isFetching, fetchNextPage, hasNextPage } = useInfiniteQuery({
// //     queryKey: ['products', limit, sorting, searchParams],
// //     queryFn: async ({ pageParam }) => await fetchProduct(pageParam),
// //     initialPageParam: 0,
// //     getNextPageParam: (lastPage) => {
// //       return lastPage.nextPage;
// //     }
// //   });

// //   console.log(data);


// //   return (
// //     <div>
// //       <WebsiteBreadcrumb props={breadcrumb} />
// //       <section className='lg:flex lg:px-32 px-4 my-20'>
// //         {windowSize.width > 1024 ?

// //           <div className='w-72 me-4'>
// //             <div className='stick top-0 bg-pink-50 p-4 rounded'>
// //               <Filter />
// //             </div>
// //           </div>

// //           :

// //           <Sheet open={isMobileFilter} onOpenChange={() => setIsMobileFilter(false)}>
// //             <SheetContent side='left' className='block'>
// //               <SheetHeader className="border-b">
// //                 <SheetTitle>Filter</SheetTitle>
// //               </SheetHeader>
// //               <div className=" p-4 overflow-auto h-[calc(100vh-80px)]">
// //                 <Filter />
// //               </div>
// //             </SheetContent>
// //           </Sheet>
// //         }


// //         <div className="lg:[calc(100%-18rem)]">
// //           <Sorting
// //             limit={limit}
// //             setLimit={setLimit}
// //             sorting={sorting}
// //             setSorting={setSorting}
// //             mobileFilterOpen={isMobileFilter}
// //             setMobileFilterOpen={setIsMobileFilter}
// //           />

// //           {isFetching && <div className='p-3 font-semibold text-center'>Loading...</div>}
// //           {error && <div className='p-3 font-semibold text-center'>{error.message}</div>}

// //           <div className='grid lg:grid-cols-3 grid-cols-2 lg:gap-10 gap-5'>
// //             {data && data.pages.map(page => (
// //               <></>
// //             ))}
// //           </div>
// //         </div>

// //       </section>
// //     </div>
// //   )
// // }


'use client'

import React, { useState } from 'react'
import Filter from '@/components/Application/Website/Filter'
import Sorting from '@/components/Application/Website/Sorting'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import useWindowSize from '@/hooks/useWindowSize'
import { useSearchParams } from 'next/navigation'
import axios from 'axios'
import { useInfiniteQuery } from '@tanstack/react-query'
import ProductBox from '@/components/Application/Website/ProductBox'
import { Button } from '@/components/ui/button'
import ShopCategoryStories from '@/components/Application/Website/ShopCategoryStories'

const Shop = () => {
  const searchParams = useSearchParams().toString()
  const [limit, setLimit] = useState(9)
  const [sorting, setSorting] = useState('default_sorting')
  const [isMobileFilter, setIsMobileFilter] = useState(false)
  const windowSize = useWindowSize()

  // Fetch products from the existing shop API
  const fetchProduct = async (pageParam = 0) => {
    const { data: getProduct } = await axios.get(
      `/api/shop?page=${pageParam}&limit=${limit}&sort=${sorting}&${searchParams}`
    )

    if (!getProduct.success) {
      throw new Error(getProduct.message || 'Unable to load products')
    }

    return {
      products: getProduct.data?.products || [],
      nextPage: getProduct.data?.nextPage ?? null,
    }
  }

  // Infinite product loading
  const {
    error,
    data,
    isFetching,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteQuery({
    queryKey: ['products', limit, sorting, searchParams],
    queryFn: ({ pageParam = 0 }) => fetchProduct(pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage?.nextPage ?? null,
  })

  const products = data?.pages.flatMap((page) => page.products) || []

  return (
    <main className="min-h-screen bg-[#fffdfb]">

      {/* Shop heading */}
      <section className="px-4 pt-12 pb-8 text-center sm:pt-16 sm:pb-10">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.35em] text-[#b78b91]">
          Discover something beautiful
        </p>

        <h1 className="font-serif text-4xl font-medium tracking-tight text-[#292323] sm:text-5xl md:text-6xl">
          Shop Our Collection
        </h1>

        <div className="mx-auto mt-5 h-px w-16 bg-[#c9a2a7]" />

        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#817777]">
          Explore pieces thoughtfully selected to bring a little more beauty
          to your everyday.
        </p>
      </section>

      <ShopCategoryStories />

      <section className="lg:flex xl:px-32 lg:px-10 px-4 pb-16">

        {/* Desktop filters */}
        {windowSize.width >= 1024 ? (
          <aside className="xl:w-72 w-60 shrink-0 me-6">
            <div className="sticky top-20 rounded-xl border border-[#eee7e3] bg-white p-5">
              <Filter />
            </div>
          </aside>
        ) : (
          <Sheet
            open={isMobileFilter}
            onOpenChange={setIsMobileFilter}
          >
            <SheetContent side="left" className="block">
              <SheetHeader className="border-b">
                <SheetTitle>Filter Products</SheetTitle>
              </SheetHeader>

              <div className="h-[calc(100vh-80px)] overflow-auto p-4">
                <Filter />
              </div>
            </SheetContent>
          </Sheet>
        )}

        {/* Products section */}
        <div className="min-w-0 flex-1">

          <Sorting
            limit={limit}
            setLimit={setLimit}
            sorting={sorting}
            setSorting={setSorting}
            mobileFilterOpen={isMobileFilter}
            setMobileFilterOpen={setIsMobileFilter}
          />

          {isFetching && (
            <div className="p-5 text-center text-sm text-[#817777]">
              Loading products...
            </div>
          )}

          {error && (
            <div className="p-5 text-center text-sm font-medium text-red-500">
              {error.message}
            </div>
          )}

          {!isFetching && products.length === 0 && !error && (
            <div className="py-20 text-center">
              <h3 className="font-serif text-2xl text-[#292323]">
                No products found
              </h3>
              <p className="mt-2 text-sm text-[#817777]">
                Try changing your filters to explore more products.
              </p>
            </div>
          )}

          <div className="mt-7 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 xl:gap-8 md:grid-cols-3">
            {products.map((product, idx) => (
              <ProductBox
                key={product._id || `${product.slug}-${idx}`}
                product={product}
              />
            ))}
          </div>

          {/* Load more */}
          <div className="mt-12 flex justify-center text-center">
            {hasNextPage ? (
              <Button
                onClick={() => fetchNextPage()}
                disabled={isFetching}
                className="rounded-full bg-[#292323] px-9 py-6 text-xs font-semibold uppercase tracking-[0.15em] text-white transition-all hover:bg-[#a77e83]"
              >
                {isFetching ? 'Loading...' : 'Load More'}
              </Button>
            ) : products.length > 0 ? (
              <p className="text-sm text-[#9a9090]">
                You have viewed all products.
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  )
}

export default Shop
