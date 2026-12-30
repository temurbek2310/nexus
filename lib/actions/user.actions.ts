'use server'

import { requireAdmin } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { connection } from 'next/server'
import User from '../models/user.model'
import { connectToDatabase } from '../mongoose'

export interface IUser {
	_id: string
	clerkId: string
	email: string
	username?: string
	firstName?: string
	lastName?: string
	photo?: string
	role: 'user' | 'admin'
	createdAt: string
}

export async function getUsers({
	query = '',
	page = 1,
	limit = 10,
}: {
	query?: string
	page?: number
	limit?: number
}) {
	try {
		await requireAdmin()
		await connection()
		await connectToDatabase()

		const skip = (page - 1) * limit

		const searchFilter = query
			? {
					$or: [
						{ firstName: { $regex: query, $options: 'i' } },
						{ lastName: { $regex: query, $options: 'i' } },
						{ email: { $regex: query, $options: 'i' } },
						{ username: { $regex: query, $options: 'i' } },
					],
				}
			: {}

		const users = await User.find(searchFilter)
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit)

		const totalUsers = await User.countDocuments(searchFilter)
		const totalPages = Math.ceil(totalUsers / limit)

		return {
			users: JSON.parse(JSON.stringify(users)) as IUser[],
			totalPages,
			currentPage: page,
			totalUsers,
		}
	} catch (error: unknown) {
		console.error('Foydalanuvchilarni olishda xatolik:', error)
		return { users: [], totalPages: 1, currentPage: 1, totalUsers: 0 }
	}
}

export async function toggleUserRole(id: string) {
	try {
		const admin = await requireAdmin()
		// Oxirgi admin o'zini tasodifan bloklab qo'ymasligi uchun
		if (admin._id.toString() === id) {
			throw new Error("O'z rolingizni o'zgartira olmaysiz")
		}

		const user = await User.findById(id)
		if (!user) throw new Error('Foydalanuvchi topilmadi')
		user.role = user.role === 'admin' ? 'user' : 'admin'
		await user.save()
		revalidatePath('/admin/users')
	} catch (error: unknown) {
		throw new Error(
			`Rolni o'zgartirishda xatolik: ${error instanceof Error ? error.message : String(error)}`,
		)
	}
}
