import 'server-only'

import type { IUser } from '@/lib/actions/user.actions'
import User from '@/lib/models/user.model'
import { connectToDatabase } from '@/lib/mongoose'
import { revalidatePath } from 'next/cache'

// Bu funksiyalar faqat imzosi tekshirilgan Clerk webhook uchun. Ular 'use server'
// faylida emas, shuning uchun brauzerdan chaqirib bo'lmaydi.

interface CreateUserParams {
	clerkId: string
	email: string
	username?: string
	firstName?: string
	lastName?: string
	photo?: string
}

interface UpdateUserParams {
	username?: string
	firstName?: string
	lastName?: string
	photo?: string
	email?: string
}

export async function createUser(user: CreateUserParams): Promise<IUser> {
	try {
		await connectToDatabase()
		const newUser = await User.create(user)
		return JSON.parse(JSON.stringify(newUser))
	} catch (error: unknown) {
		console.error('User yaratishda xatolik:', error)
		throw new Error(
			`User yaratishda xatolik: ${error instanceof Error ? error.message : String(error)}`,
		)
	}
}

export async function updateUser(
	clerkId: string,
	user: UpdateUserParams,
): Promise<IUser> {
	try {
		await connectToDatabase()
		const updatedUser = await User.findOneAndUpdate({ clerkId }, user, {
			new: true,
		})
		if (!updatedUser) throw new Error('User update failed')
		return JSON.parse(JSON.stringify(updatedUser))
	} catch (error: unknown) {
		console.error('User yangilashda xatolik:', error)
		throw new Error(
			`User yangilashda xatolik: ${error instanceof Error ? error.message : String(error)}`,
		)
	}
}

export async function deleteUser(clerkId: string): Promise<IUser | null> {
	try {
		await connectToDatabase()
		const userToDelete = await User.findOne({ clerkId })
		if (!userToDelete) throw new Error('User not found')
		const deletedUser = await User.findByIdAndDelete(userToDelete._id)
		revalidatePath('/')
		return deletedUser ? JSON.parse(JSON.stringify(deletedUser)) : null
	} catch (error: unknown) {
		console.error("User o'chirishda xatolik:", error)
		throw new Error(
			`User o'chirishda xatolik: ${error instanceof Error ? error.message : String(error)}`,
		)
	}
}
