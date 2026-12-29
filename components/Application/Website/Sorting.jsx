// import React from 'react'
// import {
//     Select,
//     SelectContent,
//     SelectItem,
//     SelectTrigger,
//     SelectValue,
// } from "@/components/ui/select"
// import { CiFilter } from "react-icons/ci";
// import { sortings } from '@/lib/utils'
// import { Button } from '@/components/ui/button';

// const Sorting = ({ limit, setLimit, sorting, setSorting,  mobileFilterOpen, setMobileFilterOpen }) => {
//     return (
//         // <div className="flex justify-between items-center flex-wrap gap-2 p-4 bg-pink/50">
//         <div className="flex justify-between items-center flex-wrap gap-2 p-4 bg-pink-50">
//             <Button type="button" variant='outline' onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
//                 className=" lg:hidden hover:bg-primary hover:text-white hover:border-primary">
//                 <CiFilter />
//                 Filter
//             </Button>

//             <ul className='flex items-center gap-2'>
//                 <li className='font-semibold'>Show</li>
//                 {[9, 12, 18, 24].map(limitNumber => (
//                     <li key={limitNumber}>
//                         <button
//                             type='button' onClick={() => setLimit(limitNumber)}
//                             className={`${limitNumber === limit ? 'w-8 h-8 flex justify-center items-center rounded-full bg-primary text-white text-sm' : ''}`}
//                         >
//                             {limitNumber}
//                         </button>
//                     </li>
//                 ))}
//             </ul>

//             <Select value={sorting} onValueChange={(value) => setSorting(value)}>
//                 <SelectTrigger className="md:w-[180px] w-full bg-white">
//                     <SelectValue placeholder="Default Sorting" />
//                 </SelectTrigger>
//                 <SelectContent>
//                     {sortings.map((option) => (
//                         <SelectItem key={option.value} value={option.value}>
//                             {option.label}
//                         </SelectItem>
//                     ))}
//                 </SelectContent>
//             </Select>

//         </div>
//     )
// }

// export default Sorting
// // npx shadcn@latest add select


import React from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CiFilter } from 'react-icons/ci'
import { sortings } from '@/lib/utils'
import { Button } from '@/components/ui/button'

const Sorting = ({
  limit,
  setLimit,
  sorting,
  setSorting,
  mobileFilterOpen,
  setMobileFilterOpen,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eee7e3] bg-white p-3 sm:p-4">

      {/* Mobile filter button */}
      <Button
        type="button"
        variant="outline"
        onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
        className="gap-2 rounded-lg border-[#e8dddd] text-[#514444] hover:border-[#292323] hover:bg-[#292323] hover:text-white lg:hidden"
      >
        <CiFilter size={18} />
        Filter
      </Button>

      {/* Products per page */}
      <ul className="flex items-center gap-2 text-xs sm:gap-3 sm:text-sm">
        <li className="font-medium text-[#817777]">
          Show
        </li>

        {[9, 12, 18, 24].map((limitNumber) => (
          <li key={limitNumber}>
            <button
              type="button"
              onClick={() => setLimit(limitNumber)}
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs transition-all ${
                limitNumber === limit
                  ? 'bg-[#292323] font-semibold text-white'
                  : 'text-[#655858] hover:bg-[#f3eeee]'
              }`}
            >
              {limitNumber}
            </button>
          </li>
        ))}
      </ul>

      {/* Sorting */}
      <Select
        value={sorting}
        onValueChange={(value) => setSorting(value)}
      >
        <SelectTrigger className="w-full rounded-lg border-[#e8dddd] bg-white text-xs sm:w-[190px] sm:text-sm">
          <SelectValue placeholder="Default Sorting" />
        </SelectTrigger>

        <SelectContent>
          {sortings.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export default Sorting
