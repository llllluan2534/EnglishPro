import { requireRole } from '@/lib/auth-helpers'
import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { randomUUID } from 'crypto'
import { type UploadFolder } from '@/lib/r2'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm']
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm']

const MAX_FILE_SIZES: Record<UploadFolder, number> = {
  images: 10 * 1024 * 1024, // 10MB
  audio: 25 * 1024 * 1024,  // 25MB
  video: 50 * 1024 * 1024,  // 50MB
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireRole('TEACHER', 'ADMIN')
  if (errorResponse) return errorResponse

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const folder = (formData.get('folder') as UploadFolder) || 'images'

    if (!file) {
      return NextResponse.json({ error: 'Không tìm thấy file để tải lên' }, { status: 400 })
    }

    const maxSize = MAX_FILE_SIZES[folder] ?? MAX_FILE_SIZES.images
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `Dung lượng file vượt quá giới hạn (${Math.round(maxSize / 1024 / 1024)}MB)` },
        { status: 413 }
      )
    }

    const allowedTypes: Record<UploadFolder, string[]> = {
      images: ALLOWED_IMAGE_TYPES,
      audio: ALLOWED_AUDIO_TYPES,
      video: ALLOWED_VIDEO_TYPES,
    }

    if (!allowedTypes[folder]?.includes(file.type)) {
      return NextResponse.json(
        { error: `Định dạng "${file.type}" không được hỗ trợ trong thư mục "${folder}"` },
        { status: 400 }
      )
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const ext = path.extname(file.name) || (folder === 'audio' ? '.mp3' : '.png')
    const fileName = `${randomUUID()}${ext}`

    // Thư mục lưu cục bộ: public/uploads/[folder]
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads', folder)
    await mkdir(uploadsDir, { recursive: true })

    const filePath = path.join(uploadsDir, fileName)
    await writeFile(filePath, buffer)

    const publicUrl = `/uploads/${folder}/${fileName}`

    return NextResponse.json({
      success: true,
      publicUrl,
      fileName,
    })
  } catch (error: any) {
    console.error('[LOCAL_UPLOAD_ERROR]', error)
    return NextResponse.json(
      { error: error.message || 'Lỗi lưu trữ file cục bộ' },
      { status: 500 }
    )
  }
}
