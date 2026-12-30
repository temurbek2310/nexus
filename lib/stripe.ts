import 'server-only'

import Stripe from 'stripe'

let client: Stripe | undefined

// Kalit faqat to'lov paytida kerak: u bo'lmasa ham saytning qolgan qismi ishlaydi
export function getStripe() {
	if (!process.env.STRIPE_SECRET_KEY) {
		throw new Error('STRIPE_SECRET_KEY topilmadi')
	}

	client ??= new Stripe(process.env.STRIPE_SECRET_KEY, {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		apiVersion: '2026-08-26.dahlia' as any,
	})
	return client
}
