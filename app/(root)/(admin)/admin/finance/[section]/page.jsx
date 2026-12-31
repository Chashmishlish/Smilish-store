import FinanceWorkspace from '@/components/Application/Admin/FinanceWorkspace'

export default async function FinanceSectionPage({ params }) {
  const { section } = await params
  return <FinanceWorkspace section={section} />
}
