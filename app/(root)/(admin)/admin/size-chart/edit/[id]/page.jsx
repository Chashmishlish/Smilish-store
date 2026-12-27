'use client'

import { use } from 'react'
import SizeChartEditor from '@/components/Application/Admin/SizeChartEditor'

export default function EditSizeChartPage({ params }) {
  const { id } = use(params)
  return <SizeChartEditor chartId={id} />
}
