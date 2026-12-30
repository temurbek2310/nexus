import 'server-only'

import User from '@/lib/models/user.model'
import { connectToDatabase } from '@/lib/mongoose'
import { auth } from '@clerk/nextjs/server'
import { notFound } from 'next/navigation'

// Tizimga kirgan foydalanuvchini bazadan topadi. Kim ekanligi faqat Clerk
// sessiyasidan olinadi, brauzer yuborgan ID ga hech qachon ishonilmaydi.
export async function getCurrentUser() {
	const { userId } = await auth()
	if (!userId) return null

	await connectToDatabase()
	return User.findOne({ clerkId: userId })
}

export async function requireUser() {
	const user = await getCurrentUser()
	if (!user) throw new Error("Autentifikatsiyadan o'tilmagan")
	return user
}

// Server action va API lar uchun: admin bo'lmasa xato qaytaradi
export async function requireAdmin() {
	const user = await requireUser()
	if (user.role !== 'admin') throw new Error("Bu amal uchun ruxsat yo'q")
	return user
}

// Sahifalar uchun: kirmaganlarni login sahifasiga yuboradi, boshqalarga 404
export async function requireAdminPage() {
	const { userId, redirectToSignIn } = await auth()
	if (!userId) return redirectToSignIn()

	const user = await getCurrentUser()
	if (user?.role !== 'admin') notFound()
	return user
}
