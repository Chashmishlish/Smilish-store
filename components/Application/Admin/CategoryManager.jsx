'use client'

import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import DatatableWrapper from '@/components/Application/Admin/DatatableWrapper'
import DeleteAction from '@/components/Application/Admin/DeleteAction'
import EditAction from '@/components/Application/Admin/EditAction'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { DT_CATEGORY_COLUMN } from '@/lib/column'
import { columnConfig } from '@/lib/helperFunction'
import { ADMIN_CATEGORY_ADD, ADMIN_CATEGORY_EDIT, ADMIN_CATEGORY_PARENT_SHOW, ADMIN_CATEGORY_SHOW, ADMIN_DASHBOARD, ADMIN_TRASH } from '@/routes/AdminPanelRoutes'
import { MenuItem, ListItemIcon } from '@mui/material'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import PublishIcon from '@mui/icons-material/Publish'
import DraftsIcon from '@mui/icons-material/Drafts'
import axios from 'axios'
import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import { FiPlus } from 'react-icons/fi'
import { useQueryClient } from '@tanstack/react-query'
import { showToast } from '@/lib/showToast'

function DisplayOrderCell({ row, onSave }) {
  const [value, setValue] = useState(String(row.original.sortOrder ?? 0))
  const [saving, setSaving] = useState(false)

  const save = async () => {
    const nextValue = Number(value)
    if (!Number.isInteger(nextValue) || nextValue < 0) {
      setValue(String(row.original.sortOrder ?? 0))
      showToast('error', 'Display order must be a whole number of 0 or more.')
      return
    }
    if (nextValue === Number(row.original.sortOrder ?? 0)) return
    setSaving(true)
    const saved = await onSave(row.original._id, nextValue)
    setSaving(false)
    if (!saved) setValue(String(row.original.sortOrder ?? 0))
  }

  return (
    <Input
      aria-label={`Display order for ${row.original.name}`}
      type="number"
      min="0"
      step="1"
      value={value}
      disabled={saving}
      onChange={(event) => setValue(event.target.value)}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      className="h-8 w-24"
    />
  )
}

export default function CategoryManager({ mode }) {
  const isParentManager = mode === 'parents'
  const queryClient = useQueryClient()
  const title = isParentManager ? 'Parent Categories' : 'Sub-Categories'
  const queryKey = isParentManager ? 'parent-category-data' : 'subcategory-data'
  const fetchUrl = isParentManager
    ? '/api/category?rootOnly=true'
    : '/api/category?childOnly=true'
  const createHref = isParentManager
    ? '/admin/category/parents/add'
    : ADMIN_CATEGORY_ADD
  const createLabel = isParentManager ? 'Add Parent Category' : 'Add Sub-Category'

  const toggleVisibility = useCallback(async (category) => {
    try {
      const { data: result } = await axios.patch('/api/category/visibility', {
        ids: [category._id],
        isVisible: category.isVisible === false,
      })
      if (!result.success) throw new Error(result.message)
      showToast('success', result.message)
      await queryClient.invalidateQueries({ queryKey: ['category-data'] })
      await queryClient.invalidateQueries({ queryKey: ['parent-category-data'] })
      await queryClient.invalidateQueries({ queryKey: ['subcategory-data'] })
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message)
    }
  }, [queryClient])

  const changeStatus = useCallback(async (category) => {
    const status = category.status === 'draft' ? 'published' : 'draft'
    try {
      const { data: result } = await axios.patch('/api/category/status', {
        ids: [category._id],
        status,
      })
      if (!result.success) throw new Error(result.message)
      showToast('success', result.message)
      await queryClient.invalidateQueries({ queryKey: ['category-data'] })
      await queryClient.invalidateQueries({ queryKey: ['parent-category-data'] })
      await queryClient.invalidateQueries({ queryKey: ['subcategory-data'] })
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message)
    }
  }, [queryClient])

  const saveDisplayOrder = useCallback(async (id, sortOrder) => {
    try {
      const { data: result } = await axios.patch('/api/category/sort-order', { id, sortOrder })
      if (!result.success) throw new Error(result.message)
      showToast('success', 'Display order updated.')
      await queryClient.invalidateQueries({ queryKey: ['subcategory-data'] })
      await queryClient.invalidateQueries({ queryKey: ['category-data'] })
      return true
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message)
      return false
    }
  }, [queryClient])

  const columns = useMemo(() => {
    const configuredColumns = columnConfig(DT_CATEGORY_COLUMN)
    if (!isParentManager) {
      const displayOrderColumn = configuredColumns.find((column) => column.accessorKey === 'sortOrder')
      if (displayOrderColumn) {
        displayOrderColumn.Cell = ({ row }) => <DisplayOrderCell row={row} onSave={saveDisplayOrder} />
      }
    }
    return configuredColumns
  }, [isParentManager, saveDisplayOrder])

  const action = useCallback((row, deleteType, handleDelete) => {
    const category = row.original
    return [
      <EditAction key="edit" href={ADMIN_CATEGORY_EDIT(category._id)} />,
      <MenuItem key="visibility" onClick={() => toggleVisibility(category)}>
        <ListItemIcon>
          {category.isVisible === false ? <VisibilityIcon /> : <VisibilityOffIcon />}
        </ListItemIcon>
        {category.isVisible === false ? 'Show' : 'Hide'}
      </MenuItem>,
      <MenuItem key="status" onClick={() => changeStatus(category)}>
        <ListItemIcon>
          {category.status === 'draft' ? <PublishIcon /> : <DraftsIcon />}
        </ListItemIcon>
        {category.status === 'draft' ? 'Publish' : 'Save as draft'}
      </MenuItem>,
      <DeleteAction key="delete" handleDelete={handleDelete} row={row} deleteType={deleteType} />,
    ]
  }, [changeStatus, toggleVisibility])

  const breadcrumbData = [
    { href: ADMIN_DASHBOARD, label: 'Home' },
    { href: ADMIN_CATEGORY_PARENT_SHOW, label: 'Category' },
    { href: isParentManager ? ADMIN_CATEGORY_PARENT_SHOW : ADMIN_CATEGORY_SHOW, label: title },
  ]

  return (
    <div>
      <BreadCrumb breadcrumbData={breadcrumbData} />
      <Card className="gap-0 rounded shadow-sm">
        <CardHeader className="border-b px-3 pt-3 [.border-b]:pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold">{title}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {isParentManager
                  ? 'Manage top-level categories shown in your store.'
                  : 'Manage nested categories and their parent relationships.'}
              </p>
            </div>
            <Button asChild>
              <Link href={createHref}>
                <FiPlus />
                {createLabel}
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-0 pt-0">
          <DatatableWrapper
            queryKey={queryKey}
            fetchUrl={fetchUrl}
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
