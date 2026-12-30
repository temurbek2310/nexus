const TAX_RATE = 0.12
const SHIPPING_CENTS = 1500

export interface PricedLine {
	price: number
	discountPrice?: number | null
	quantity: number
}

const toCents = (amount: number) => Math.round(amount * 100)

// Do'kon sahifalari ham xuddi shu qoidadan foydalanadi: chegirma bo'lsa, o'sha narx
export function unitPrice(product: Omit<PricedLine, 'quantity'>) {
	return product.discountPrice || product.price
}

// Yaxlitlash xatosi bo'lmasligi uchun hisob sentlarda yuritiladi
export function calculateTotals(lines: PricedLine[]) {
	let subtotal = 0
	let savings = 0

	for (const line of lines) {
		const unit = toCents(unitPrice(line))
		subtotal += unit * line.quantity
		savings += Math.max(0, toCents(line.price) - unit) * line.quantity
	}

	const tax = Math.round(subtotal * TAX_RATE)
	const shipping = subtotal > 0 ? SHIPPING_CENTS : 0
	const totalCents = subtotal + tax + shipping

	return {
		subtotal: subtotal / 100,
		tax: tax / 100,
		shipping: shipping / 100,
		savings: savings / 100,
		total: totalCents / 100,
		totalCents,
	}
}
