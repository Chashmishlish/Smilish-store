import { AiOutlineDashboard } from "react-icons/ai";
import { BiCategory } from "react-icons/bi";
import { IoShirtOutline } from "react-icons/io5";
import { MdOutlineShoppingBag } from "react-icons/md";
import { LuUserRound } from "react-icons/lu";
import { IoMdStarOutline } from "react-icons/io";
import { MdOutlinePermMedia } from "react-icons/md";
import { RiCoupon2Line } from "react-icons/ri";
import { ADMIN_CATEGORY_ADD, ADMIN_CATEGORY_PARENT_ADD, ADMIN_CATEGORY_PARENT_SHOW, ADMIN_CATEGORY_SHOW, ADMIN_COUPON_ADD, ADMIN_COUPON_SHOW, ADMIN_CUSTOMERS_SHOW, ADMIN_DASHBOARD, ADMIN_NEWSLETTER_SHOW, ADMIN_ORDER_SHOW, ADMIN_PRODUCT_ADD, ADMIN_PRODUCT_SHOW, ADMIN_PRODUCT_VARIANT_ADD, ADMIN_PRODUCT_VARIANT_SHOW, ADMIN_REVIEW_SHOW } from "@/routes/AdminPanelRoutes";
import { ADMIN_MEDIA_SHOW } from "@/routes/AdminPanelRoutes";
import { ADMIN_HOMEPAGE } from "@/routes/AdminPanelRoutes";
import { MdOutlineWeb } from "react-icons/md";
import { MdOutlineEmail } from "react-icons/md";
import { MdStraighten } from "react-icons/md";
import { IoMdNotificationsOutline } from "react-icons/io";
import { ADMIN_NOTIFICATION_SHOW, ADMIN_SIZE_CHART_ADD, ADMIN_SIZE_CHART_SHOW } from "@/routes/AdminPanelRoutes";
import { ADMIN_PRODUCT_TYPE_ADD, ADMIN_PRODUCT_TYPE_SHOW } from "@/routes/AdminPanelRoutes";
import { MdOutlineAccountBalance } from "react-icons/md";


export const adminAppSidebarMenu = [
    {
        title: "Homepage",
        url: ADMIN_HOMEPAGE,
        icon: MdOutlineWeb
    },
    {
        title: "Dashboard",
        url: ADMIN_DASHBOARD,
        icon: AiOutlineDashboard
    },
    {
        title: "Category",
        url: "#",
        icon: BiCategory,
        submenu: [
            {
                title: "Parent Categories",
                url: ADMIN_CATEGORY_PARENT_SHOW
            },
            {
                title: "Add Parent Category",
                url: ADMIN_CATEGORY_PARENT_ADD
            },
            {
                title: "Sub-Categories",
                url: ADMIN_CATEGORY_SHOW
            },
            {
                title: "Add Sub-Category",
                url: ADMIN_CATEGORY_ADD
            }
        ]
    },
    {
        title: "Product",
        url: "#",
        icon: IoShirtOutline,
        submenu: [
            {
                title: "Add Product",
                url: ADMIN_PRODUCT_ADD
            },
            {
                title: "Add Variant",
                url: ADMIN_PRODUCT_VARIANT_ADD
            },
            {
                title: "All Products",
                url: ADMIN_PRODUCT_SHOW
            },
            {
                title: "Product variants",
                url: ADMIN_PRODUCT_VARIANT_SHOW
            },
        ]
    },
    {
        title: "Size Charts",
        url: "#",
        icon: MdStraighten,
        submenu: [
            {
                title: "All Size Charts",
                url: ADMIN_SIZE_CHART_SHOW
            },
            {
                title: "Add Size Chart",
                url: ADMIN_SIZE_CHART_ADD
            },
        ]
    },
    {
        title: "Product Types",
        url: "#",
        icon: IoShirtOutline,
        submenu: [
            {
                title: "All Product Types",
                url: ADMIN_PRODUCT_TYPE_SHOW
            },
            {
                title: "Add Product Type",
                url: ADMIN_PRODUCT_TYPE_ADD
            },
        ]
    },
    {
        title: "Coupons",
        url: "#",
        icon: RiCoupon2Line,
        submenu: [
            {
                title: "Add Coupon",
                url: ADMIN_COUPON_ADD
            },
            {
                title: "All Coupon",
                url: ADMIN_COUPON_SHOW
            },
        ]
    },
    {
        title: "Orders",
        url: ADMIN_ORDER_SHOW,
        icon: MdOutlineShoppingBag,
    },
    {
        title: "Finance & Sales",
        url: "/admin/finance",
        icon: MdOutlineAccountBalance,
        submenu: [
            { title: "Finance Overview", url: "/admin/finance" },
            { title: "Sales Analytics", url: "/admin/finance/sales" },
            { title: "Payments & Collections", url: "/admin/finance/payments" },
            { title: "Payment Issues", url: "/admin/finance/payment-issues" },
            { title: "Courier Management", url: "/admin/finance/courier" },
            { title: "Riders", url: "/admin/finance/riders" },
            { title: "Product Costs & Profit", url: "/admin/finance/products" },
            { title: "Expenses", url: "/admin/finance/expenses" },
            { title: "Cashbook", url: "/admin/finance/cashbook" },
            { title: "Monthly Closing", url: "/admin/finance/closing" },
            { title: "Financial Reports", url: "/admin/finance/reports" },
        ],
    },
    {
        title: "Notifications",
        url: ADMIN_NOTIFICATION_SHOW,
        icon: IoMdNotificationsOutline,
    },
    {
        title: "Customers",
        url: ADMIN_CUSTOMERS_SHOW,
        icon: LuUserRound,
    },
    {
        title: "Newsletter",
        url: ADMIN_NEWSLETTER_SHOW,
        icon: MdOutlineEmail,
    },
    {
        title: "Rating & Review",
        url: ADMIN_REVIEW_SHOW,
        icon: IoMdStarOutline,
    },
    {
        title: "Media",
        url: ADMIN_MEDIA_SHOW ,
        icon: MdOutlinePermMedia,
    },
]
