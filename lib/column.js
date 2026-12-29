import { Chip } from "@mui/material"
import dayjs from "dayjs"
import userIcon from '@/public/assests/images/user.png'
import { Avatar, AvatarImage } from "@/components/ui/avatar"

export const DT_CATEGORY_COLUMN = [
    {
        accessorKey: 'name', 
        header: 'Name',
        Cell: ({ renderedCellValue }) => <span className="font-medium">{renderedCellValue}</span>,
    },
    {
        accessorKey: 'image',
        header: 'Image',
        enableColumnFilter: false,
        enableSorting: false,
        Cell: ({ row }) => row.original.image?.secure_url
            ? (
                <Avatar className="size-10 rounded-md">
                    <AvatarImage src={row.original.image.secure_url} alt={row.original.name} />
                </Avatar>
            )
            : <span className="text-gray-500">—</span>,
    },
    {
        accessorKey: 'sortOrder',
        header: 'Display Order',
        enableColumnFilter: false,
    },
    {
        accessorKey: 'status',
        header: 'Status',
        enableColumnFilter: false,
        Cell: ({ row }) => {
            const status = row.original.status === 'draft'
                ? 'Draft'
                : row.original.isVisible === false
                    ? 'Hidden'
                    : 'Visible'
            const color = status === 'Visible' ? 'success' : status === 'Draft' ? 'warning' : 'default'
            return <Chip size="small" label={status} color={color} />
        },
    },
]

export const DT_PRODUCT_COLUMN = [
    {
        accessorKey: 'name', 
        header: 'Product Name',
    },
    {
        accessorKey: 'slug', 
        header: 'Slug',
    },
    {
        accessorKey: 'category', 
        header: 'Category',
    },
    // {
    //     accessorKey: 'subCategory', 
    //     header: 'Sub Category',
    // },
    {
        accessorKey: 'mrp', 
        header: 'MRP',
    },
    {
        accessorKey: 'sellingPrice', 
        header: 'Selling Price',
    },
    {
        accessorKey: 'discountPercentage', 
        header: 'D(%)',
        // header: 'Discount Percentage',
    },
    {
        accessorKey: 'status',
        header: 'Status',
        enableColumnFilter: false,
        Cell: ({ renderedCellValue }) => <Chip size="small" label={renderedCellValue || 'Published'} color={
            renderedCellValue === 'draft' ? 'warning' : renderedCellValue === 'archived' ? 'default' : 'success'
        } />,
    },
    
]

export const DT_PRODUCT_VARIANT_COLUMN = [
    {
        accessorKey: 'product', 
        header: 'Product Name',
    },
    {
        accessorKey: 'sku', 
        header: 'SKU',
    },
    {
        accessorKey: 'color', 
        header: 'Color',
    },
    {
        accessorKey: 'size', 
        header: 'Size',
    },
    {
        accessorKey: 'optionValues',
        header: 'Options',
        enableColumnFilter: false,
        enableSorting: false,
        Cell: ({ row }) => row.original.optionValues?.length
            ? row.original.optionValues.map((option) => `${option.label}: ${option.value}`).join(', ')
            : '—',
    },
    {
        accessorKey: 'mrp', 
        header: 'MRP',
    },
    {
        accessorKey: 'sellingPrice', 
        header: 'Selling Price',
    },
    {
        accessorKey: 'stock',
        header: 'Stock',
        Cell: ({ renderedCellValue }) => renderedCellValue === null || renderedCellValue === undefined ? 'Not tracked' : renderedCellValue,
    },
    {
        accessorKey: 'discountPercentage', 
        header: 'D(%)',
    },
    {
        accessorKey: 'status',
        header: 'Status',
        enableColumnFilter: false,
        Cell: ({ renderedCellValue }) => <Chip size="small" label={renderedCellValue || 'Published'} color={
            renderedCellValue === 'draft' ? 'warning' : renderedCellValue === 'archived' ? 'default' : 'success'
        } />,
    },
]

export const DT_SIZE_CHART_COLUMN = [
    { accessorKey: 'name', header: 'Chart Name' },
    { accessorKey: 'type', header: 'Type', Cell: ({ renderedCellValue }) => <span className="capitalize">{renderedCellValue}</span> },
    {
        accessorKey: 'status',
        header: 'Status',
        enableColumnFilter: false,
        Cell: ({ renderedCellValue }) => <Chip size="small" label={renderedCellValue} color={renderedCellValue === 'active' ? 'success' : 'default'} />,
    },
]

export const DT_PRODUCT_TYPE_COLUMN = [
    { accessorKey: 'name', header: 'Product Type' },
    { accessorKey: 'slug', header: 'Key' },
    {
        accessorKey: 'status',
        header: 'Status',
        enableColumnFilter: false,
        Cell: ({ renderedCellValue }) => <Chip
            size="small"
            label={renderedCellValue}
            color={renderedCellValue === 'published' ? 'success' : renderedCellValue === 'draft' ? 'warning' : 'default'}
        />,
    },
    {
        accessorKey: 'isVisible',
        header: 'Visibility',
        enableColumnFilter: false,
        Cell: ({ renderedCellValue }) => <Chip
            size="small"
            label={renderedCellValue ? 'Visible' : 'Hidden'}
            color={renderedCellValue ? 'success' : 'default'}
        />,
    },
]
// npm install dayjs

