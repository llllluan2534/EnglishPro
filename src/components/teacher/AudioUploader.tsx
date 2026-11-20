'use client'

import { useCallback, useRef, useState } from 'react'
import { useUpload } from '@/hooks/useUpload'
import { Music, Upload, X, Loader2, Play, Pause, CheckCircle2, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AudioUploaderProps {
  value?: string | null      // URL file audio hiện tại
  onChange?: (url: string | null) => void
  className?: string
  compact?: boolean
}

export default function AudioUploader({ value, onChange, className, compact }: AudioUploaderProps) {
  const { upload } = useUpload()
  const inputRef = useRef<HTMLInputElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [uploading, setUploading] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = useCallback(
    async (file: File) => {
      setError(null)
      setUploading(true)
      try {
        const url = await upload(file, 'audio')
        onChange?.(url)
      } catch (err: any) {
        setError(err.message ?? 'Upload thất bại')
      } finally {
        setUploading(false)
        if (inputRef.current) inputRef.current.value = ''
      }
    },
    [upload, onChange]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files?.[0]
      if (file && file.type.startsWith('audio/')) handleFile(file)
    },
    [handleFile]
  )

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      audio.play()
      setPlaying(true)
    }
  }

  if (compact) {
    return (
      <div className={cn('relative', className)}>
        {value ? (
          <div className="flex items-center justify-between gap-2 p-2 bg-[#DCE9E3]/50 border border-[#4C7A6B]">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); togglePlay() }}
                className="w-7 h-7 bg-[#4C7A6B] text-white flex items-center justify-center border border-[#1D2B4F] shadow-[1px_1px_0_#1D2B4F] hover:bg-[#3D6457] shrink-0 cursor-pointer"
                title={playing ? "Tạm dừng" : "Nghe thử"}
              >
                {playing ? <Pause size={13} /> : <Play size={13} />}
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-mono font-bold text-[#1D2B4F] truncate">
                  {value.split('/').pop() || value}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onChange?.(null) }}
              className="px-2 py-1 bg-[#FFF0ED] text-[#C1432E] hover:bg-[#C1432E] hover:text-white border border-[#C1432E] text-[10px] font-mono font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer shadow-[1px_1px_0_#C1432E]"
              title="Xóa / gỡ bỏ file âm thanh này để chọn file khác"
            >
              <Trash2 size={11} />
              <span>Gỡ file</span>
            </button>
            <audio
              ref={audioRef}
              src={value}
              onEnded={() => setPlaying(false)}
              className="hidden"
            />
          </div>
        ) : (
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => inputRef.current?.click()}
            className="flex items-center justify-center gap-2 px-3 py-2 border border-dashed border-[#1D2B4F] bg-[#FBF6EC] hover:bg-[#FFFDF7] cursor-pointer text-xs font-mono font-bold text-[#1D2B4F] transition-all"
          >
            {uploading ? (
              <>
                <Loader2 className="animate-spin text-[#C1432E]" size={14} />
                <span>Đang tải lên Cloud...</span>
              </>
            ) : (
              <>
                <Upload size={13} className="text-[#C1432E]" />
                <span>Tải lên file âm thanh (.mp3, .wav, .m4a)</span>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm,audio/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFile(file)
              }}
            />
          </div>
        )}
        {error && (
          <p className="text-[11px] font-mono font-bold text-[#C1432E] mt-1">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className={cn('space-y-3', className)}>
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => !value && inputRef.current?.click()}
        className={cn(
          'relative border-2 border-dashed p-6 transition-all',
          value
            ? 'border-[#4C7A6B] bg-[#DCE9E3]/40'
            : 'border-[#1D2B4F] bg-[#FBF6EC] hover:bg-[#FFFDF7] cursor-pointer shadow-[3px_3px_0_#1D2B4F]'
        )}
      >
        {uploading && (
          <div className="absolute inset-0 bg-[#FFFDF7]/90 backdrop-blur-xs flex flex-col items-center justify-center gap-2 z-10">
            <Loader2 className="animate-spin text-[#C1432E]" size={28} />
            <p className="text-xs font-mono font-bold text-[#1D2B4F]">Đang tải lên Cloud Storage…</p>
          </div>
        )}

        {value ? (
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); togglePlay() }}
              className="w-12 h-12 bg-[#4C7A6B] text-white flex items-center justify-center border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] hover:bg-[#3D6457] hover:translate-x-0.5 hover:translate-y-0.5 transition-all shrink-0"
            >
              {playing ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-mono font-bold text-[#1D2B4F] flex items-center gap-1.5 uppercase">
                <CheckCircle2 size={15} className="text-[#4C7A6B] shrink-0" />
                File Audio bài nghe đã sẵn sàng
              </p>
              <p className="text-[11px] font-mono text-[#6B7A94] truncate mt-1 bg-[#FFFDF7] px-2 py-1 border border-[#E7DEC9] inline-block max-w-full">
                {value}
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onChange?.(null) }}
              className="px-2.5 py-1.5 bg-[#FFFDF7] border-2 border-[#C1432E] text-[#C1432E] text-xs font-mono font-bold hover:bg-[#C1432E] hover:text-white transition-colors ml-2 shrink-0 flex items-center gap-1"
            >
              <X size={13} />
              GỠ BỎ
            </button>
            <audio
              ref={audioRef}
              src={value}
              onEnded={() => setPlaying(false)}
              className="hidden"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center py-4">
            <div className="w-12 h-12 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[3px_3px_0_#1D2B4F] flex items-center justify-center">
              <Music className="text-[#C1432E]" size={22} />
            </div>
            <div>
              <p className="text-xs font-mono font-bold text-[#1D2B4F] uppercase tracking-wider">Kéo thả tệp âm thanh vào đây</p>
              <p className="text-[11px] font-mono text-[#6B7A94] mt-1">Hỗ trợ định dạng MP3, WAV, OGG, WebM (tối đa 50MB)</p>
            </div>
            <button
              type="button"
              className="px-4 py-2 bg-[#FFFDF7] border-2 border-[#1D2B4F] text-xs font-mono font-bold text-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#E7DEC9] transition-all flex items-center gap-1.5"
            >
              <Upload size={14} />
              DUYỆT TỆP TỪ MÁY TÍNH
            </button>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs font-mono font-bold text-[#C1432E] flex items-center gap-1.5 px-1">
          <X size={14} className="shrink-0" /> {error}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/webm"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleFile(file)
        }}
      />
    </div>
  )
}
