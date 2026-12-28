'use client'

import axios from 'axios'
import { useQueryClient } from '@tanstack/react-query'
import { ListItemIcon, MenuItem } from '@mui/material'
import ArchiveIcon from '@mui/icons-material/Archive'
import UnarchiveIcon from '@mui/icons-material/Unarchive'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import PublishIcon from '@mui/icons-material/Publish'
import UnpublishedIcon from '@mui/icons-material/Unpublished'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import DatatableWrapper from '@/components/Application/Admin/DatatableWrapper'
import DeleteAction from '@/components/Application/Admin/DeleteAction'
import EditAction from '@/components/Application/Admin/EditAction'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { DT_PRODUCT_TYPE_COLUMN } from '@/lib/column'
import { columnConfig } from '@/lib/helperFunction'
import { showToast } from '@/lib/showToast'
import { ADMIN_DASHBOARD, ADMIN_PRODUCT_TYPE_ADD, ADMIN_PRODUCT_TYPE_EDIT, ADMIN_PRODUCT_TYPE_SHOW, ADMIN_TRASH } from '@/routes/AdminPanelRoutes'

const ProductTypeList = () => {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['product-type-data'] })

  const update = async (url, payload, fallback) => {
    try {
      const { data } = await axios.put(url, payload)
      if (!data.success) throw new Error(data.message)
      showToast('success', data.message)
      refresh()
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message || fallback)
    }
  }

  const action = (row, deleteType, handleDelete) => {
    const type = row.original
    const archived = type.status === 'archived'
    const published = type.status === 'published'
    return [
      <EditAction key="edit" href={ADMIN_PRODUCT_TYPE_EDIT(type._id)} />,
      <MenuItem key="publication" disabled={archived} onClick={() => update('/api/product-type/status', {
        id: type._id,
        status: published ? 'draft' : 'published',
      }, 'Unable to change publication status.')}>
        <ListItemIcon>{published ? <UnpublishedIcon /> : <PublishIcon />}</ListItemIcon>
        {published ? 'Unpublish' : 'Publish'}
      </MenuItem>,
      <MenuItem key="visibility" disabled={archived} onClick={() => update('/api/product-type/visibility', {
        id: type._id,
        isVisible: !type.isVisible,
      }, 'Unable to change visibility.')}>
        <ListItemIcon>{type.isVisible ? <VisibilityOffIcon /> : <VisibilityIcon />}</ListItemIcon>
        {type.isVisible ? 'Hide' : 'Show'}
      </MenuItem>,
      <MenuItem key="archive" onClick={() => update('/api/product-type/status', {
        id: type._id,
        status: archived ? 'draft' : 'archived',
      }, 'Unable to change archive status.')}>
        <ListItemIcon>{archived ? <UnarchiveIcon /> : <ArchiveIcon />}</ListItemIcon>
        {archived ? 'Restore' : 'Archive'}
      </MenuItem>,
      <DeleteAction key="delete" handleDelete={handleDelete} row={row} deleteType={deleteType} />,
    ]
  }

  return (
    <div>
      <BreadCrumb breadcrumbData={[
        { href: ADMIN_DASHBOARD, label: 'Home' },
        { href: ADMIN_PRODUCT_TYPE_SHOW, label: 'Product Types' },
      ]} />
      <Card className="gap-0 rounded shadow-sm">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">Product Types</h1>
            <Button asChild><a href={ADMIN_PRODUCT_TYPE_ADD}>Add Product Type</a></Button>
          </div>
        </CardHeader>
        <CardContent className="px-0 pt-0">
          <DatatableWrapper
            queryKey="product-type-data"
            fetchUrl="/api/product-type"
            initialPageSize={10}
            columnsConfig={columnConfig(DT_PRODUCT_TYPE_COLUMN)}
            exportEndpoint="/api/product-type/export"
            deleteEndpoint="/api/product-type/delete"
            deleteType="SD"
            trashView={`${ADMIN_TRASH}?trashof=product-type`}
            createAction={action}
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default ProductTypeList
