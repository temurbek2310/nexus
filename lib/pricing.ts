const TAX_RATE = 0.12
const SHIPPING_CENTS = 1500

export interface PricedLine {
	price: number
	discountPrice?: number | null
	quantity: number
}

export interface CouponDiscount {
	type: 'Foyiz' | 'Summa'
	value: number
}

const toCents = (amount: number) => Math.round(amount * 100)

// Do'kon sahifalari ham xuddi shu qoidadan foydalanadi: chegirma bo'lsa, o'sha narx
export function unitPrice(product: Omit<PricedLine, 'quantity'>) {
	return product.discountPrice || product.price
}

// Chegirma mahsulotlar summasidan oshmaydi va hech qachon manfiy bo'lmaydi
function couponDiscount(subtotal: number, coupon?: CouponDiscount | null) {
	if (!coupon || !(coupon.value > 0)) return 0

	const discount =
		coupon.type === 'Foyiz'
			? Math.round((subtotal * coupon.value) / 100)
			: toCents(coupon.value)
	return Math.min(discount, subtotal)
}

// Yaxlitlash xatosi bo'lmasligi uchun hisob sentlarda yuritiladi
export function calculateTotals(
	lines: PricedLine[],
	coupon?: CouponDiscount | null,
) {
	let subtotal = 0
	let savings = 0

	for (const line of lines) {
		const unit = toCents(unitPrice(line))
		subtotal += unit * line.quantity
		savings += Math.max(0, toCents(line.price) - unit) * line.quantity
	}

	// Soliq kupon chegirmasidan keyingi summadan olinadi
	const discount = couponDiscount(subtotal, coupon)
	const tax = Math.round((subtotal - discount) * TAX_RATE)
	const shipping = subtotal > 0 ? SHIPPING_CENTS : 0
	const totalCents = subtotal - discount + tax + shipping

	return {
		subtotal: subtotal / 100,
		discount: discount / 100,
		tax: tax / 100,
		shipping: shipping / 100,
		savings: savings / 100,
		total: totalCents / 100,
		totalCents,
	}
}
