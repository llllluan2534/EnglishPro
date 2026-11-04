import { auth } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { randomUUID } from 'crypto'
import { type UploadFolder } from '@/lib/r2'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm']
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm']

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || !['TEACHER', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Không có quyền truy cập' }, { status: 403 })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const folder = (formData.get('folder') as UploadFolder) || 'images'

    if (!file) {
      return NextResponse.json({ error: 'Không tìm thấy file để tải lên' }, { status: 400 })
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
