import { requireAdmin } from '@/lib/auth'
import { createUploadthing, type FileRouter } from 'uploadthing/next'
import { UploadThingError } from 'uploadthing/server'

const f = createUploadthing()

// Rasmlarni faqat admin panel yuklaydi
async function requireUploader() {
	try {
		const admin = await requireAdmin()
		return { userId: admin.clerkId as string }
	} catch {
		throw new UploadThingError("Rasm yuklash uchun ruxsat yo'q")
	}
}

export const ourFileRouter = {
	categoryImage: f({
		image: { maxFileSize: '4MB', maxFileCount: 1 },
	})
		.middleware(async () => {
			return requireUploader()
		})
		.onUploadComplete(async ({ file }) => {
			// file.url ni file.ufsUrl ga o'zgartirdik:
			return { url: file.ufsUrl }
		}),

	productImages: f({
		image: { maxFileSize: '4MB', maxFileCount: 10 },
	})
		.middleware(async () => {
			return requireUploader()
		})
		.onUploadComplete(async ({ file }) => {
			// Bu yerda ham file.ufsUrl ga o'zgartirdik:
			return { url: file.ufsUrl }
		}),
} satisfies FileRouter

export type OurFileRouter = typeof ourFileRouter
