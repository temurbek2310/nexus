import 'server-only'

import Coupon from '@/lib/models/coupon.model'
import type { CouponDiscount } from '@/lib/pricing'

// Admin faqat sanani tanlaydi va u UTC yarim tunida saqlanadi. Kupon o'sha kun
// oxirigacha, Toshkent vaqti (UTC+5) bilan amal qiladi.
const EXPIRES_AFTER_MS = (24 - 5) * 60 * 60 * 1000
const MAX_CODE_LENGTH = 64

interface CouponDocument extends CouponDiscount {
	_id: { toString(): string }
	code: string
	usageCount: number
	usageLimit: number | null
	expiryDate: string | Date
	status: string
}

export function isCouponExpired(expiryDate: string | Date, now = Date.now()) {
	return now >= new Date(expiryDate).getTime() + EXPIRES_AFTER_MS
}

// Kod brauzerdan keladi, shuning uchun u bilan bog'liq hamma narsa shu yerda tekshiriladi
export async function findUsableCoupon(
	input: unknown,
): Promise<{ coupon: CouponDocument } | { error: string }> {
	const code = typeof input === 'string' ? input.trim().toUpperCase() : ''
	if (!code || code.length > MAX_CODE_LENGTH) {
		return { error: 'Bunday kupon topilmadi' }
	}

	const coupon: CouponDocument | null = await Coupon.findOne({ code }).lean()
	if (!coupon || coupon.status === "To'xtatilgan") {
		return { error: 'Bunday kupon topilmadi' }
	}
	if (coupon.status !== 'Faol' || isCouponExpired(coupon.expiryDate)) {
		return { error: "Kupon muddati o'tgan" }
	}
	if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
		return { error: 'Kupondan foydalanish limiti tugagan' }
	}

	return { coupon }
}

// Faqat to'lov tasdiqlangandan keyin chaqiriladi
export async function recordCouponUse(couponId: unknown) {
	await Coupon.updateOne({ _id: couponId }, { $inc: { usageCount: 1 } })
}
