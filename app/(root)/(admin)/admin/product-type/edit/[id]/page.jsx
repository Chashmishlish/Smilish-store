import ProductTypeEditor from '@/components/Application/Admin/ProductTypeEditor'

const EditProductType = async ({ params }) => {
  const { id } = await params
  return <ProductTypeEditor productTypeId={id} />
}

export default EditProductType
