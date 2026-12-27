'use client'

import { use } from 'react'
import VariantEditor from '@/components/Application/Admin/VariantEditor'

export default function EditProductVariantPage({ params }) {
  const { id } = use(params)
  return <VariantEditor variantId={id} />
}
