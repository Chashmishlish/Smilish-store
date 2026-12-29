'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import axios from 'axios'
import Image from 'next/image'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import MediaModel from '@/components/Application/Admin/MediaModel'
import Select from '@/components/Application/Select'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import ButtonLoading from '@/components/Application/ButtonLoading'
import useFetch from '@/hooks/useFetch'
import { showToast } from '@/lib/showToast'
import { API_REQUEST_TIMEOUT_MS, getApiErrorMessage } from '@/lib/apiRequest'
import { ADMIN_DASHBOARD, ADMIN_PRODUCT_VARIANT_SHOW } from '@/routes/AdminPanelRoutes'

const createSku = (product, optionValues, index) => {
  const suffix = optionValues.map((option) => option.value).join('-') || `variant-${index + 1}`
  const safe = `${product?.slug || 'variant'}-${suffix}`.toUpperCase().replace(/[^A-Z0-9-]+/g, '-').replace(/-+/g, '-')
  return `${safe.slice(0, 76)}-${Date.now().toString(36).toUpperCase()}-${index + 1}`
}
const toLocalDateTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const toIsoDateTime = (value) => value ? new Date(value).toISOString() : undefined

const makeRow = (product, index = 0, optionValues = []) => ({
  sku: createSku(product, optionValues, index),
  optionValues,
  color: '',
  size: '',
  stock: 0,
  priceOverride: false,
  mrp: '',
  sellingPrice: '',
  discountType: 'none',
  discountValue: 0,
  discountStartsAt: '',
  discountEndsAt: '',
  status: 'draft',
  media: [],
  selectedMedia: [],
})

