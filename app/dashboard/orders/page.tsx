import { getUserOrders } from '@/lib/actions/order.actions'
import OrdersClient from './_components/orders-client'

export const dynamic = 'force-dynamic'

export default async function OrdersPage() {
	const orders = await getUserOrders()

	return <OrdersClient initialOrders={orders} />
}
