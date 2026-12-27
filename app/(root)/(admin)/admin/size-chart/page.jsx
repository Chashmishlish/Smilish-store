'use client'

import axios from 'axios'
import { useQueryClient } from '@tanstack/react-query'
import { ListItemIcon, MenuItem } from '@mui/material'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import ArchiveIcon from '@mui/icons-material/Archive'
import UnarchiveIcon from '@mui/icons-material/Unarchive'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import DatatableWrapper from '@/components/Application/Admin/DatatableWrapper'
import DeleteAction from '@/components/Application/Admin/DeleteAction'
import EditAction from '@/components/Application/Admin/EditAction'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { DT_SIZE_CHART_COLUMN } from '@/lib/column'
import { columnConfig } from '@/lib/helperFunction'
import { showToast } from '@/lib/showToast'
import { ADMIN_DASHBOARD, ADMIN_SIZE_CHART_ADD, ADMIN_SIZE_CHART_EDIT, ADMIN_SIZE_CHART_SHOW, ADMIN_TRASH } from '@/routes/AdminPanelRoutes'

const SizeChartList = () => {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['size-chart-data'] })
  const changeStatus = async (id, status) => {
    try {
      const { data } = await axios.put('/api/size-chart/status', { id, status })
      if (!data.success) throw new Error(data.message)
      showToast('success', data.message)
      refresh()
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message)
    }
  }
  const duplicate = async (id) => {
    try {
      const { data } = await axios.post('/api/size-chart/duplicate', { id })
      if (!data.success) throw new Error(data.message)
      showToast('success', data.message)
      refresh()
    } catch (error) {
      showToast('error', error.response?.data?.message || error.message)
    }
  }

  const action = (row, deleteType, handleDelete) => [
    <EditAction key="edit" href={ADMIN_SIZE_CHART_EDIT(row.original._id)} />,
    <MenuItem key="duplicate" onClick={() => duplicate(row.original._id)}>
      <ListItemIcon><ContentCopyIcon /></ListItemIcon>Duplicate
    </MenuItem>,
    <MenuItem key="archive" onClick={() => changeStatus(row.original._id, row.original.status === 'archived' ? 'active' : 'archived')}>
      <ListItemIcon>{row.original.status === 'archived' ? <UnarchiveIcon /> : <ArchiveIcon />}</ListItemIcon>
      {row.original.status === 'archived' ? 'Restore' : 'Archive'}
    </MenuItem>,
    <DeleteAction key="delete" handleDelete={handleDelete} row={row} deleteType={deleteType} />,
  ]

  return (
    <div>
      <BreadCrumb breadcrumbData={[
        { href: ADMIN_DASHBOARD, label: 'Home' },
        { href: ADMIN_SIZE_CHART_SHOW, label: 'Size Charts' },
      ]} />
      <Card className="gap-0 rounded shadow-sm">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">Size Charts</h1>
            <Button asChild><a href={ADMIN_SIZE_CHART_ADD}>Add Size Chart</a></Button>
          </div>
        </CardHeader>
        <CardContent className="px-0 pt-0">
          <DatatableWrapper
            queryKey="size-chart-data"
            fetchUrl="/api/size-chart"
            initialPageSize={10}
            columnsConfig={columnConfig(DT_SIZE_CHART_COLUMN)}
            exportEndpoint="/api/size-chart/export"
            deleteEndpoint="/api/size-chart/delete"
            deleteType="SD"
            trashView={`${ADMIN_TRASH}?trashof=size-chart`}
            createAction={action}
          />
        </CardContent>
      </Card>
    </div>
  )
}

export default SizeChartList
