"use client";

import BreadCrumb from '@/components/Application/Admin/BreadCrumb';
import { ADMIN_DASHBOARD, ADMIN_CATEGORY_SHOW } from '@/routes/AdminPanelRoutes';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import ButtonLoading from "@/components/Application/ButtonLoading";
import { zSchema } from '@/lib/zodSchema';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useState } from 'react';
import { useEffect } from "react";
import slugify from 'slugify';
import { showToast } from '@/lib/showToast';
import axios from 'axios';
import { z } from 'zod';
import CategoryHierarchyFields from '@/components/Application/Admin/CategoryHierarchyFields';
import MediaModel from '@/components/Application/Admin/MediaModel';
import Image from 'next/image';
const breadcrumbData = [
  { href: ADMIN_DASHBOARD, label: 'Home' },
  { href: ADMIN_CATEGORY_SHOW, label: 'Category' },
  { href: "", label: 'Add Category' },
];

const AddCategory = () => {
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState([]);
  const formSchema = zSchema.pick({
    name: true,
    slug: true
  }).extend({
    department: z.enum(['men', 'women', 'unisex']),
    parentCategory: z.string(),
    isVisible: z.boolean(),
    sortOrder: z.number().int().min(0),
  });

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      slug: "",
      department: "unisex",
      parentCategory: "",
      isVisible: true,
      sortOrder: 0,
    },
  });

  // console.log(form);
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
      const {data: response} = await axios.post('/api/category/create', {
        ...values,
        parentCategory: values.parentCategory || null,
        image: selectedMedia[0]?._id || null,
      })
    if(!response.success){
      throw new Error(response.message)
    }
    form.reset()
    setSelectedMedia([])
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
          <h4 className='text-xl font-semibold'> Add Category </h4>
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
                <CategoryHierarchyFields control={form.control} />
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
                name="isVisible"
                render={({ field }) => (
                  <FormItem className="mb-5 flex items-center gap-3">
                    <FormLabel className="mb-0">Show this category</FormLabel>
                    <FormControl>
                      <input type="checkbox" checked={field.value}
                        onChange={(event) => field.onChange(event.target.checked)}
                        className="size-4 accent-primary" />
                    </FormControl>
                    <span className="text-xs text-gray-500">A hidden parent also hides this category publicly.</span>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="mb-3">
                <ButtonLoading
                  loading={loading}
                  type="submit"
                  text=" Add Category"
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

export default AddCategory
//https://www.npmjs.com/package/slugify terminal: npm i slugify
//npm i material-react-table @mui/material @mui/x-date-pickers @mui/icons-material @emotion/react @emotion/styled
//https://www.material-react-table.com/