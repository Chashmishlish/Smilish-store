import WebsiteBreadcrumb from '@/components/Application/Website/WebsiteBreadcrumb'

const breadcrumb = { title: 'Shipping Information', links: [{ label: 'Shipping Information' }] }

export default function ShippingInformationPage() {
  return (
    <div>
      <WebsiteBreadcrumb props={breadcrumb} />
      <main className="mx-auto max-w-4xl px-5 py-16 sm:py-20">
        <h1 className="mb-8 text-3xl font-semibold">Shipping Information</h1>
        <div className="space-y-6 text-sm leading-7 text-muted-foreground">
          <p>We deliver orders to the address provided at checkout. Please check your name, phone number, and address before confirming your order.</p>
          <section>
            <h2 className="text-base font-semibold text-foreground">Delivery charges</h2>
            <p>The applicable delivery charge, or any free delivery offer, is shown in your order total at checkout before you place the order.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-foreground">Order updates</h2>
            <p>We will share available order updates using the contact details provided with your order. Delivery timing can vary by location and courier availability.</p>
          </section>
          <p>For help with a delivery, contact us using the details in the footer and include your order number.</p>
        </div>
      </main>
    </div>
  )
}
