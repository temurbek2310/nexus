'use client'

import { Input } from '@/components/ui/input'
import { createPaymentIntent } from '@/lib/actions/payments.actions'
import { useCartStore } from '@/store/useCartStore'
import { Elements } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { useState, useTransition } from 'react'
import AddressStep from './AddressStep'
import PaymentStep from './PaymentStep'

const stripePromise = loadStripe(
	process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!,
)

interface Address {
	_id: string
	type: string
	recipient: string
	phone: string
	region: string
	fullAddress: string
	isDefault: boolean
}

interface Totals {
	subtotal: number
	tax: number
	shipping: number
	total: number
	savings: number
	discount: number
}

interface CheckoutClientProps {
	initialAddresses: Address[]
}

export default function CheckoutClient({
	initialAddresses,
}: CheckoutClientProps) {
	const [selectedAddressId, setSelectedAddressId] = useState<string>(
		initialAddresses.find(a => a.isDefault)?._id ||
			initialAddresses[0]?._id ||
			'',
	)
	const [step, setStep] = useState<1 | 2>(1)
	const [clientSecret, setClientSecret] = useState<string | null>(null)
	const [orderId, setOrderId] = useState<string | null>(null) // <--- QO'SHILDI
	// Serverda hisoblangan, haqiqatan yechiladigan summalar
	const [totals, setTotals] = useState<Totals | null>(null)
	const [couponCode, setCouponCode] = useState('')
	const [isPending, startTransition] = useTransition()
	const [errorMsg, setErrorMsg] = useState('')

	const cartItems = useCartStore(state => state.items)

	const handleProceedToPayment = () => {
		if (!selectedAddressId) {
			setErrorMsg('Iltimos, manzilni tanlang')
			return
		}

		startTransition(async () => {
			try {
				const res = await createPaymentIntent({
					addressId: selectedAddressId,
					items: cartItems.map(({ id, quantity }) => ({ id, quantity })),
					couponCode: couponCode.trim(),
				})

				if ('error' in res) {
					setErrorMsg(res.error ?? 'Xatolik yuz berdi')
					return
				}

				if (res.clientSecret) {
					setErrorMsg('')
					setTotals(res.totals)
					setClientSecret(res.clientSecret)
					setOrderId(res.orderId) // <--- orderId saqlanadi
					setStep(2)
				}
			} catch (err: unknown) {
				setErrorMsg(err instanceof Error ? err.message : 'Xatolik yuz berdi')
			}
		})
	}

	return (
		<div className='min-h-screen bg-[#FAFAFA] pt-32 pb-24'>
			<div className='max-w-4xl mx-auto px-4 sm:px-6'>
				<div className='mb-10'>
					<h1 className='font-space-grotesk text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-black mb-2'>
						Buyurtmani rasmiylashtirish
					</h1>
					<p className='font-montserrat text-gray-500 text-sm'>
						{step === 1
							? '1-qadam: Yetkazib berish manzilini tanlang'
							: "2-qadam: Karta ma'lumotlarini kiriting"}
					</p>
				</div>

				<div className='bg-white border border-gray-200 rounded-[2rem] p-4 sm:p-6 md:p-10 shadow-sm'>
					{errorMsg && (
						<div className='mb-6 p-4 bg-red-50 border border-red-200 text-red-600 rounded-xl text-sm font-montserrat'>
							{errorMsg}
						</div>
					)}

					{step === 1 && (
						<AddressStep
							addresses={initialAddresses}
							selectedAddressId={selectedAddressId}
							onSelectAddress={setSelectedAddressId}
							onNext={handleProceedToPayment}
						>
							<div className='mt-4 flex flex-col gap-2 font-montserrat'>
								<label
									htmlFor='couponCode'
									className='text-xs font-semibold uppercase text-gray-500'
								>
									Kupon kodi (ixtiyoriy)
								</label>
								<Input
									id='couponCode'
									value={couponCode}
									onChange={e => setCouponCode(e.target.value.toUpperCase())}
									maxLength={64}
									autoComplete='off'
									placeholder='SUMMER26'
									className='h-12 sm:max-w-xs rounded-xl bg-gray-50/50 border-gray-200 uppercase'
								/>
								<p className='text-xs text-gray-500'>
									Chegirma keyingi qadamda, to'lovdan oldin ko'rsatiladi.
								</p>
							</div>
						</AddressStep>
					)}

					{step === 2 && clientSecret && orderId && totals && (
						<Elements stripe={stripePromise} options={{ clientSecret }}>
							<PaymentStep
								orderId={orderId}
								{...totals}
								couponCode={couponCode.trim()}
								onBack={() => setStep(1)}
							/>
						</Elements>
					)}

					{isPending && (
						<div className='py-10 text-center font-montserrat text-sm text-gray-500'>
							To'lov muhiti tayyorlanmoqda...
						</div>
					)}
				</div>
			</div>
		</div>
	)
}
