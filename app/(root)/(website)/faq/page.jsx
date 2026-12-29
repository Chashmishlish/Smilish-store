import WebsiteBreadcrumb from '@/components/Application/Website/WebsiteBreadcrumb'

const breadcrumb = { title: 'FAQ', links: [{ label: 'FAQ' }] }

export default function FAQPage() {
  return (
    <div>
      <WebsiteBreadcrumb props={breadcrumb} />
      <main className="mx-auto max-w-4xl px-5 py-16 sm:py-20">
        <h1 className="mb-8 text-3xl font-semibold">Frequently Asked Questions</h1>
        <div className="space-y-7 text-sm leading-7 text-muted-foreground">
          <section>
            <h2 className="text-base font-semibold text-foreground">How do I place an order?</h2>
            <p>Choose a product, select any available options, add it to your cart, and follow checkout to enter your delivery details and confirm the order.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-foreground">How can I check my order?</h2>
            <p>Sign in to your account and open your orders to view the latest available order details and status.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-foreground">What payment methods are available?</h2>
            <p>Available payment options are shown during checkout and may depend on your order and delivery location.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-foreground">How do I ask about a product or order?</h2>
            <p>Contact us using the email or WhatsApp details in the footer and include your order number when asking about an existing order.</p>
          </section>
        </div>
      </main>
    </div>
  )
}
