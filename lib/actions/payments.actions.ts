'use server'

import { requireUser } from '@/lib/auth'
import { findUsableCoupon } from '@/lib/coupons'
import Address from '@/lib/models/address.model'
import Order from '@/lib/models/order.model'
import Product from '@/lib/models/product.model'
import { calculateTotals, unitPrice } from '@/lib/pricing'
import { getStripe } from '@/lib/stripe'
import { isValidObjectId } from 'mongoose'

interface CheckoutItem {
	id: string
	quantity: number
}

interface CheckoutProduct {
	_id: { toString(): string }
	title: string
	price: number
	discountPrice?: number | null
	images?: string[]
	specs?: { key?: string; value?: string }[]
}

const isId = (value: unknown): value is string =>
	typeof value === 'string' && isValidObjectId(value)

// Brauzerdan faqat mahsulot ID si, soni va kupon kodi qabul qilinadi. Narx,
// nom, chegirma va jami summa har doim bazadan hisoblanadi.
export async function createPaymentIntent({
	addressId,
	items,
	couponCode,
}: {
	addressId: string
	items: CheckoutItem[]
	couponCode?: string
}) {
	try {
		const user = await requireUser()

		if (!isId(addressId)) return { error: 'Iltimos, manzilni tanlang' }
		const address = await Address.findOne({ _id: addressId, user: user._id })
		if (!address) return { error: 'Manzil topilmadi' }

		if (!Array.isArray(items) || items.length === 0) {
			return { error: "Savatingiz bo'sh" }
		}

		const quantities = new Map<string, number>()
		for (const item of items) {
			if (
				!isId(item?.id) ||
				!Number.isSafeInteger(item.quantity) ||
				item.quantity < 1
			) {
				return { error: "Savatdagi ma'lumotlar noto'g'ri" }
			}
			quantities.set(item.id, (quantities.get(item.id) ?? 0) + item.quantity)
		}

		const products: CheckoutProduct[] = await Product.find({
			_id: { $in: [...quantities.keys()] },
			status: 'Faol',
		}).lean()

		if (products.length !== quantities.size) {
			return {
				error:
					"Savatdagi ba'zi mahsulotlar endi sotuvda yo'q. Savatni yangilang.",
			}
		}

		const couponResult = couponCode ? await findUsableCoupon(couponCode) : null
		if (couponResult && 'error' in couponResult) {
			return { error: couponResult.error }
		}
		const coupon = couponResult?.coupon

		const lines = products.map(product => ({
			product,
			quantity: quantities.get(product._id.toString())!,
		}))
		const { totalCents, ...totals } = calculateTotals(
			lines.map(({ product, quantity }) => ({
				price: product.price,
				discountPrice: product.discountPrice,
				quantity,
			})),
			coupon,
		)

		const newOrder = await Order.create({
			user: user._id,
			address: address._id,
			items: lines.map(({ product, quantity }) => ({
				product: product._id,
				name: product.title,
				brand:
					product.specs?.find(s =>
						['brend', 'brand'].includes(s.key?.toLowerCase() ?? ''),
					)?.value || 'NEXUS',
				price: unitPrice(product),
				quantity,
				image: product.images?.[0] || '/placeholder.png',
			})),
			...totals,
			...(coupon && { coupon: coupon._id, couponCode: coupon.code }),
			paymentStatus: 'Kutilmoqda',
			orderStatus: 'Qabul qilindi',
		})

		const paymentIntent = await getStripe().paymentIntents.create({
			amount: totalCents,
			currency: 'usd',
			metadata: {
				orderId: newOrder._id.toString(),
				userId: user._id.toString(),
			},
			automatic_payment_methods: {
				enabled: true,
			},
		})

		newOrder.stripeSessionId = paymentIntent.id
		await newOrder.save()

		return {
			clientSecret: paymentIntent.client_secret,
			orderId: newOrder._id.toString() as string,
			totals,
		}
	} catch (error: unknown) {
		console.error('PaymentIntent xatoligi:', error)
		return { error: "To'lovni boshlashda xatolik yuz berdi" }
	}
}
