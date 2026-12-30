import { Schema, model, models } from 'mongoose'

const OrderSchema = new Schema(
	{
		user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
		address: { type: Schema.Types.ObjectId, ref: 'Address', required: true },
		items: [
			{
				product: { type: Schema.Types.ObjectId, ref: 'Product' },
				name: { type: String, required: true },
				brand: { type: String, required: true },
				price: { type: Number, required: true },
				quantity: { type: Number, required: true },
				image: { type: String },
			},
		],
		subtotal: { type: Number, required: true },
		tax: { type: Number, required: true },
		shipping: { type: Number, required: true },
		total: { type: Number, required: true },
		savings: { type: Number, default: 0 },
		coupon: { type: Schema.Types.ObjectId, ref: 'Coupon' },
		couponCode: { type: String },
		discount: { type: Number, default: 0 }, // Kupon chegirmasi
		paymentStatus: {
			type: String,
			enum: ['Kutilmoqda', "To'landi", 'Xatolik'],
			default: 'Kutilmoqda',
		},
		orderStatus: {
			type: String,
			enum: [
				'Yangi',
				'Qabul qilindi',
				'Tayyorlanmoqda',
				'Qadoqlanmoqda',
				"Yo'lda",
				'Yetkazib berildi',
				'Bekor qilingan',
			],
			default: 'Qabul qilindi',
		},
		stripeSessionId: { type: String },
	},
	{ timestamps: true },
)

const Order = models.Order || model('Order', OrderSchema)

export default Order
