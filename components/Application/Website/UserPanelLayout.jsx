// import React from 'react'
// import UserPanelNavigation from './UserPanelNavigation'

// const UserPanelLayout = ({ children }) => {
//     return (
//          <div className="flex flex-wrap lg:flex-nowrap gap-10 lg:px-32 px-5 my-20">
//             <div className="lg:w-64 w-full lg:mb-0 mb-5">
//                 <UserPanelNavigation />
//             </div>
//             <div className="w-full lg:w-[calc(100%-16rem)]">
//                 {children}
//             </div>
//         </div>
//     )
// }

// export default UserPanelLayout


import React from "react";
import UserPanelNavigation from "./UserPanelNavigation";

const UserPanelLayout = ({ children }) => {
  return (
    <div className="mx-auto flex max-w-[1440px] flex-wrap gap-5 px-4 py-8 sm:px-7 sm:py-10 lg:flex-nowrap lg:gap-7 lg:px-12 lg:py-12">
      {/* Sidebar */}
      <div className="w-full lg:w-64 lg:shrink-0">
        <div className="lg:sticky lg:top-28">
          <div className="overflow-hidden rounded-2xl border border-[#eee7e3] bg-white shadow-sm">
            <UserPanelNavigation />
          </div>
        </div>
      </div>

      {/* Right Content */}
      <div className="w-full min-w-0 lg:flex-1">
        <div className="rounded-2xl border border-[#eee7e3] bg-[#fffdfb] p-4 shadow-sm sm:p-6 lg:p-7">
          {children}
        </div>
      </div>
    </div>
  );
};

export default UserPanelLayout;