export const DT_COUPON_COLUMN = [
    {
        accessorKey: 'code', 
        header: 'Code',
    },
    {
        accessorKey: 'discountPercent', 
        header: 'Discount(%)',
    },
    {
        accessorKey: 'minimumShoppingAmount', 
        header: 'Min. Shopping Amount',
    },
    {
        accessorKey: 'validity',
        header: 'Validity',
        Cell: ({ renderedCellValue }) => {
            new Date() > new Date(renderedCellValue) ? <Chip color="error" label={dayjs(renderedCellValue).format('DD/MM/YYYY')}/> 
            : <Chip color="success" label={dayjs(renderedCellValue).format('DD/MM/YYYY')}/> 
        }
    },
]
    // {
    //     accessorKey: 'validity',
    //     header: 'Validity',
    //     Cell: ({ renderedCellValue }) => {
    //         const validityDate = new Date(renderedCellValue);
    //         const isExpired = new Date() > validityDate;

    //         return (
    //         <Chip
    //             label={validityDate.toLocaleDateString('en-IN')}
    //             color={isExpired ? "error" : "success"}
    //             variant="outlined"
    //             sx={{
    //             fontWeight: 'bold',
    //             fontSize: '0.85rem',
    //             letterSpacing: '0.5px',
    //             padding: '2px 8px',
    //             borderRadius: '8px',
    //             }}
    //         />
    //         );
    //     },
    //     },

export const DT_CUSTOMERS_COLUMN = [
        {
        accessorKey: 'avatar', 
        header: 'Avatar',
        Cell: ({ renderedCellValue }) => {
        return (
        <Avatar>
            <AvatarImage src={renderedCellValue?.url || userIcon.src} />
        </Avatar>
            );
        }
    },
    {
        accessorKey: 'name', 
        header: 'Name',
    },
    {
        accessorKey: 'email', 
        header: 'Email',
    },
    {
        accessorKey: 'phone', 
        header: 'Phone',
    },
    {
        accessorKey: 'address', 
        header: 'Address',
    },
    {
        accessorKey: 'isEmailVerified',
        header: 'Is Verified',
        Cell: ({ renderedCellValue }) => {
         return renderedCellValue 
            ? <Chip color="success" label="Verified" /> 
            : <Chip color="error" label="Not Verified" />;
        }
    },
]
export const DT_REVIEW_COLUMN = [
       
    {
        accessorKey: 'product', 
        header: 'Product',
    },
    {
        accessorKey: 'user', 
        header: 'User',
    },
    {
        accessorKey: 'title', 
        header: 'Title',
    },
    {
        accessorKey: 'rating', 
        header: 'Rating',
    },
    {
        accessorKey: 'review', 
        header: 'Review',
    },
    
]
export const DT_ORDER_COLUMN = [
       
    {
        accessorKey: 'order_id', 
        header: 'Order Id',
    },
    // {
    //     accessorKey: 'name', 
    //     header: 'Name',
    // },
    {
        accessorKey: 'firstName', 
        header: 'First Name',
    },
    {
        accessorKey: 'lastName', 
        header: 'Last Name',
    },
    {
        accessorKey: 'email', 
        header: 'Email',
    },
    {
        accessorKey: 'phone', 
        header: 'Contact',
    },
    // {
    //     accessorKey: 'altPhone', 
    //     header: 'Alt #',
    // },
    // {
    //     accessorKey: 'address', 
    //     header: 'Address',
    // },
    {
        accessorKey: 'country', 
        header: 'Country',
    },
    {
        accessorKey: 'city', 
        header: 'City',
    },
    {
        accessorKey: 'state', 
        header: 'Province',
    },
    // {
    //     accessorKey: 'pincode', 
    //     header: 'Pincode',
    // },
    // {
    //     accessorKey: 'street', 
    //     header: 'Street/House #',
    // },
    // {
    //     accessorKey: 'apartment', 
    //     header: 'Apt/Suite/Floor',
    // },
    // {
    //     accessorKey: 'landmark', 
    //     header: 'Landmark',
    // },
    // {
    //     accessorKey: 'ordernote', 
    //     header: 'Order Note',
    // },
    {
        accessorKey: 'totalItem', 
        header: 'Total Item',
        Cell: ({renderedCellValue, row}) => (<span>{row?.original?.products?.length || 0}</span>)
    },
    {
        accessorKey: 'subTotal', 
        header: 'Sub-Total',
    },
    {
        accessorKey: 'discount', 
        header: 'Dis:',
        Cell: ({renderedCellValue}) => (<span>{Math.round(renderedCellValue)}</span>)

    },
    {
        accessorKey: 'couponDiscountAmount', 
        header: 'Coupon Dis:',
    },
    {
        accessorKey: 'couponCode',
        header: 'Coupon Code',
        Cell: ({ row }) => {
            const code = row?.original?.couponCode
            return <span>{code ? code : '—'}</span>
        }
    },
    {
        accessorKey: 'couponPercent',
        header: 'Coupon %',
        Cell: ({ row }) => {
            const sub = Number(row?.original?.subTotal || 0)
            const coup = Number(row?.original?.couponDiscountAmount || 0)
            const pct = sub > 0 ? (coup / sub) * 100 : 0
            return <span>{Math.round(pct)}%</span>
        }
    },
    {
        accessorKey: 'totalAmount', 
        header: 'Total Amount :',
    },
]
