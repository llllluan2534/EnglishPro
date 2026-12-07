'use client'

import { Video } from 'lucide-react'

export interface VideoPlayerProps {
  url: string
  youtubeId?: string
  title?: string
}

function getEmbedUrl(url: string, youtubeId?: string): { type: 'iframe' | 'video'; src: string } {
  if (youtubeId) {
    return { type: 'iframe', src: `https://www.youtube.com/embed/${youtubeId}` }
  }

  if (!url) {
    return { type: 'video', src: '' }
  }

  // Convert standard YouTube watch or short URLs to embed URL
  const ytMatch =
    url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/)
  if (ytMatch && ytMatch[1]) {
    return { type: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}` }
  }

  // Direct video files (.mp4, .webm, .ogg)
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    return { type: 'video', src: url }
  }

  return { type: 'iframe', src: url }
}

export default function VideoPlayer({ url, youtubeId, title }: VideoPlayerProps) {
  const { type, src } = getEmbedUrl(url, youtubeId)

  if (!src) return null

  return (
    <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] p-4 mb-8">
      {title && (
        <div className="flex items-center gap-2 pb-3 mb-3 border-b-2 border-dashed border-[#E7DEC9]">
          <Video size={18} className="text-[#C1432E] shrink-0" />
          <h3 className="font-mono font-bold text-sm text-[#1D2B4F]">{title}</h3>
        </div>
      )}

      <div className="aspect-video w-full border-2 border-[#1D2B4F] bg-black overflow-hidden">
        {type === 'video' ? (
          <video controls className="w-full h-full object-contain" preload="metadata">
            <source src={src} />
            Trình duyệt của bạn không hỗ trợ phát video này.
          </video>
        ) : (
          <iframe
            src={src}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title={title || 'Video bài giảng'}
          />
        )}
      </div>
    </div>
  )
}

