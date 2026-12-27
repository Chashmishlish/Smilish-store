"use client";

import BreadCrumb from '@/components/Application/Admin/BreadCrumb';
import { ADMIN_DASHBOARD, ADMIN_CATEGORY_SHOW, ADMIN_CATEGORY_EDIT } from '@/routes/AdminPanelRoutes';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import ButtonLoading from "@/components/Application/ButtonLoading";
import { zSchema } from '@/lib/zodSchema';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { use, useState } from 'react';
import { useEffect } from "react";
import slugify from 'slugify';
import { showToast } from '@/lib/showToast';
import axios from 'axios';
import useFetch from '@/hooks/useFetch';
import CategoryHierarchyFields from '@/components/Application/Admin/CategoryHierarchyFields';
import MediaModel from '@/components/Application/Admin/MediaModel';
import Image from 'next/image';
import { z } from 'zod';
const breadcrumbData = [
  { href: ADMIN_DASHBOARD, label: 'Home' },
  { href: ADMIN_CATEGORY_SHOW, label: 'Category' },
  { href: "", label: 'Edit Category' },
];

const EditCategory = ({ params }) => {
  const { id } = use(params);  
  const { data: categoryData } = useFetch(`/api/category/get/${id}`)
  
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState([]);
  const formSchema = zSchema.pick({
    _id: true,
    name: true,
    slug: true
  }).extend({
    parentCategory: z.string(),
    isVisible: z.boolean(),
    showInNavigation: z.boolean(),
    status: z.enum(['draft', 'published']),
    sortOrder: z.number().int().min(0),
  });

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      _id: id,
      name: "",
      slug: "",
      parentCategory: "",
      isVisible: true,
      showInNavigation: true,
      status: 'published',
      sortOrder: 0,
    },
  });

  useEffect(() => {
    if(categoryData && categoryData.success){
      const data = categoryData.data
      form.reset({
        _id: data?._id,
        name: data?.name,
        slug: data?.slug,
        parentCategory: data?.parentCategory || '',
        isVisible: data?.isVisible !== false,
        showInNavigation: data?.showInNavigation !== false,
        status: data?.status || 'published',
        sortOrder: data?.sortOrder ?? 0,
      })
      setSelectedMedia(data?.image?._id
        ? [{ _id: data.image._id, url: data.image.secure_url }]
        : [])
    }

  }, [categoryData])

  useEffect(() => {
    const name = form.getValues('name')
    if (name) {
      form.setValue('slug', slugify(name, { lower: true }));
      // form.setValue('slug', slugify(name).toLowerCase())
    }
  }, [form.watch('name')])


  const onSubmit = async (values) => {
    setLoading(true)
    try {
      const {data: response} = await axios.put('/api/category/update', {
        ...values,
        parentCategory: values.parentCategory || null,
        image: selectedMedia[0]?._id || null,
      })
    if(!response.success){
      throw new Error(response.message)
    }
    showToast('success', response.message)
    } catch (error) {
      showToast('error', error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <BreadCrumb breadcrumbData={breadcrumbData} />

      <Card className="py-0 rounded shadow-sm">
        <CardHeader className="pt-3 px-3 border-b [.border-b]:pb-2">
          <h4 className='text-xl font-semibold'> Edit Category </h4>
        </CardHeader>
        <CardContent className='pb-5'>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>

              <div className="mb-5">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          placeholder="Enter category name "
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="mb-5">
                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Slug</FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          placeholder="Enter slug e.g. mobile-phones"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-3">
                <CategoryHierarchyFields control={form.control} currentId={id} />
              </div>

              <div className="mb-5">
                <p className="text-sm font-medium">Category image (optional)</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <ButtonLoading type="button" onClick={() => setOpen(true)} text="Choose image" />
                  {selectedMedia[0]?.url && (
                    <Image src={selectedMedia[0].url} alt="Selected category" width={80} height={80}
                      unoptimized className="size-20 rounded-lg object-cover" />
                  )}
                  {selectedMedia.length > 0 && (
                    <ButtonLoading type="button" text="Clear image"
                      onClick={() => setSelectedMedia([])} />
                  )}
                </div>
                <MediaModel open={open} setOpen={setOpen} selectedMedia={selectedMedia}
                  setSelectedMedia={setSelectedMedia} isMultiple={false} imageOnly />
              </div>

              <FormField
                control={form.control}
                name="sortOrder"
                render={({ field }) => (
                  <FormItem className="mb-5">
                    <FormLabel>Display order</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="1" {...field}
                        onChange={(event) => field.onChange(Number(event.target.value) || 0)} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem className="mb-5">
                    <FormLabel>Publication status</FormLabel>
                    <FormControl>
                      <select {...field} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isVisible"
                render={({ field }) => (
                  <FormItem className="mb-5 flex items-center gap-3">
                    <FormLabel className="mb-0">Visible on storefront</FormLabel>
                    <FormControl>
                      <input type="checkbox" checked={field.value}
                        onChange={(event) => field.onChange(event.target.checked)}
                        className="size-4 accent-primary" />
                    </FormControl>
                    <span className="text-xs text-gray-500">A hidden or draft parent also hides descendants publicly.</span>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="showInNavigation"
                render={({ field }) => (
                  <FormItem className="mb-5 flex items-center gap-3">
                    <FormLabel className="mb-0">Include in navigation</FormLabel>
                    <FormControl>
                      <input type="checkbox" checked={field.value}
                        onChange={(event) => field.onChange(event.target.checked)}
                        className="size-4 accent-primary" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="mb-3">
                <ButtonLoading
                  loading={loading}
                  type="submit"
                  text=" Update Category"
                  className="cursor-pointer"
                />
              </div>

            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}

export default EditCategory