const VariantEditor = ({ variantId }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isEdit = Boolean(variantId)
  const presetProductId = searchParams.get('product')
  const publishProductAfterVariant = searchParams.get('publishProduct') === 'true'
  const [productId, setProductId] = useState('')
  const [rows, setRows] = useState([makeRow(null)])
  const [loading, setLoading] = useState(false)
  const [mediaRow, setMediaRow] = useState(null)
  const [mediaOpen, setMediaOpen] = useState(false)
  const { data: productResponse, loading: productsLoading, error: productsError } = useFetch('/api/product/options')
  const { data: variantResponse, loading: variantLoading } = useFetch(
    isEdit ? `/api/product-variant/get/${variantId}` : null
  )

  const products = productResponse?.data || []
  const selectedProduct = products.find((product) => product._id === productId)
  const optionGroups = selectedProduct?.optionGroups || []
  const productOptions = useMemo(() => products.map((product) => ({
    label: `${product.name}${product.status === 'draft' ? ' (Draft)' : ''}`,
    value: product._id,
  })), [products])

  useEffect(() => {
    if (!variantResponse?.success || !variantResponse.data) return
    const variant = variantResponse.data
    const variantProduct = typeof variant.product === 'object' ? variant.product._id : variant.product
    setProductId(variantProduct)
    setRows([{
      ...makeRow(null, 0, variant.optionValues || []),
      ...variant,
      _id: variant._id,
      stock: variant.stock ?? '',
      priceOverride: variant.priceOverride ?? true,
      status: variant.status || 'published',
      discountStartsAt: toLocalDateTime(variant.discountStartsAt),
      discountEndsAt: toLocalDateTime(variant.discountEndsAt),
      selectedMedia: (variant.media || []).map((media) => ({
        _id: media._id,
        url: media.secure_url,
        secure_url: media.secure_url,
      })),
      media: (variant.media || []).map((media) => media._id),
    }])
  }, [variantResponse])

  useEffect(() => {
    if (isEdit || productsLoading || productsError || !presetProductId) return
    if (products.some((product) => product._id === presetProductId)) {
      setProductId(presetProductId)
      setRows([makeRow(products.find((product) => product._id === presetProductId))])
    }
  }, [isEdit, presetProductId, products, productsError, productsLoading])

  useEffect(() => {
    if (!productId || rows.length !== 1 || rows[0]._id) return
    setRows((current) => current.map((row) => ({
      ...row,
      sku: createSku(selectedProduct, row.optionValues, 0),
    })))
  }, [productId, selectedProduct])

  const updateRow = (index, updates) => setRows((current) => current.map((row, rowIndex) =>
    rowIndex === index ? { ...row, ...updates } : row
  ))

  const generateCombinations = () => {
    if (!optionGroups.length || optionGroups.some((group) => !group.values.length)) {
      showToast('error', 'Add values to every product option before generating combinations.')
      return
    }
    let combinations = [[]]
    for (const group of optionGroups) {
      if (combinations.length * group.values.length > 100) {
        showToast('error', 'A single save can contain at most 100 combinations.')
        return
      }
      combinations = combinations.flatMap((combination) =>
        group.values.map((value) => [...combination, { key: group.key, label: group.label, value }])
      )
    }
    setRows(combinations.map((optionValues, index) => makeRow(selectedProduct, index, optionValues)))
  }

  const addCombination = () => {
    if (rows.length >= 100) {
      showToast('error', 'A single save can contain at most 100 variants.')
      return
    }
    setRows((current) => [...current, makeRow(selectedProduct, current.length)])
  }

  const updateMedia = (index, media) => updateRow(index, {
    selectedMedia: media,
    media: media.map((item) => item._id),
  })

  const submit = async (status) => {
    if (!productId) return showToast('error', 'Select a product.')
    setLoading(true)
    try {
      const payloadRows = rows.map((row) => ({
        ...row,
        product: productId,
        status,
        media: row.media,
        priceOverride: row.priceOverride,
        ...(row.priceOverride ? {
          mrp: Number(row.mrp),
          sellingPrice: Number(row.sellingPrice),
          discountValue: Number(row.discountValue || 0),
              discountStartsAt: toIsoDateTime(row.discountStartsAt),
              discountEndsAt: toIsoDateTime(row.discountEndsAt),
        } : {}),
      }))
      const { data } = isEdit
        ? await axios.put('/api/product-variant/update', payloadRows[0], { timeout: API_REQUEST_TIMEOUT_MS })
        : await axios.post('/api/product-variant/create', { variants: payloadRows }, { timeout: API_REQUEST_TIMEOUT_MS })
      if (!data.success) throw new Error(data.message)
      if (!isEdit && publishProductAfterVariant && status === 'published') {
        try {
          const { data: publishResponse } = await axios.put('/api/product/status', {
            ids: [productId],
            status: 'published',
          }, { timeout: API_REQUEST_TIMEOUT_MS })
          if (!publishResponse.success) throw new Error(publishResponse.message)
          showToast('success', 'Variant and product published.')
        } catch (publishError) {
          showToast('error', `Variant saved, but the product remains a draft: ${getApiErrorMessage(publishError, 'Unable to publish product.')}`)
          router.push(ADMIN_PRODUCT_VARIANT_SHOW)
          return
        }
      } else {
        showToast('success', data.message)
      }
      router.push(ADMIN_PRODUCT_VARIANT_SHOW)
    } catch (error) {
      showToast('error', getApiErrorMessage(error, 'Unable to save variants.'))
    } finally {
      setLoading(false)
    }
  }

  if (variantLoading) return <div className="p-6">Loading variant…</div>

  return (
    <div>
      <BreadCrumb breadcrumbData={[
        { href: ADMIN_DASHBOARD, label: 'Home' },
        { href: ADMIN_PRODUCT_VARIANT_SHOW, label: 'Variants' },
        { href: '', label: isEdit ? 'Edit Variant' : 'Add Variants' },
      ]} />
      <Card className="rounded shadow-sm">
        <CardHeader className="border-b">
          <h1 className="text-xl font-semibold">{isEdit ? 'Edit Variant' : 'Add Variants'}</h1>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium">Product</label>
            <Select
              options={productOptions}
              selected={productId}
              setSelected={(value) => {
                if (!isEdit) {
                  setProductId(value)
                  setRows([makeRow(products.find((product) => product._id === value))])
                }
              }}
              isMulti={false}
              placeholder="Select a product"
            />
            {productsLoading && <p className="mt-2 text-sm text-muted-foreground" role="status">Loading products…</p>}
            {productsError && <p className="mt-2 text-sm text-destructive" role="alert">{productsError}</p>}
            {!productsLoading && !productsError && products.length === 0 && (
              <p className="mt-2 text-sm text-muted-foreground">Add a product before creating variants.</p>
            )}
          </div>
          {!productId && !productsLoading && !productsError && products.length > 0 && (
            <p className="text-sm text-muted-foreground">Select a product to configure its variants.</p>
          )}
          {productId && !selectedProduct && !productsLoading && (
            <p className="text-sm text-destructive" role="alert">The selected product is no longer available. Choose another product.</p>
          )}
          {selectedProduct && (
            <>
          {!!optionGroups.length && !isEdit && (
            <Button type="button" variant="outline" onClick={generateCombinations}>Generate all combinations</Button>
          )}
          {rows.map((row, index) => (
            <div key={row._id || index} className="space-y-4 rounded border p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Variant {index + 1}</h2>
                {!isEdit && rows.length > 1 && (
                  <Button type="button" variant="outline" onClick={() => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}>Remove</Button>
                )}
              </div>
              {optionGroups.length ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {optionGroups.map((group) => {
                    const selected = row.optionValues.find((item) => item.key === group.key)?.value || ''
                    return (
                      <label key={group.key} className="space-y-2 text-sm">
                        <span>{group.label}</span>
                        <select
                          className="h-10 w-full rounded-md border bg-background px-3"
                          value={selected}
                          onChange={(event) => {
                            const nextOptions = row.optionValues.filter((item) => item.key !== group.key)
                            if (event.target.value) nextOptions.push({ key: group.key, label: group.label, value: event.target.value })
                            updateRow(index, {
                              optionValues: nextOptions,
                              sku: createSku(selectedProduct, nextOptions, index),
                            })
                          }}
                        >
                          <option value="">Select {group.label}</option>
                          {group.values.map((value) => <option key={value} value={value}>{value}</option>)}
                        </select>
                      </label>
                    )
                  })}
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="space-y-2 text-sm">Color<Input value={row.color || ''} onChange={(event) => updateRow(index, { color: event.target.value })} /></label>
                  <label className="space-y-2 text-sm">Size / option<Input value={row.size || ''} onChange={(event) => updateRow(index, { size: event.target.value })} /></label>
                </div>
              )}
              <label className="block space-y-2 text-sm">SKU<Input value={row.sku} onChange={(event) => updateRow(index, { sku: event.target.value })} /></label>
              <label className="block max-w-xs space-y-2 text-sm">Inventory quantity<Input type="number" min="0" step="1" value={row.stock ?? ''} onChange={(event) => updateRow(index, { stock: event.target.value })} /><span className="block text-xs text-muted-foreground">Leave blank for untracked legacy stock. Set 0 to stop sales until restocked.</span></label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={Boolean(row.priceOverride)} onChange={(event) => updateRow(index, { priceOverride: event.target.checked })} />
                Override product price for this variant
              </label>
              {row.priceOverride && (
                <div className="grid gap-3 md:grid-cols-3">
                  <label className="space-y-2 text-sm">MRP<Input type="number" min="0" step="0.01" value={row.mrp} onChange={(event) => updateRow(index, { mrp: event.target.value })} /></label>
                  <label className="space-y-2 text-sm">Selling price<Input type="number" min="0" step="0.01" value={row.sellingPrice} onChange={(event) => updateRow(index, { sellingPrice: event.target.value })} /></label>
                  <label className="space-y-2 text-sm">Discount type
                    <select className="h-10 w-full rounded-md border bg-background px-3" value={row.discountType || 'none'} onChange={(event) => updateRow(index, { discountType: event.target.value })}>
                      <option value="none">No discount</option><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option><option value="manual">Manual sale price</option>
                    </select>
                  </label>
                  {row.discountType && !['none', 'manual'].includes(row.discountType) && (
                    <label className="space-y-2 text-sm">Discount value<Input type="number" min="0" step="0.01" value={row.discountValue} onChange={(event) => updateRow(index, { discountValue: event.target.value })} /></label>
                  )}
                  {row.discountType !== 'none' && (
                    <>
                      <label className="space-y-2 text-sm">Discount starts (optional)<Input type="datetime-local" value={row.discountStartsAt || ''} onChange={(event) => updateRow(index, { discountStartsAt: event.target.value })} /></label>
                      <label className="space-y-2 text-sm">Discount ends (optional)<Input type="datetime-local" value={row.discountEndsAt || ''} onChange={(event) => updateRow(index, { discountEndsAt: event.target.value })} /></label>
                    </>
                  )}
                </div>
              )}
              <div className="rounded border border-dashed p-4 text-center">
                <MediaModel
                  open={mediaOpen && mediaRow === index}
                  setOpen={(open) => {
                    setMediaOpen(open)
                    if (!open) setMediaRow(null)
                  }}
                  selectedMedia={row.selectedMedia || []}
                  setSelectedMedia={(media) => updateMedia(index, media)}
                  isMultiple
                />
                <div className="mb-3 flex flex-wrap justify-center gap-2">
                  {(row.selectedMedia || []).map((media) => <Image key={media._id} src={media.url || media.secure_url} width={72} height={72} alt={media.alt || ''} className="size-18 rounded border object-cover" />)}
                </div>
                <Button type="button" variant="outline" onClick={() => { setMediaRow(index); setMediaOpen(true) }}>Choose variant images</Button>
              </div>
            </div>
          ))}
          {!isEdit && <Button type="button" variant="outline" onClick={addCombination}>Add another variant</Button>}
          <div className="flex flex-wrap gap-3">
            <ButtonLoading loading={loading} type="button" text="Save as draft" onClick={() => submit('draft')} />
            <ButtonLoading loading={loading} type="button" text="Publish variants" onClick={() => submit('published')} />
          </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default VariantEditor
