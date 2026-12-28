'use client'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb';
import DatatableWrapper from '@/components/Application/Admin/DatatableWrapper';
import DeleteAction from '@/components/Application/Admin/DeleteAction';
import RestoreAction from '@/components/Application/Admin/RestoreAction';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DT_CATEGORY_COLUMN, DT_COUPON_COLUMN, DT_CUSTOMERS_COLUMN, DT_ORDER_COLUMN, DT_PRODUCT_COLUMN, DT_PRODUCT_VARIANT_COLUMN, DT_PRODUCT_TYPE_COLUMN, DT_REVIEW_COLUMN, DT_SIZE_CHART_COLUMN } from '@/lib/column';
import { columnConfig } from '@/lib/helperFunction';
import { ADMIN_DASHBOARD, ADMIN_TRASH } from '@/routes/AdminPanelRoutes';
import { useSearchParams } from 'next/navigation';
import React, { useCallback, useMemo } from 'react'


const breadcrumbData = [
  { href: ADMIN_DASHBOARD, label: 'Home' },
  { href: ADMIN_TRASH, label: 'Trash' },
];

const TRASH_CONFIG = {
  category: {
    title: 'Category Trash',
    columns: DT_CATEGORY_COLUMN,
    fetchUrl: '/api/category',
    exportUrl: '/api/category/export',
    deleteUrl: '/api/category/delete'
  },
  product: {
    title: 'Product Trash',
    columns: DT_PRODUCT_COLUMN,
    fetchUrl: '/api/product',
    exportUrl: '/api/product/export',
    deleteUrl: '/api/product/delete',
    protected: true,
  },
  "product-variant": {
    title: 'Product Variant Trash',
    columns: DT_PRODUCT_VARIANT_COLUMN,
    fetchUrl: '/api/product-variant',
    exportUrl: '/api/product-variant/export',
    deleteUrl: '/api/product-variant/delete',
    protected: true,
  },
  "size-chart": {
    title: 'Size Chart Trash',
    columns: DT_SIZE_CHART_COLUMN,
    fetchUrl: '/api/size-chart',
    exportUrl: '/api/size-chart/export',
    deleteUrl: '/api/size-chart/delete',
    protected: true,
  },
  "product-type": {
    title: 'Product Type Trash',
    columns: DT_PRODUCT_TYPE_COLUMN,
    fetchUrl: '/api/product-type',
    exportUrl: '/api/product-type/export',
    deleteUrl: '/api/product-type/delete',
    protected: true,
  },
  coupon: {
    title: 'Coupon Trash',
    columns: DT_COUPON_COLUMN,
    fetchUrl: '/api/coupon',
    exportUrl: '/api/coupon/export',
    deleteUrl: '/api/coupon/delete'
  },
  customers: {
    title: 'Customers Trash',
    columns: DT_CUSTOMERS_COLUMN,
    fetchUrl: '/api/customers',
    exportUrl: '/api/customers/export',
    deleteUrl: '/api/customers/delete'
  },
  review: {
    title: 'Reviews Trash',
    columns: DT_REVIEW_COLUMN,
    fetchUrl: '/api/review',
    exportUrl: '/api/review/export',
    deleteUrl: '/api/review/delete'
  },
  orders: {
    title: 'Order Trash',
    columns: DT_ORDER_COLUMN,
    fetchUrl: '/api/orders',
    exportUrl: '/api/orders/export',
    deleteUrl: '/api/orders/delete',
    protected: true,
  },
}

const Trash = () => {

    const searchParams = useSearchParams()
    const trashof = searchParams.get('trashof')

    const config = TRASH_CONFIG[trashof]

    const columns = useMemo(() => config ? columnConfig(config.columns, false, false, true) : [], [config])

    const action = useCallback((row, deleteType, handleDelete) => {
        if (['product', 'product-variant', 'size-chart', 'product-type', 'orders'].includes(trashof)) {
            return [<RestoreAction key="restore" handleDelete={handleDelete} row={row}/>]
        }
        return [<DeleteAction key="delete" handleDelete={handleDelete} row={row} deleteType={deleteType}/>]
    }, [trashof])

    if (!config) {
        return <div className="p-6">Choose a valid trash category.</div>
    }

  return (
    <div>
      <BreadCrumb breadcrumbData={breadcrumbData} />

      <Card className="py-0 rounded shadow-sm gap-0">
        <CardHeader className="pt-3 px-3 border-b [.border-b]:pb-2">
          <div className='flex justify-between items-center'>
            <h4 className='text-xl font-semibold'>{config.title}</h4>
            
          </div>
        </CardHeader>
        <CardContent className=' px-0 pt-0'>
          <DatatableWrapper
            queryKey={`${trashof}-data-deleted`}
            fetchUrl={config.fetchUrl}
            initialPageSize={10}
            columnsConfig={columns}
            exportEndpoint={config.exportUrl}
            deleteEndpoint={config.deleteUrl}
            deleteType="PD"
            allowPermanentDelete={!config.protected}
            createAction={action}
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default Trash
