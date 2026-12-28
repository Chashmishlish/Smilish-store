'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import useFetch from '@/hooks/useFetch'
import { showToast } from '@/lib/showToast'
import { API_REQUEST_TIMEOUT_MS, getApiErrorMessage } from '@/lib/apiRequest'
import { ADMIN_DASHBOARD, ADMIN_PRODUCT_TYPE_SHOW } from '@/routes/AdminPanelRoutes'

const slugFromName = (name) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const ProductTypeEditor = ({ productTypeId }) => {
  const router = useRouter()
  const isEdit = Boolean(productTypeId)
  const { data: typeResponse, loading, error } = useFetch(
    isEdit ? `/api/product-type/get/${productTypeId}` : null
  )
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!typeResponse?.success) return
    setName(typeResponse.data.name || '')
    setSlug(typeResponse.data.slug || '')
  }, [typeResponse])

  useEffect(() => {
    if (!isEdit) setSlug(slugFromName(name))
  }, [isEdit, name])

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const { data } = isEdit
        ? await axios.put('/api/product-type/update', { _id: productTypeId, name }, { timeout: API_REQUEST_TIMEOUT_MS })
        : await axios.post('/api/product-type', { name, slug }, { timeout: API_REQUEST_TIMEOUT_MS })
      if (!data.success) throw new Error(data.message)
      showToast('success', data.message)
      router.push(ADMIN_PRODUCT_TYPE_SHOW)
    } catch (saveError) {
      showToast('error', getApiErrorMessage(saveError, 'Unable to save product type.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="p-6">Loading product type…</div>
  if (isEdit && error) return <div className="p-6 text-destructive" role="alert">{error}</div>

  return (
    <div>
      <BreadCrumb breadcrumbData={[
        { href: ADMIN_DASHBOARD, label: 'Home' },
        { href: ADMIN_PRODUCT_TYPE_SHOW, label: 'Product Types' },
        { href: '', label: isEdit ? 'Edit Product Type' : 'Add Product Type' },
      ]} />
      <Card className="rounded shadow-sm">
        <CardHeader className="border-b">
          <h1 className="text-xl font-semibold">{isEdit ? 'Edit Product Type' : 'Add Product Type'}</h1>
        </CardHeader>
        <CardContent className="pb-5">
          <form onSubmit={save} className="max-w-2xl space-y-5">
            <label className="block space-y-2 text-sm font-medium">
              Product type name
              <Input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} />
            </label>
            <label className="block space-y-2 text-sm font-medium">
              Stable key
              <Input value={slug} readOnly aria-describedby="product-type-key-help" />
              <span id="product-type-key-help" className="block text-xs text-muted-foreground">
                The key is stored on products and cannot be changed after creation.
              </span>
            </label>
            <Button type="submit" disabled={saving || !slug}>{saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Save as Draft'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default ProductTypeEditor
