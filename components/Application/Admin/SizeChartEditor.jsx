'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import Image from 'next/image'
import { useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import MediaModel from '@/components/Application/Admin/MediaModel'
import UploadMedia from '@/components/Application/Admin/UploadMedia'
import useFetch from '@/hooks/useFetch'
import { showToast } from '@/lib/showToast'
import { API_REQUEST_TIMEOUT_MS, getApiErrorMessage } from '@/lib/apiRequest'
import { ADMIN_DASHBOARD, ADMIN_SIZE_CHART_SHOW } from '@/routes/AdminPanelRoutes'

const makeKey = (label) => label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const SizeChartEditor = ({ chartId }) => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const isEdit = Boolean(chartId)
  const { data: chartResponse, loading, error: chartError } = useFetch(isEdit ? `/api/size-chart/get/${chartId}` : null)
  const [name, setName] = useState('')
  const [type, setType] = useState('image')
  const [columns, setColumns] = useState([])
  const [rows, setRows] = useState([])
  const [selectedMedia, setSelectedMedia] = useState([])
  const [mediaOpen, setMediaOpen] = useState(false)
  const [columnLabel, setColumnLabel] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!chartResponse?.success) return
    const chart = chartResponse.data
    setName(chart.name || '')
    setType(chart.type || 'image')
    setColumns(chart.columns || [])
    setRows(chart.rows || [])
    if (chart.media) setSelectedMedia([{ ...chart.media, url: chart.media.secure_url }])
  }, [chartResponse])

  const addColumn = () => {
    const label = columnLabel.trim()
    const key = makeKey(label)
    if (!label || !key || columns.some((column) => column.key === key)) return
    setColumns([...columns, { key, label }])
    setRows(rows.map((row) => ({ values: [...row.values, ''] })))
    setColumnLabel('')
  }

  const removeColumn = (index) => {
    setColumns(columns.filter((_, columnIndex) => columnIndex !== index))
    setRows(rows.map((row) => ({ values: row.values.filter((_, columnIndex) => columnIndex !== index) })))
  }

  const updateCell = (rowIndex, columnIndex, value) => {
    setRows(rows.map((row, currentRow) => currentRow !== rowIndex ? row : {
      values: row.values.map((cell, currentColumn) => currentColumn === columnIndex ? value : cell),
    }))
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...(isEdit ? { _id: chartId } : {}),
        name,
        type,
        media: type === 'image' ? selectedMedia[0]?._id : null,
        columns: type === 'measurements' ? columns : [],
        rows: type === 'measurements' ? rows : [],
      }
      const { data } = isEdit
        ? await axios.put('/api/size-chart/update', payload, { timeout: API_REQUEST_TIMEOUT_MS })
        : await axios.post('/api/size-chart', payload, { timeout: API_REQUEST_TIMEOUT_MS })
      if (!data.success) throw new Error(data.message)
      showToast('success', data.message)
      router.push(ADMIN_SIZE_CHART_SHOW)
    } catch (error) {
      showToast('error', getApiErrorMessage(error, 'Unable to save size chart.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="p-6">Loading size chart…</div>
  if (isEdit && chartError) return <div className="p-6 text-destructive" role="alert">{chartError}</div>

  return (
    <div>
      <BreadCrumb breadcrumbData={[
        { href: ADMIN_DASHBOARD, label: 'Home' },
        { href: ADMIN_SIZE_CHART_SHOW, label: 'Size Charts' },
        { href: '', label: isEdit ? 'Edit Size Chart' : 'Add Size Chart' },
      ]} />
      <Card className="rounded shadow-sm">
        <CardHeader className="border-b">
          <h1 className="text-xl font-semibold">{isEdit ? 'Edit Size Chart' : 'Add Size Chart'}</h1>
        </CardHeader>
        <CardContent className="space-y-5 pb-5">
          <form onSubmit={save} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm font-medium">
                Chart name
                <Input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={120} />
              </label>
              <label className="space-y-2 text-sm font-medium">
                Chart type
                <select className="h-10 w-full rounded-md border bg-background px-3" value={type} onChange={(event) => setType(event.target.value)}>
                  <option value="image">Uploaded image</option>
                  <option value="measurements">Custom measurements</option>
                </select>
              </label>
            </div>

            {type === 'image' ? (
              <div className="space-y-3 rounded border border-dashed p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-medium">Chart image</p>
                  <div className="flex gap-2">
                    <UploadMedia isMultiple={false} queryClient={queryClient} />
                    <Button type="button" variant="outline" onClick={() => setMediaOpen(true)}>Choose uploaded image</Button>
                  </div>
                </div>
                {selectedMedia[0] && (
                  <Image src={selectedMedia[0].url || selectedMedia[0].secure_url} width={480} height={320} alt={name || 'Size chart'} className="max-h-80 w-auto rounded border object-contain" />
                )}
                <MediaModel
                  open={mediaOpen}
                  setOpen={setMediaOpen}
                  selectedMedia={selectedMedia}
                  setSelectedMedia={setSelectedMedia}
                  isMultiple={false}
                  imageOnly
                />
              </div>
            ) : (
              <div className="space-y-4 rounded border p-4">
                <div>
                  <p className="font-medium">Measurement builder</p>
                  <p className="text-sm text-muted-foreground">Add the size and measurement columns you need, then enter each row.</p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input value={columnLabel} onChange={(event) => setColumnLabel(event.target.value)} placeholder="Column label (for example: Chest (cm))" />
                  <Button type="button" onClick={addColumn}>Add column</Button>
                </div>
                {columns.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[500px] border-collapse text-sm">
                      <thead>
                        <tr>
                          {columns.map((column, index) => (
                            <th key={column.key} className="border p-2 text-left">
                              <div className="flex items-center justify-between gap-2">
                                <span>{column.label}</span>
                                <button type="button" className="text-destructive" onClick={() => removeColumn(index)}>Remove</button>
                              </div>
                            </th>
                          ))}
                          <th className="border p-2">Row</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, rowIndex) => (
                          <tr key={rowIndex}>
                            {columns.map((column, columnIndex) => (
                              <td key={column.key} className="border p-1">
                                <Input value={row.values[columnIndex] || ''} onChange={(event) => updateCell(rowIndex, columnIndex, event.target.value)} />
                              </td>
                            ))}
                            <td className="border p-1 text-center">
                              <Button type="button" variant="outline" onClick={() => setRows(rows.filter((_, index) => index !== rowIndex))}>Remove</Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <Button type="button" variant="outline" disabled={columns.length < 2} onClick={() => setRows([...rows, { values: columns.map(() => '') }])}>
                  Add measurement row
                </Button>
              </div>
            )}

            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Save Size Chart'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default SizeChartEditor
