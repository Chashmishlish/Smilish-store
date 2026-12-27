'use client'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb';
import DatatableWrapper from '@/components/Application/Admin/DatatableWrapper';
import DeleteAction from '@/components/Application/Admin/DeleteAction';
import EditAction from '@/components/Application/Admin/EditAction';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DT_CATEGORY_COLUMN } from '@/lib/column';
import { columnConfig } from '@/lib/helperFunction';
import { ADMIN_CATEGORY_ADD, ADMIN_CATEGORY_EDIT, ADMIN_CATEGORY_SHOW, ADMIN_DASHBOARD, ADMIN_TRASH } from '@/routes/AdminPanelRoutes';
import Link from 'next/link';
import React, { useCallback, useMemo } from 'react'
import { FiPlus } from 'react-icons/fi';
import axios from 'axios';
import { MenuItem, ListItemIcon } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { useQueryClient } from '@tanstack/react-query';
import { showToast } from '@/lib/showToast';
const breadcrumbData = [
  { href: ADMIN_DASHBOARD, label: 'Home' },
  { href: ADMIN_CATEGORY_SHOW, label: 'Category' },
];


const showCategory = () => {
    const queryClient = useQueryClient()

    const toggleVisibility = useCallback(async (category) => {
        const isVisible = category.isVisible === false
        try {
            const { data: response } = await axios.patch('/api/category/visibility', {
                ids: [category._id],
                isVisible,
            })
            if (!response.success) throw new Error(response.message)
            showToast('success', response.message)
            await queryClient.invalidateQueries({ queryKey: ['category-data'] })
        } catch (error) {
            showToast('error', error.response?.data?.message || error.message)
        }
    }, [queryClient])

    const columns = useMemo(() => {
        return columnConfig(DT_CATEGORY_COLUMN)
    }, [] )

    const action = useCallback((row, deleteType, handleDelete) => {
        let actionMenu = []
        actionMenu.push(<EditAction key="edit" href={ADMIN_CATEGORY_EDIT(row.original._id)} />)
        actionMenu.push(
          <MenuItem key="visibility" onClick={() => toggleVisibility(row.original)}>
            <ListItemIcon>
              {row.original.isVisible === false ? <VisibilityIcon /> : <VisibilityOffIcon />}
            </ListItemIcon>
            {row.original.isVisible === false ? 'Show on storefront' : 'Hide from storefront'}
          </MenuItem>
        )
        actionMenu.push(<DeleteAction key="delete" handleDelete={handleDelete} row={row} deleteType={deleteType}/>)
        return actionMenu
        // button in component > application > Admin > EditAction.jsx
    }, [toggleVisibility])

  return (
    <div>
      <BreadCrumb breadcrumbData={breadcrumbData} />

      <Card className="py-0 rounded shadow-sm gap-0">
        <CardHeader className="pt-3 px-3 border-b [.border-b]:pb-2">
          <div className='flex justify-between items-center'>
            <h4 className='text-xl font-semibold'> Show Category </h4>
            <Button >
              <FiPlus />
              <Link href={ADMIN_CATEGORY_ADD}>New Category</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className=' px-0 pt-0'>
          <DatatableWrapper
            queryKey="category-data"
            fetchUrl="/api/category"
            initialPageSize={10}
            columnsConfig={columns}
            exportEndpoint="/api/category/export"
            deleteEndpoint="/api/category/delete"
            deleteType="SD"
            trashView={`${ADMIN_TRASH}?trashof=category`}
            createAction={action}
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default showCategory
