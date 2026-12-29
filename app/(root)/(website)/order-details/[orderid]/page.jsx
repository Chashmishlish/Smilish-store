import OrderDetailsView from './OrderDetailsView'
import axios from 'axios'

const OrderDetails = async ({ params }) => {
  const { orderid } = await params
  let orderData = null

  try {
    const response = await axios.get(`${process.env.NEXT_PUBLIC_API_BASE_URL}/orders/get/${encodeURIComponent(orderid)}`)
    orderData = response.data?.data || null
  } catch {
    orderData = null
  }

  return (
    <div>
      {orderData ? <OrderDetailsView order={orderData} /> : (
        <div className="flex min-h-80 items-center justify-center px-4 py-20">
          <p className="text-center text-lg font-semibold text-rose-600">Order not found. Please check the order number and try again.</p>
        </div>
      )}
    </div>
  )
}

export default OrderDetails
