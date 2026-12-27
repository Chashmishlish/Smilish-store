'use client'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb';
import DatatableWrapper from '@/components/Application/Admin/DatatableWrapper';
import DeleteAction from '@/components/Application/Admin/DeleteAction';
import EditAction from '@/components/Application/Admin/EditAction';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DT_PRODUCT_VARIANT_COLUMN } from '@/lib/column';
import { columnConfig } from '@/lib/helperFunction';
import {  ADMIN_DASHBOARD, ADMIN_PRODUCT_VARIANT_ADD, ADMIN_PRODUCT_VARIANT_EDIT, ADMIN_PRODUCT_VARIANT_SHOW, ADMIN_TRASH } from '@/routes/AdminPanelRoutes';
import Link from 'next/link';
import React, { useCallback, useMemo } from 'react'
import { FiPlus } from 'react-icons/fi';
import axios from 'axios'
import { useQueryClient } from '@tanstack/react-query'
import { ListItemIcon, MenuItem } from '@mui/material'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import ArchiveIcon from '@mui/icons-material/Archive'
import UnarchiveIcon from '@mui/icons-material/Unarchive'
import { showToast } from '@/lib/showToast'
const breadcrumbData = [
  { href: ADMIN_DASHBOARD, label: 'Home' },
  { href: ADMIN_PRODUCT_VARIANT_SHOW, label: 'product Variant' },
];

const ShowProductVariant = () => {
    const queryClient = useQueryClient()

    const columns = useMemo(() => {
        return columnConfig(DT_PRODUCT_VARIANT_COLUMN)
    }, [] )

    const action = useCallback((row, deleteType, handleDelete) => {
        let actionMenu = []
        actionMenu.push(<EditAction key="edit" href={ADMIN_PRODUCT_VARIANT_EDIT(row.original._id)} />)
        actionMenu.push(
          <MenuItem key="duplicate" onClick={async () => {
            try {
              const { data } = await axios.post('/api/product-variant/duplicate', { id: row.original._id })
              if (!data.success) throw new Error(data.message)
              showToast('success', data.message)
              queryClient.invalidateQueries({ queryKey: ['product-variant-data'] })
            } catch (error) {
              showToast('error', error.response?.data?.message || error.message)
            }
          }}>
            <ListItemIcon><ContentCopyIcon /></ListItemIcon>Duplicate as draft
          </MenuItem>
        )
        actionMenu.push(
          <MenuItem key="status" onClick={async () => {
            const currentStatus = row.original.status || 'published'
            const status = currentStatus === 'archived'
              ? 'draft'
              : currentStatus === 'published' ? 'archived' : 'published'
            try {
              const { data } = await axios.put('/api/product-variant/status', { ids: [row.original._id], status })
              if (!data.success) throw new Error(data.message)
              showToast('success', data.message)
              queryClient.invalidateQueries({ queryKey: ['product-variant-data'] })
            } catch (error) {
              showToast('error', error.response?.data?.message || error.message)
            }
          }}>
            <ListItemIcon>{row.original.status === 'archived' ? <UnarchiveIcon /> : <ArchiveIcon />}</ListItemIcon>
            {currentStatus === 'archived' ? 'Restore as draft' : currentStatus === 'published' ? 'Archive' : 'Publish'}
          </MenuItem>
        )
        actionMenu.push(<DeleteAction key="delete" handleDelete={handleDelete} row={row} deleteType={deleteType}/>)
        return actionMenu
        // button in component > application > Admin > EditAction.jsx
    }, [queryClient])

  return (
    <div>
      <BreadCrumb breadcrumbData={breadcrumbData} />

      <Card className="py-0 rounded shadow-sm gap-0">
        <CardHeader className="pt-3 px-3 border-b [.border-b]:pb-2">
          <div className='flex justify-between items-center'>
            <h4 className='text-xl font-semibold'> Show Product Variants</h4>
            <Button >
              <FiPlus />
              <Link href={ADMIN_PRODUCT_VARIANT_ADD}>New Variant</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className=' px-0 pt-0'>
          <DatatableWrapper
            queryKey="product-variant-data"
            fetchUrl="/api/product-variant"
            initialPageSize={10}
            columnsConfig={columns}
            exportEndpoint="/api/product-variant/export"
            deleteEndpoint="/api/product-variant/delete"
            deleteType="SD"
            trashView={`${ADMIN_TRASH}?trashof=product-variant`}
            createAction={action}
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default ShowProductVariant
// file: lib/ column .js 