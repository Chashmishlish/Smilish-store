'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import { FormControl, MenuItem, Select } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import { orderStatus } from '@/lib/utils'
import { showToast } from '@/lib/showToast'

export default function OrderStatusEditor({ order }) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState(order?.status || 'pending')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setStatus(order?.status || 'pending')
  }, [order?.status])

  const updateStatus = async (nextStatus) => {
    const previousStatus = status
    setStatus(nextStatus)
    setSaving(true)
    try {
      const { data } = await axios.put('/api/orders/update-status', {
        _id: order._id,
        status: nextStatus,
      })
      if (!data.success) throw new Error(data.message || 'Order status could not be updated.')
      await queryClient.invalidateQueries({ queryKey: ['orders-data'] })
      showToast('success', 'Order status updated.')
    } catch (error) {
      setStatus(previousStatus)
      showToast('error', error.response?.data?.message || error.message || 'Order status could not be updated.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormControl size="small" fullWidth>
      <Select
        value={status}
        disabled={saving}
        onChange={(event) => updateStatus(event.target.value)}
        inputProps={{ 'aria-label': `Order ${order?.order_id || ''} status` }}
        sx={{ minWidth: 132, textTransform: 'capitalize', fontSize: 13 }}
      >
        {orderStatus.map((option) => (
          <MenuItem key={option} value={option} sx={{ textTransform: 'capitalize' }}>{option}</MenuItem>
        ))}
      </Select>
    </FormControl>
  )
}
