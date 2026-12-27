// "use client";
// import { Input } from "@/components/ui/input";
// import { WEBSITE_SHOP } from "@/routes/WebsiteRoute";
// import { useRouter } from "next/navigation";
// import { useState } from "react";
// import { IoSearchOutline } from "react-icons/io5";


// const Search = ({ isShow }) => {
//   const router = useRouter()
//   const [query, setQuery] = useState()
//   const handleSearch = () => {
//     router.push(`${WEBSITE_SHOP}?q=${query}`)
//   }
//   return (
//     <div
//       className={`absolute border-t transition-all left-0 py-5 md:px-32 px-5 z-10 bg-white w-full ${isShow ? "top-18" : "-top-full "
//         }`}
//     >
//       <div className="flex justify-between items-center relative">
//         <Input
//           className="rounded-full md:h-12 ps-5 border-primary"
//           placeholder="Search..."
//           onChange={(e) => setQuery(e.target.value)}
//         />
//         <button type="button" onClick={handleSearch} className="absolute right-3 cursor-pointer">
//           <IoSearchOutline size={20} className="text-gray-500" />
//         </button>
//       </div>
//     </div>
//   );
// };

// export default Search;


"use client";
import { Input } from "@/components/ui/input";
import { WEBSITE_SHOP } from "@/routes/WebsiteRoute";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IoSearchOutline } from "react-icons/io5";

const Search = ({ isShow }) => {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const handleSearch = (event) => {
    event?.preventDefault()
    if (!query.trim()) return;
    router.push(`${WEBSITE_SHOP}?${new URLSearchParams({ q: query.trim() }).toString()}`);
  };

  return (
    <div className={`overflow-hidden border-b bg-[#faf9f6] transition-all duration-300 ${
      isShow ? "max-h-24 py-4 md:px-12 px-4" : "max-h-0 border-transparent py-0 px-0"
    }`}>
      <form onSubmit={handleSearch} className="relative mx-auto flex max-w-3xl items-center">
        <Input
          className="h-11 w-full rounded-full border-[#dedbd5] bg-white pl-5 pr-12 text-gray-700 placeholder:text-gray-400 focus-visible:border-[#a75e70] focus-visible:ring-[#a75e70]/20"
          placeholder="Search for products..."
          aria-label="Search products"
          onChange={(e) => setQuery(e.target.value)}
          value={query}
        />
        <button
          type="button"
          aria-label="Submit search"
          onClick={handleSearch}
          className="absolute right-2 flex size-8 items-center justify-center rounded-full text-gray-600 hover:bg-[#f1eee8]"
        >
          <IoSearchOutline size={22} />
        </button>
      </form>
    </div>
  );
};

export default Search;
