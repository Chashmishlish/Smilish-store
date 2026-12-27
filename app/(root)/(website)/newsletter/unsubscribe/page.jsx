import NewsletterUnsubscribe from '@/components/Application/Website/NewsletterUnsubscribe'

export default async function NewsletterUnsubscribePage({ searchParams }) {
  const params = await searchParams
  const token = typeof params?.token === 'string' ? params.token : ''

  return <NewsletterUnsubscribe token={token} />
}
