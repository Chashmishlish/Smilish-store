'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import Image from 'next/image'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import BreadCrumb from '@/components/Application/Admin/BreadCrumb'
import ButtonLoading from '@/components/Application/ButtonLoading'
import Editor from '@/components/Application/Admin/Editor'
import MediaModel from '@/components/Application/Admin/MediaModel'
import ProductOptionsBuilder from '@/components/Application/Admin/ProductOptionsBuilder'
import Select from '@/components/Application/Select'
import useFetch from '@/hooks/useFetch'
import { showToast } from '@/lib/showToast'
import { calculateProductPrice } from '@/lib/productPricing'
import { productInputSchema } from '@/lib/productSchemas'
import { API_REQUEST_TIMEOUT_MS, getApiErrorMessage } from '@/lib/apiRequest'
import { buildCategoryOptions } from '@/lib/categoryTree'
import { ADMIN_DASHBOARD, ADMIN_PRODUCT_SHOW, ADMIN_PRODUCT_VARIANT_ADD } from '@/routes/AdminPanelRoutes'

const toLocalDateTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

const ProductEditor = ({ productId }) => {
  const router = useRouter()
  const isEdit = Boolean(productId)
  const [loading, setLoading] = useState(false)
  const [mediaOpen, setMediaOpen] = useState(false)
  const [selectedMedia, setSelectedMedia] = useState([])
  const { data: categoryResponse, loading: categoryLoading, error: categoryError } = useFetch('/api/category?deleteType=SD&size=1000')
  const { data: chartResponse, loading: chartLoading, error: chartError } = useFetch('/api/size-chart?size=100')
  const { data: productTypeResponse, loading: productTypeLoading, error: productTypeError } = useFetch('/api/product-type/options')
  const { data: productResponse, loading: productLoading, error: productError } = useFetch(
    isEdit ? `/api/product/get/${productId}` : null
  )

  const form = useForm({
    resolver: zodResolver(productInputSchema),
    defaultValues: {
      name: '',
      slug: '',
      category: '',
      description: '',
      media: [],
      mrp: 0,
      sellingPrice: 0,
      discountType: 'none',
      discountValue: 0,
      discountStartsAt: '',
      discountEndsAt: '',
      productType: '',
      optionGroups: [],
      sizeChart: null,
      status: 'draft',
    },
  })

  const name = useWatch({ control: form.control, name: 'name' })
  const mrp = useWatch({ control: form.control, name: 'mrp' })
  const discountType = useWatch({ control: form.control, name: 'discountType' })
  const discountValue = useWatch({ control: form.control, name: 'discountValue' })
  const discountStartsAt = useWatch({ control: form.control, name: 'discountStartsAt' })
  const discountEndsAt = useWatch({ control: form.control, name: 'discountEndsAt' })
  const sellingPrice = useWatch({ control: form.control, name: 'sellingPrice' })
  const optionGroups = useWatch({ control: form.control, name: 'optionGroups' }) || []
  const selectedProductType = useWatch({ control: form.control, name: 'productType' })
  const selectedChartId = useWatch({ control: form.control, name: 'sizeChart' })
  const categoryOptions = useMemo(
    () => buildCategoryOptions(categoryResponse?.data || []),
    [categoryResponse]
  )
  const managedProductTypes = productTypeResponse?.data || []
  const productTypeOptions = useMemo(() => {
    const options = managedProductTypes.map((type) => ({ label: type.name, value: type.slug }))
    if (isEdit && selectedProductType && !options.some((type) => type.value === selectedProductType)) {
      options.push({ label: `${selectedProductType} (existing)`, value: selectedProductType })
    }
    return options
  }, [isEdit, managedProductTypes, selectedProductType])
  const chartOptions = useMemo(() => [
    { label: 'No size chart', value: '' },
    ...(chartResponse?.data || [])
    .filter((chart) => chart.status === 'active' || chart._id === selectedChartId)
      .map((chart) => ({ label: chart.name, value: chart._id })),
  ], [chartResponse, selectedChartId])

  const computedPrice = useMemo(() => {
    try {
      const currentPrice = Number(sellingPrice || 0)
      return calculateProductPrice({
        mrp: Number(mrp || 0),
        sellingPrice: currentPrice,
        discountType: discountType || 'none',
        discountValue: Number(discountValue || 0),
        discountStartsAt,
        discountEndsAt,
      })
    } catch {
      return { sellingPrice: 0, discountPercentage: 0 }
    }
  }, [discountType, discountValue, discountStartsAt, discountEndsAt, mrp, sellingPrice])

  useEffect(() => {
    if (name) form.setValue('slug', name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
  }, [form, name])

  useEffect(() => {
    if (!productResponse?.success || !productResponse.data) return
    const product = productResponse.data
    const media = (product.media || []).map((item) => ({
      _id: item._id,
      url: item.secure_url,
      secure_url: item.secure_url,
    }))
    const legacyDiscount = Number(product.mrp || 0) > Number(product.sellingPrice || 0)
      && !product.discountType
    form.reset({
      _id: product._id,
      name: product.name || '',
      slug: product.slug || '',
      category: product.category?._id || product.category || '',
      description: product.description || '',
      media: media.map((item) => item._id),
      mrp: product.mrp ?? product.sellingPrice ?? 0,
      sellingPrice: product.sellingPrice ?? 0,
      discountType: product.discountType || (legacyDiscount ? 'manual' : 'none'),
      discountValue: product.discountValue ?? 0,
      discountStartsAt: toLocalDateTime(product.discountStartsAt),
      discountEndsAt: toLocalDateTime(product.discountEndsAt),
      productType: product.productType || 'custom',
      optionGroups: product.optionGroups || [],
      sizeChart: product.sizeChart?._id || product.sizeChart || null,
      status: product.status || 'published',
    })
    setSelectedMedia(media)
  }, [form, productResponse])

  useEffect(() => {
    if (isEdit || productTypeLoading || productTypeError || form.getValues('productType')) return
    if (managedProductTypes.length) form.setValue('productType', managedProductTypes[0].slug)
  }, [form, isEdit, managedProductTypes, productTypeError, productTypeLoading])

  useEffect(() => {
    if (!isEdit || discountType === 'manual') return
    form.setValue('sellingPrice', computedPrice.sellingPrice, { shouldValidate: false })
  }, [computedPrice.sellingPrice, discountType, form, isEdit])

  const handleMediaChange = (media) => {
    setSelectedMedia(media)
    form.setValue('media', media.map((item) => item._id), { shouldValidate: true })
  }

  const submit = async (values, status) => {
    setLoading(true)
    try {
      const savedStatus = !isEdit && status === 'published' ? 'draft' : status
      const payload = {
        ...values,
        status: savedStatus,
        sizeChart: values.sizeChart || null,
        media: selectedMedia.map((item) => item._id),
        ...(discountType !== 'manual' ? { sellingPrice: computedPrice.sellingPrice } : {}),
      }
      const { data } = isEdit
        ? await axios.put('/api/product/update', payload, { timeout: API_REQUEST_TIMEOUT_MS })
        : await axios.post('/api/product/create', payload, { timeout: API_REQUEST_TIMEOUT_MS })
      if (!data.success) throw new Error(data.message || 'Unable to save product.')
      form.setValue('status', savedStatus)
      if (!isEdit) {
        if (status === 'published') {
          const createdProductId = data.data?._id
          if (!createdProductId) throw new Error('Product was saved, but its ID was not returned. Add a variant from the product list to publish it.')
          showToast('success', 'Product saved as draft. Add and publish a variant to finish publishing it.')
          router.push(`${ADMIN_PRODUCT_VARIANT_ADD}?product=${encodeURIComponent(createdProductId)}&publishProduct=true`)
        } else {
          showToast('success', data.message)
          router.push(ADMIN_PRODUCT_SHOW)
        }
      } else {
        showToast('success', data.message)
      }
    } catch (error) {
      showToast('error', getApiErrorMessage(error, 'Unable to save product.'))
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitStatus = (status) => {
    form.handleSubmit((values) => submit(values, status))()
  }

  const editor = (_, instance) => {
    form.setValue('description', instance.getData(), { shouldValidate: true })
  }

  if (productLoading) return <div className="p-6">Loading product…</div>
  if (isEdit && productError) return <div className="p-6 text-destructive" role="alert">{productError}</div>

  return (
    <div>
      <BreadCrumb breadcrumbData={[
        { href: ADMIN_DASHBOARD, label: 'Home' },
        { href: ADMIN_PRODUCT_SHOW, label: 'Products' },
        { href: '', label: isEdit ? 'Edit Product' : 'Add Product' },
      ]} />
      <Card className="rounded shadow-sm">
        <CardHeader className="border-b">
          <h1 className="text-xl font-semibold">{isEdit ? 'Edit Product' : 'Add Product'}</h1>
        </CardHeader>
        <CardContent className="pb-5">
          <Form {...form}>
            <form onSubmit={(event) => event.preventDefault()} className="space-y-6">
              <div className="grid gap-5 md:grid-cols-2">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Product name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="slug" render={({ field }) => (
                  <FormItem><FormLabel>Slug</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="category" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <FormControl><Select options={categoryOptions} selected={field.value} setSelected={field.onChange} isMulti={false} /></FormControl>
                    <FormMessage>{categoryError || (categoryLoading ? 'Loading categories…' : categoryOptions.length ? undefined : 'Create a category before adding products.')}</FormMessage>
                  </FormItem>
                )} />
                <FormField control={form.control} name="productType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product type</FormLabel>
                    <FormControl>
                      <select
                        className="h-10 w-full rounded-md border bg-background px-3"
                        {...field}
                        disabled={productTypeLoading || Boolean(productTypeError) || !productTypeOptions.length}
                      >
                        <option value="">Select a product type</option>
                        {productTypeOptions.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                      </select>
                    </FormControl>
                    <FormMessage>{productTypeError || (productTypeLoading ? 'Loading product types…' : !productTypeOptions.length ? 'Create and publish a product type before adding products.' : undefined)}</FormMessage>
                  </FormItem>
                )} />
                <FormField control={form.control} name="sizeChart" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Size chart</FormLabel>
                    <FormControl><Select options={chartOptions} selected={field.value || ''} setSelected={(value) => field.onChange(value || null)} isMulti={false} /></FormControl>
                    <FormMessage>{chartError || (chartLoading ? 'Loading size charts…' : undefined)}</FormMessage>
                  </FormItem>
                )} />
                <FormField control={form.control} name="mrp" render={({ field }) => (
                  <FormItem><FormLabel>Regular price (PKR)</FormLabel><FormControl><Input type="number" min="0" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="discountType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Discount</FormLabel>
                    <FormControl>
                      <select className="h-10 w-full rounded-md border bg-background px-3" {...field}>
                        <option value="none">No discount</option>
                        <option value="percentage">Percentage</option>
                        <option value="fixed">Fixed amount</option>
                        <option value="manual">Manual sale price</option>
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                {discountType !== 'none' && discountType !== 'manual' && (
                  <FormField control={form.control} name="discountValue" render={({ field }) => (
                    <FormItem><FormLabel>{discountType === 'percentage' ? 'Discount (%)' : 'Discount amount (PKR)'}</FormLabel><FormControl><Input type="number" min="0" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                )}
                {discountType !== 'none' && (
                  <>
                    <FormField control={form.control} name="discountStartsAt" render={({ field }) => (
                      <FormItem><FormLabel>Discount starts (optional)</FormLabel><FormControl><Input type="datetime-local" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="discountEndsAt" render={({ field }) => (
                      <FormItem><FormLabel>Discount ends (optional)</FormLabel><FormControl><Input type="datetime-local" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </>
                )}
                {discountType === 'manual' && (
                  <FormField control={form.control} name="sellingPrice" render={({ field }) => (
                    <FormItem><FormLabel>Sale price (PKR)</FormLabel><FormControl><Input type="number" min="0" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                )}
                <div className="rounded border p-3">
                  <p className="text-sm text-muted-foreground">Final price</p>
                  <p className="text-lg font-semibold">{Number(computedPrice.sellingPrice || 0).toLocaleString('en-PK')} PKR</p>
                  <p className="text-sm">Discount: {computedPrice.discountPercentage || 0}%</p>
                </div>
                <div className="md:col-span-2">
                  <ProductOptionsBuilder
                    value={optionGroups}
                    onChange={(next) => form.setValue('optionGroups', next, { shouldValidate: true })}
                  />
                </div>
                <div className="md:col-span-2">
                  <FormLabel>Description</FormLabel>
                  <Editor onChange={editor} initialData={form.getValues('description')} />
                  <FormMessage>{form.formState.errors.description?.message}</FormMessage>
                </div>
                <div className="md:col-span-2 rounded border border-dashed p-5 text-center">
                  <MediaModel open={mediaOpen} setOpen={setMediaOpen} selectedMedia={selectedMedia} setSelectedMedia={handleMediaChange} isMultiple />
                  <div className="mb-3 flex flex-wrap justify-center gap-2">
                    {selectedMedia.map((media) => (
                      <Image key={media._id} src={media.url || media.secure_url} width={100} height={100} alt={media.alt || ''} className="size-24 rounded border object-cover" />
                    ))}
                  </div>
                  <Button type="button" variant="outline" onClick={() => setMediaOpen(true)}>Choose product images</Button>
                  <FormMessage>{form.formState.errors.media?.message}</FormMessage>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <ButtonLoading loading={loading} disabled={productTypeLoading || Boolean(productTypeError) || !productTypeOptions.length} type="button" text="Save as Draft" onClick={() => handleSubmitStatus('draft')} />
                <ButtonLoading loading={loading} disabled={productTypeLoading || Boolean(productTypeError) || !productTypeOptions.length} type="button" text="Publish" onClick={() => handleSubmitStatus('published')} />
                {isEdit && (
                  <Button type="button" variant="outline" disabled={loading} onClick={() => handleSubmitStatus('archived')}>
                    Archive
                  </Button>
                )}
              </div>
              <input type="hidden" {...form.register('sellingPrice')} />
              <input type="hidden" {...form.register('status')} />
              <input type="hidden" {...form.register('media')} />
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}

export default ProductEditor
