'use client'

import { useEffect, useState } from 'react'
import axios from 'axios'
import { showToast } from '@/lib/showToast'
import ButtonLoading from '@/components/Application/ButtonLoading'

const dateInput = (value) => value ? new Date(value).toISOString().slice(0, 10) : ''

export default function OrderDeliveryDates({ order }) {
  const [dispatchDate, setDispatchDate] = useState(dateInput(order?.dispatchDate))
  const [deliveryDate, setDeliveryDate] = useState(dateInput(order?.deliveryDate))
  const [saving, setSaving] = useState(false)
  useEffect(() => { setDispatchDate(dateInput(order?.dispatchDate)); setDeliveryDate(dateInput(order?.deliveryDate)) }, [order?._id, order?.dispatchDate, order?.deliveryDate])
  const save = async () => {
    setSaving(true)
    try {
      const response = await axios.put('/api/orders/update-status', { _id: order._id, dispatchDate: dispatchDate || null, deliveryDate: deliveryDate || null })
      if (!response.data?.success) throw new Error(response.data?.message || 'Could not save delivery dates.')
      showToast('success', 'Order dispatch and delivery dates saved.')
    } catch (error) { showToast('error', error.response?.data?.message || error.message || 'Could not save delivery dates.') }
    finally { setSaving(false) }
  }
  return <div className="rounded-xl border bg-white p-5 shadow dark:bg-gray-900"><h4 className="text-lg font-semibold">Dispatch & delivery dates</h4><p className="mb-4 mt-1 text-sm text-muted-foreground">Courier shipment and remittance screens use these saved dates.</p><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1.5 text-sm">Dispatch date<input type="date" value={dispatchDate} onChange={(event) => setDispatchDate(event.target.value)} className="finance-field" /></label><label className="space-y-1.5 text-sm">Delivery date<input type="date" value={deliveryDate} onChange={(event) => setDeliveryDate(event.target.value)} className="finance-field" /></label></div><ButtonLoading type="button" loading={saving} onClick={save} text="Save dates" className="mt-4 cursor-pointer" /></div>
}
