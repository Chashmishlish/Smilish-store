'use client'

import { Button } from '@/components/ui/button'
import { USER_DASHBOARD, USER_ORDERS, USER_PROFILE, WEBSITE_LOGIN } from '@/routes/WebsiteRoute'
import { logout } from '@/store/reducer/authReducer'
import axios from 'axios'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React from 'react'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { signOut } from 'next-auth/react'
import { LayoutDashboard, LogOut, PackageCheck, UserRound } from 'lucide-react'

const UserPanelNavigation = () => {
    const pathname = usePathname()
    const dispatch = useDispatch()
    const router = useRouter()
    const handleLogout = async () => {
        try {
            const { data: logoutResponse } = await axios.post('/api/auth/logout')
            if (!logoutResponse.success) {
                throw new Error(logoutResponse.message)
            }

            dispatch(logout())
            try { await signOut({ redirect: false }) } catch (_) {}
            toast.success(logoutResponse.message);
            router.push(WEBSITE_LOGIN)
        } catch (error) {
            toast(error.message || 'Logout failed')
        }
    };
    const items = [
        { href: USER_DASHBOARD, label: 'Overview', icon: LayoutDashboard },
        { href: USER_PROFILE, label: 'Profile & delivery', icon: UserRound },
        { href: USER_ORDERS, label: 'Orders', icon: PackageCheck },
    ]

    return (
        <div className="p-4 sm:p-5">
            <div className="mb-4 border-b border-[#eee7e3] px-2 pb-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a75e70]">Smilish</p>
                <h2 className="mt-1 font-serif text-xl font-semibold text-[#332c29]">My account</h2>
            </div>
            <nav aria-label="Account navigation">
                <ul className="space-y-1.5">
                    {items.map(({ href, label, icon: Icon }) => {
                        const active = pathname === href || (href === USER_DASHBOARD && pathname.startsWith(`${USER_DASHBOARD}/`))
                        return (
                            <li key={href}>
                                <Link href={href} aria-current={active ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${active ? 'bg-[#a75e70] text-white shadow-sm' : 'text-[#625753] hover:bg-[#f8eeeb] hover:text-[#914d60]'}`}>
                                    <Icon size={17} />{label}
                                </Link>
                            </li>
                        )
                    })}
                    <li className="border-t border-[#eee7e3] pt-2">
                        <Button type="button" onClick={handleLogout} variant="ghost" className="w-full justify-start gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#a34843] hover:bg-[#fbebea] hover:text-[#923d39]">
                            <LogOut size={17} /> Sign out
                        </Button>
                    </li>
                </ul>
            </nav>
        </div>
    )
}

export default UserPanelNavigation
