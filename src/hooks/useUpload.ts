'use client'

import { useCallback, type ChangeEvent } from 'react'
import { type UploadFolder } from '@/lib/r2'

type UseUploadReturn = {
  upload: (file: File, folder?: UploadFolder) => Promise<string>
}

/**
 * Hook tiện ích để upload file lên R2 qua pre-signed URL.
 * Trả về public URL của file sau khi upload.
 */
export function useUpload(): UseUploadReturn {
  const upload = useCallback(async (file: File, folder: UploadFolder = 'images'): Promise<string> => {
    // 1. Thử xin pre-signed URL từ Cloudflare R2
    try {
      const presignRes = await fetch('/api/upload/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, mimeType: file.type, folder }),
      })

      // Nếu R2 cấu hình thành công (200 OK)
      if (presignRes.ok) {
        const { presignedUrl, publicUrl } = await presignRes.json() as {
          presignedUrl: string
          publicUrl: string
          key: string
        }

        const uploadRes = await fetch(presignedUrl, {
          method: 'PUT',
          body: file,
          headers: { 'Content-Type': file.type },
        })

        if (uploadRes.ok) {
          return publicUrl
        }
      }
    } catch (e) {
      // Bỏ qua lỗi R2 và chuyển sang fallback cục bộ bên dưới
    }

    // 2. Fallback upload trực tiếp về server lưu vào /public/uploads/ (Local Storage)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', folder)

    const localRes = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    })

    if (!localRes.ok) {
      const data = await localRes.json().catch(() => ({}))
      throw new Error(data.error || 'Upload file thất bại')
    }

    const { publicUrl } = await localRes.json()
    return publicUrl
  }, [])

  return { upload }
}
