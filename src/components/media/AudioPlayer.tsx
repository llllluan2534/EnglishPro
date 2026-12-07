'use client'

import { useState, useRef, useEffect } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Headphones,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'

export interface AudioPlayerProps {
  src: string
  title?: string
  description?: string
  transcript?: string
  badgeLabel?: string
}

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5]

export default function AudioPlayer({
  src,
  title = 'Bài nghe (Audio)',
  description,
  transcript,
  badgeLabel,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [showTranscript, setShowTranscript] = useState(true)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration)
      }
    }
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime)
    const handleEnded = () => setIsPlaying(false)

    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('ended', handleEnded)

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('ended', handleEnded)
    }
  }, [src])

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      audio.play().catch((err) => console.error('Audio play error:', err))
      setIsPlaying(true)
    }
  }

  const handleRestart = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = 0
    setCurrentTime(0)
    if (!isPlaying) {
      audio.play().catch(() => {})
      setIsPlaying(true)
    }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current
    if (!audio) return
    const newTime = parseFloat(e.target.value)
    audio.currentTime = newTime
    setCurrentTime(newTime)
  }

  const toggleMute = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = !isMuted
    setIsMuted(!isMuted)
  }

  const cyclePlaybackSpeed = () => {
    const audio = audioRef.current
    const nextIdx = (PLAYBACK_SPEEDS.indexOf(playbackRate) + 1) % PLAYBACK_SPEEDS.length
    const nextSpeed = PLAYBACK_SPEEDS[nextIdx]
    setPlaybackRate(nextSpeed)
    if (audio) {
      audio.playbackRate = nextSpeed
    }
  }

  const formatTime = (sec: number) => {
    if (!sec || isNaN(sec)) return '00:00'
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0

  return (
    <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] p-5 mb-6">
      <audio ref={audioRef} src={src} preload="metadata" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b-2 border-dashed border-[#E7DEC9]">
        <div className="flex items-center gap-2.5">
          {badgeLabel && (
            <span className="px-2 py-0.5 bg-[#1D2B4F] text-[#FBF6EC] font-mono text-[10px] font-bold uppercase tracking-wider">
              {badgeLabel}
            </span>
          )}
          <h3 className="font-mono font-bold text-[#1D2B4F] text-sm flex items-center gap-2">
            <Headphones size={18} className="text-[#C1432E] shrink-0" />
            <span>{title}</span>
          </h3>
        </div>
        {description && (
          <span className="text-[11px] font-mono text-[#6B7A94]">{description}</span>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-[#FBF6EC] border-2 border-[#1D2B4F] p-3">
        {/* Play / Pause */}
        <button
          type="button"
          onClick={togglePlay}
          className="w-10 h-10 bg-[#C1432E] text-white border-2 border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F] hover:bg-[#a63623] active:translate-x-0.5 active:translate-y-0.5 flex items-center justify-center transition-all cursor-pointer shrink-0"
          title={isPlaying ? 'Tạm dừng' : 'Phát audio'}
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
        </button>

        {/* Restart */}
        <button
          type="button"
          onClick={handleRestart}
          className="w-9 h-9 bg-[#FFFDF7] text-[#1D2B4F] border border-[#1D2B4F] hover:bg-[#E7DEC9] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title="Nghe lại từ đầu"
        >
          <RotateCcw size={15} />
        </button>

        {/* Seek & Time */}
        <div className="flex-1 min-w-[160px] flex flex-col gap-1">
          <div className="relative w-full h-3 bg-[#FFFDF7] border border-[#1D2B4F] overflow-hidden">
            <div
              className="h-full bg-[#1D2B4F] transition-all duration-100"
              style={{ width: `${progressPercent}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              aria-label="Thanh tua âm thanh"
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono font-bold text-[#6B7A94]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Speed Toggle */}
        <button
          type="button"
          onClick={cyclePlaybackSpeed}
          className="px-2.5 h-9 bg-[#FFFDF7] text-[#1D2B4F] border border-[#1D2B4F] hover:bg-[#1D2B4F] hover:text-white font-mono text-xs font-bold transition-colors cursor-pointer shrink-0"
          title="Đổi tốc độ phát"
        >
          {playbackRate}x
        </button>

        {/* Mute Toggle */}
        <button
          type="button"
          onClick={toggleMute}
          className="w-9 h-9 bg-[#FFFDF7] text-[#1D2B4F] border border-[#1D2B4F] hover:bg-[#E7DEC9] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title={isMuted ? 'Bật âm thanh' : 'Tắt tiếng'}
        >
          {isMuted ? <VolumeX size={16} className="text-[#C1432E]" /> : <Volume2 size={16} />}
        </button>
      </div>

      {/* Transcript (if available) */}
      {transcript && (
        <div className="mt-3 pt-3 border-t border-dashed border-[#E7DEC9]">
          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#1D2B4F] hover:text-[#C1432E] transition-colors cursor-pointer mb-2"
          >
            <FileText size={14} className="text-[#C1432E]" />
            <span>{showTranscript ? 'Ẩn lời thoại (Transcript)' : 'Hiện lời thoại (Transcript)'}</span>
            {showTranscript ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {showTranscript && (
            <div className="p-3.5 bg-[#FBF6EC] border-l-4 border-[#1D2B4F] text-sm text-[#1D2B4F] leading-relaxed font-serif italic whitespace-pre-line">
              {transcript}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

