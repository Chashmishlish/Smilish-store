import WebsiteBreadcrumb from '@/components/Application/Website/WebsiteBreadcrumb'

const breadcrumb = { title: 'Returns & Refunds', links: [{ label: 'Returns & Refunds' }] }

export default function ReturnsRefundsPage() {
  return (
    <div>
      <WebsiteBreadcrumb props={breadcrumb} />
      <main className="mx-auto max-w-4xl px-5 py-16 sm:py-20">
        <h1 className="mb-8 text-3xl font-semibold">Returns &amp; Refunds</h1>
        <div className="space-y-6 text-sm leading-7 text-muted-foreground">
          <p>If there is a problem with an item or you would like to request a return, contact our support team with your order number and a description of the issue.</p>
          <section>
            <h2 className="text-base font-semibold text-foreground">Requesting help</h2>
            <p>Use the email or WhatsApp details in the footer so our team can review your order and explain the available next steps.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-foreground">Refunds</h2>
            <p>Refund eligibility and the available resolution depend on the order and the issue. Our support team will confirm the outcome and any next steps after reviewing your request.</p>
          </section>
        </div>
      </main>
    </div>
  )
}
