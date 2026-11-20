'use client'

import { useCallback, useRef, useEffect, useState } from 'react'
import { useEditor, EditorContent, type Editor, Node, ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Highlight from '@tiptap/extension-highlight'
import TextAlign from '@tiptap/extension-text-align'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import { TextStyle, Color } from '@tiptap/extension-text-style'
import {
  Bold, Italic, Underline as UnderlineIcon, Code,
  Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Minus, Undo, Redo,
  AlignLeft, AlignCenter, AlignRight,
  Highlighter, Link2, ImageIcon, Loader2, Table,
  Plus, Trash2, Headphones, Music, X, Check, Pin,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUpload } from '@/hooks/useUpload'
import { sanitizeTableHtml } from '@/lib/sanitizeTableHtml'

// Component React NodeView trực tiếp cho Audio Player trong trình soạn thảo TipTap
function AudioNodeView({ node, deleteNode }: any) {
  const { src, title, description } = node.attrs || {}
  return (
    <NodeViewWrapper
      contentEditable={false}
      className="inline-audio-player not-prose my-4 p-4 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] relative group select-none"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2.5 pb-2 border-b-2 border-dashed border-[#E7DEC9]">
        <span className="font-mono font-bold text-xs text-[#1D2B4F] flex items-center gap-2">
          🎧 {title || 'Bài nghe (Audio)'}
        </span>
        <div className="flex items-center gap-2 flex-wrap">
          {description && (
            <span className="text-[11px] font-mono text-[#6B7A94]">{description}</span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              if (window.confirm('Bạn có chắc muốn xóa phần nghe audio này khỏi bài đọc không?')) {
                deleteNode()
              }
            }}
            className="text-[#C1432E] hover:text-white hover:bg-[#C1432E] text-[11px] font-mono font-bold px-2.5 py-1 border-2 border-[#C1432E] bg-[#FFF0ED] transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-[2px_2px_0_#C1432E]"
            title="Bấm để xóa ngay phần nghe này khỏi bài đọc nếu chèn nhầm"
          >
            <Trash2 size={12} />
            <span>Xóa audio này</span>
          </button>
        </div>
      </div>
      {src ? (
        <audio controls className="w-full h-10" preload="metadata" src={src}>
          <source src={src} type="audio/mpeg" />
        </audio>
      ) : (
        <p className="text-xs font-mono text-[#6B7A94] italic">(Chưa có file âm thanh)</p>
      )}
    </NodeViewWrapper>
  )
}

// --- Custom Native Audio Player Extension cho TipTap chèn ngay tại vị trí con trỏ ---
export const CustomAudio = Node.create({
  name: 'customAudio',
  group: 'block',
  selectable: true,
  draggable: true,
  atom: true,

  addAttributes() {
    return {
      src: { default: null },
      title: { default: 'Bài nghe (Audio)' },
      description: { default: '' },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-audio-player]',
        getAttrs: (dom) => {
          if (typeof dom === 'string') return null
          const el = dom as HTMLElement
          const audio = el.querySelector('audio')
          return {
            src: audio?.getAttribute('src') || el.getAttribute('data-src') || '',
            title: el.getAttribute('data-title') || 'Bài nghe (Audio)',
            description: el.getAttribute('data-description') || '',
          }
        },
      },
      {
        tag: 'audio',
        getAttrs: (dom) => {
          if (typeof dom === 'string') return null
          const el = dom as HTMLAudioElement
          return {
            src: el.getAttribute('src') || el.querySelector('source')?.getAttribute('src') || '',
            title: el.getAttribute('data-title') || el.getAttribute('title') || 'Bài nghe (Audio)',
            description: el.getAttribute('data-description') || '',
          }
        },
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    const title = HTMLAttributes.title || 'Bài nghe (Audio)'
    const desc = HTMLAttributes.description || ''
    const src = HTMLAttributes.src || ''

    const headerChildren: any[] = [
      [
        'span',
        { class: 'font-mono font-bold text-xs text-[#1D2B4F] flex items-center gap-2' },
        '🎧 ' + title,
      ],
    ]

    if (desc) {
      headerChildren.push([
        'span',
        { class: 'text-[11px] font-mono text-[#6B7A94]' },
        desc,
      ])
    }

    return [
      'div',
      {
        'data-audio-player': 'true',
        'data-src': src,
        'data-title': title,
        'data-description': desc,
        class: 'inline-audio-player not-prose my-4 p-4 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F]',
      },
      [
        'div',
        { class: 'flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2.5 pb-2 border-b-2 border-dashed border-[#E7DEC9]' },
        ...headerChildren,
      ],
      [
        'audio',
        {
          controls: 'true',
          class: 'w-full h-10',
          preload: 'metadata',
          src: src,
        },
        ['source', { src: src, type: 'audio/mpeg' }],
      ],
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(AudioNodeView)
  },
})

// --- Custom Native Table Extensions cho TipTap không cần cài thêm module ngoài ---
export const CustomTable = Node.create({
  name: 'table',
  group: 'block',
  content: 'tableRow+',
  isolating: true,
  parseHTML() {
    return [
      {
        tag: 'table',
        getAttrs: (dom) => {
          if (typeof dom === 'string') return null
          const el = dom as HTMLElement
          // Tìm số lượng cột lớn nhất trong các hàng
          const rows = Array.from(el.querySelectorAll('tr'))
          let maxCols = 0
          rows.forEach((r) => {
            const count = r.querySelectorAll('th, td').length
            if (count > maxCols) maxCols = count
          })
          // Nếu có các hàng bị thiếu cột (ví dụ 3 hàng chỉ có 2 cột so với 3 cột) -> tự động xóa hẳn các hàng này
          if (maxCols > 1) {
            rows.forEach((r) => {
              const count = r.querySelectorAll('th, td').length
              if (count < maxCols) {
                r.remove()
              }
            })
          }
          return null
        },
      },
    ]
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'table',
      {
        ...HTMLAttributes,
        class: cn(
          'w-full border-collapse my-4 border-2 border-[#1D2B4F] bg-[#FFFDF7] shadow-[4px_4px_0_#1D2B4F]',
          HTMLAttributes.class
        ),
      },
      0,
    ]
  },
})

export const CustomTableRow = Node.create({
  name: 'tableRow',
  content: '(tableCell | tableHeader)*',
  parseHTML() {
    return [{ tag: 'tr' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['tr', { ...HTMLAttributes, class: cn('border-b border-[#D8CDAE] even:bg-[#FBF6EC] hover:bg-[#F3E9CF]/60 transition-colors', HTMLAttributes.class) }, 0]
  },
})

export const CustomTableHeader = Node.create({
  name: 'tableHeader',
  content: 'inline*',
  isolating: true,
  parseHTML() {
    return [{ tag: 'th' }]
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'th',
      {
        ...HTMLAttributes,
        class: cn(
          'bg-[#1D2B4F] text-[#FBF6EC] font-mono font-bold text-xs uppercase tracking-wider text-left p-3 border border-[#3A4A72] min-h-[40px]',
          HTMLAttributes.class
        ),
      },
      0,
    ]
  },
  addKeyboardShortcuts() {
    return {
      Enter: () => this.editor.commands.setHardBreak(),
      'Shift-Enter': () => this.editor.commands.setHardBreak(),
    }
  },
})

export const CustomTableCell = Node.create({
  name: 'tableCell',
  content: 'inline*',
  isolating: true,
  parseHTML() {
    return [{ tag: 'td' }]
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'td',
      {
        ...HTMLAttributes,
        class: cn(
          'p-3 border border-[#D8CDAE] text-[#1D2B4F] text-sm leading-relaxed min-w-[70px] min-h-[40px] align-top bg-inherit focus:outline-2 focus:outline-[#C1432E] focus:bg-[#FFF4D6]',
          HTMLAttributes.class
        ),
      },
      0,
    ]
  },
  addKeyboardShortcuts() {
    return {
      Enter: () => this.editor.commands.setHardBreak(),
      'Shift-Enter': () => this.editor.commands.setHardBreak(),
    }
  },
})

export interface AudioOption {
  url: string
  title: string
  description?: string
}

interface RichTextEditorProps {
  content?: string
  placeholder?: string
  onChange?: (html: string) => void
  className?: string
  minHeight?: number
  availableAudios?: AudioOption[]
}

// --- Toolbar Button ---
function ToolBtn({
  onClick,
  active,
  title,
  disabled,
  children,
}: {
  onClick: () => void
  active?: boolean
  title?: string
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'w-8 h-8 flex items-center justify-center text-[#1D2B4F] transition-all hover:bg-[#E7DEC9] disabled:opacity-30 disabled:cursor-not-allowed border border-transparent',
        active && 'bg-[#1D2B4F] text-white border-[#1D2B4F] shadow-[1px_1px_0_#C1432E]'
      )}
    >
      {children}
    </button>
  )
}

// --- Divider ---
function Divider() {
  return <div className="w-px h-5 bg-[#D8CDAE] mx-1 shrink-0" />
}

// --- Table Picker: chọn số cột × số hàng bằng lưới (phong cách vintage của project) ---
const PICKER_COLS = 8
const PICKER_ROWS = 8

function TablePicker({ onPick }: { onPick: (cols: number, rows: number) => void }) {
  const [open, setOpen] = useState(false)
  const [hover, setHover] = useState<{ c: number; r: number }>({ c: 0, r: 0 })
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as globalThis.Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const pick = (c: number, r: number) => {
    setOpen(false)
    setHover({ c: 0, r: 0 })
    onPick(c, r)
  }

  return (
    <div ref={wrapRef} className="relative">
      <ToolBtn onClick={() => setOpen((o) => !o)} active={open} title="Chèn bảng">
        <Table size={15} />
      </ToolBtn>

      {open && (
        <div className="absolute right-0 top-full mt-2 z-30 p-3 bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[4px_4px_0_#1D2B4F] animate-in fade-in slide-in-from-top-1">
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6B7A94] mb-2 whitespace-nowrap">
            Chọn kích thước bảng
          </p>
          <div
            className="grid gap-[3px]"
            style={{ gridTemplateColumns: `repeat(${PICKER_COLS}, 1.25rem)` }}
            onMouseLeave={() => setHover({ c: 0, r: 0 })}
          >
            {Array.from({ length: PICKER_ROWS * PICKER_COLS }, (_, i) => {
              const r = Math.floor(i / PICKER_COLS) + 1
              const c = (i % PICKER_COLS) + 1
              const on = c <= hover.c && r <= hover.r
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`${c} cột × ${r} hàng`}
                  onMouseEnter={() => setHover({ c, r })}
                  onFocus={() => setHover({ c, r })}
                  onClick={() => pick(c, r)}
                  className={cn(
                    'w-5 h-5 border transition-colors',
                    on ? 'bg-[#E3A73B] border-[#1D2B4F]' : 'bg-white border-[#D8CDAE] hover:border-[#1D2B4F]'
                  )}
                />
              )
            })}
          </div>
          <p className="mt-2 font-mono text-xs font-bold text-[#1D2B4F] text-center min-h-[1rem]">
            {hover.c > 0 ? (
              <>
                <span className="text-[#C1432E]">{hover.c}</span> cột ×{' '}
                <span className="text-[#C1432E]">{hover.r}</span> hàng
              </>
            ) : (
              <span className="text-[#6B7A94] font-normal">Di chuột để chọn</span>
            )}
          </p>
        </div>
      )}
    </div>
  )
}

// --- Main Toolbar ---
function Toolbar({
  editor,
  availableAudios = [],
}: {
  editor: Editor
  availableAudios?: AudioOption[]
}) {
  const { upload } = useUpload()
  const imageInputRef = useRef<HTMLInputElement>(null)

  const insertTable = useCallback(
    (cols: number, rows: number) => {
      let headerCells = ''
      for (let c = 0; c < cols; c++) headerCells += '<th></th>'

      let bodyRows = ''
      for (let r = 0; r < rows - 1; r++) {
        let rowCells = ''
        for (let c = 0; c < cols; c++) rowCells += '<td></td>'
        bodyRows += `<tr>${rowCells}</tr>`
      }

      // HTML phải liền mạch, không xuống dòng/khoảng trắng giữa các thẻ,
      // nếu không ProseMirror sẽ bọc khoảng trắng đó thành các hàng 1 ô thừa.
      const tableHtml = `<table><tr>${headerCells}</tr>${bodyRows}</table><p></p>`
      editor.chain().focus().insertContent(tableHtml, { parseOptions: { preserveWhitespace: false } }).run()

      // Tự động đặt con trỏ vào ngay ô đầu tiên của bảng vừa tạo để thanh tác vụ xuất hiện liền lập tức
      setTimeout(() => {
        const { state } = editor.view
        let firstCellPos = -1
        state.doc.descendants((node, pos) => {
          if (firstCellPos !== -1) return false
          if (node.type.name === 'tableHeader' || node.type.name === 'tableCell') {
            firstCellPos = pos + 1
            return false
          }
        })
        if (firstCellPos !== -1) {
          editor.commands.setTextSelection(firstCellPos)
          editor.commands.focus()
        }
      }, 30)
    },
    [editor]
  )

  const handleImageUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      try {
        const url = await upload(file, 'images')
        editor.chain().focus().setImage({ src: url, alt: file.name }).run()
      } catch (err) {
        console.error('[IMAGE_UPLOAD_FAIL]', err)
        alert('Upload ảnh thất bại. Vui lòng kiểm tra cấu hình R2.')
      }
    },
    [editor, upload]
  )

  const [showAudioModal, setShowAudioModal] = useState(false)
  const [audioTitle, setAudioTitle] = useState('')
  const [audioDesc, setAudioDesc] = useState('')
  const [audioUrl, setAudioUrl] = useState('')
  const [uploadingAudio, setUploadingAudio] = useState(false)
  const audioFileInputRef = useRef<HTMLInputElement>(null)

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingAudio(true)
    try {
      const url = await upload(file, 'audio')
      setAudioUrl(url)
      if (!audioTitle) {
        setAudioTitle(file.name.replace(/\.[^/.]+$/, ''))
      }
    } catch (err) {
      console.error('[AUDIO_UPLOAD_FAIL]', err)
      alert('Upload audio thất bại. Vui lòng kiểm tra lại.')
    } finally {
      setUploadingAudio(false)
      if (audioFileInputRef.current) audioFileInputRef.current.value = ''
    }
  }

  const handleInsertAudio = () => {
    if (!audioUrl.trim()) {
      alert('Vui lòng tải lên file hoặc dán URL âm thanh trước khi chèn.')
      return
    }
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'customAudio',
        attrs: {
          src: audioUrl.trim(),
          title: audioTitle.trim() || 'Bài nghe (Audio)',
          description: audioDesc.trim() || '',
        },
      })
      .run()
    setShowAudioModal(false)
    setAudioTitle('')
    setAudioDesc('')
    setAudioUrl('')
  }

  const setLink = useCallback(() => {
    const prev = editor.getAttributes('link').href as string
    const url = window.prompt('Nhập URL:', prev)
    if (url === null) return // Bấm Cancel
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url, target: '_blank' }).run()
  }, [editor])

  return (
    <div className="flex flex-wrap items-center gap-1 p-2 border-b-2 border-[#1D2B4F] bg-[#FBF6EC] sticky top-0 z-30 shadow-[0_2px_4px_rgba(29,43,79,0.08)]">
      {/* History */}
      <ToolBtn onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Hoàn tác (Ctrl+Z)">
        <Undo size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Làm lại (Ctrl+Y)">
        <Redo size={15} />
      </ToolBtn>

      <Divider />

      {/* Headings */}
      <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive('heading', { level: 1 })} title="Tiêu đề 1">
        <Heading1 size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })} title="Tiêu đề 2">
        <Heading2 size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive('heading', { level: 3 })} title="Tiêu đề 3">
        <Heading3 size={15} />
      </ToolBtn>

      <Divider />

      {/* Inline formatting */}
      <ToolBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="In đậm (Ctrl+B)">
        <Bold size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="In nghiêng (Ctrl+I)">
        <Italic size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')} title="Gạch chân (Ctrl+U)">
        <UnderlineIcon size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleHighlight().run()} active={editor.isActive('highlight')} title="Highlight từ vựng">
        <Highlighter size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive('code')} title="Inline code">
        <Code size={15} />
      </ToolBtn>

      <Divider />

      {/* Alignment */}
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign('left').run()} active={editor.isActive({ textAlign: 'left' })} title="Căn trái">
        <AlignLeft size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign('center').run()} active={editor.isActive({ textAlign: 'center' })} title="Căn giữa">
        <AlignCenter size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setTextAlign('right').run()} active={editor.isActive({ textAlign: 'right' })} title="Căn phải">
        <AlignRight size={15} />
      </ToolBtn>

      <Divider />

      {/* Lists */}
      <ToolBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Danh sách gạch đầu dòng">
        <List size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Danh sách đánh số">
        <ListOrdered size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')} title="Trích dẫn">
        <Quote size={15} />
      </ToolBtn>
      <ToolBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Đường kẻ ngang">
        <Minus size={15} />
      </ToolBtn>

      <Divider />

      {/* Link & Image */}
      <ToolBtn onClick={setLink} active={editor.isActive('link')} title="Chèn/Sửa link">
        <Link2 size={15} />
      </ToolBtn>

      <ToolBtn onClick={() => imageInputRef.current?.click()} title="Chèn ảnh (upload lên R2)">
        <ImageIcon size={15} />
      </ToolBtn>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleImageUpload}
      />

      {/* Audio Button */}
      <ToolBtn onClick={() => setShowAudioModal(true)} title="Chèn âm thanh Audio vào vị trí con trỏ trong bài">
        <Headphones size={15} />
      </ToolBtn>

      <Divider />

      {/* Table Action: chọn kích thước bảng bằng lưới, tạo bảng trắng không điền sẵn chữ mẫu */}
      <TablePicker onPick={insertTable} />

      {/* Modal Chèn Audio */}
      {showAudioModal && (
        <div className="fixed inset-0 z-50 bg-[#1D2B4F]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border-2 border-[#1D2B4F] shadow-[8px_8px_0_#1D2B4F] w-full max-w-md p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b-2 border-dashed border-[#E7DEC9]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-[#6B46C1] text-white flex items-center justify-center border border-[#1D2B4F] shadow-[2px_2px_0_#1D2B4F]">
                  <Music size={16} />
                </div>
                <h3 className="font-mono font-bold text-sm text-[#1D2B4F] uppercase tracking-wide">
                  Chèn Audio vào bài viết
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAudioModal(false)}
                className="p-1 text-[#6B7A94] hover:text-[#C1432E] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Chọn nhanh từ danh sách audio đã tải lên ở bài học */}
              {availableAudios.length > 0 && (
                <div className="space-y-2 pb-3 border-b border-dashed border-[#E7DEC9]">
                  <span className="text-[11px] font-mono font-bold text-[#6B7A94] uppercase tracking-wider block">
                    ⚡ Chọn nhanh từ Audio của bài học:
                  </span>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {availableAudios.map((a, i) => (
                      <button
                        key={a.url || i}
                        type="button"
                        onClick={() => {
                          editor
                            .chain()
                            .focus()
                            .insertContent({
                              type: 'customAudio',
                              attrs: {
                                src: a.url,
                                title: a.title || `Track ${i + 1}`,
                                description: a.description || '',
                              },
                            })
                            .run()
                          setShowAudioModal(false)
                        }}
                        className="w-full text-left p-2.5 bg-[#FBF6EC] border border-[#1D2B4F] hover:bg-[#DCE9E3] hover:border-[#4C7A6B] transition-all flex items-center justify-between gap-2 group cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-mono font-bold text-xs text-[#1D2B4F] truncate group-hover:text-[#4C7A6B]">
                            🎧 {a.title || `Track ${i + 1}`}
                          </div>
                          {a.description && (
                            <div className="text-[10px] font-mono text-[#6B7A94] truncate">
                              {a.description}
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 px-2 py-0.5 bg-[#1D2B4F] text-white text-[10px] font-mono font-bold group-hover:bg-[#4C7A6B]">
                          Chèn &rarr;
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="text-[11px] font-mono font-bold text-[#1D2B4F] uppercase tracking-wider block mb-2">
                  {availableAudios.length > 0 ? 'Hoặc nhập / tải lên file âm thanh mới:' : 'Thông tin file âm thanh:'}
                </span>
                <label className="block text-[11px] font-mono font-bold text-[#1D2B4F] mb-1">
                  Tiêu đề phần nghe (vd: Track 01: 1.1 Listen and repeat):
                </label>
                <input
                  type="text"
                  value={audioTitle}
                  onChange={(e) => setAudioTitle(e.target.value)}
                  placeholder="Nhập tên bài nghe..."
                  className="w-full px-3 py-2 bg-[#FBF6EC] border border-[#1D2B4F] text-xs font-mono font-medium focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#1D2B4F] mb-1">
                  Ghi chú / Chỉ dẫn (vd: Nghe và lặp lại theo mẫu):
                </label>
                <input
                  type="text"
                  value={audioDesc}
                  onChange={(e) => setAudioDesc(e.target.value)}
                  placeholder="Ghi chú hướng dẫn học sinh..."
                  className="w-full px-3 py-2 bg-[#FBF6EC] border border-[#1D2B4F] text-xs font-mono font-medium focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#1D2B4F] mb-1">
                  File âm thanh (Tải lên hoặc dán URL):
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={audioUrl}
                    onChange={(e) => setAudioUrl(e.target.value)}
                    placeholder="https://... hoặc tải file bên cạnh"
                    className="flex-1 px-3 py-2 bg-[#FBF6EC] border border-[#1D2B4F] text-xs font-mono font-medium focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => audioFileInputRef.current?.click()}
                    disabled={uploadingAudio}
                    className="px-3 py-2 bg-[#1D2B4F] text-white text-xs font-mono font-bold border border-[#1D2B4F] shadow-[2px_2px_0_#C1432E] hover:bg-[#2A3C6B] transition-all disabled:opacity-50 shrink-0"
                  >
                    {uploadingAudio ? 'Đang tải...' : 'Tải file'}
                  </button>
                  <input
                    ref={audioFileInputRef}
                    type="file"
                    accept="audio/mpeg,audio/mp3,audio/wav,audio/m4a,audio/*"
                    className="hidden"
                    onChange={handleAudioUpload}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-dashed border-[#E7DEC9]">
              <button
                type="button"
                onClick={() => setShowAudioModal(false)}
                className="px-4 py-2 bg-[#FBF6EC] border border-[#1D2B4F] text-xs font-mono font-bold text-[#1D2B4F] hover:bg-[#E7DEC9] transition-all"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleInsertAudio}
                className="px-4 py-2 bg-[#C1432E] text-white border border-[#1D2B4F] text-xs font-mono font-bold shadow-[2px_2px_0_#1D2B4F] hover:bg-[#A83724] transition-all"
              >
                Chèn vào bài viết
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// --- Thanh điều khiển bảng nổi ngay tại chỗ (Floating Table Bubble Bar) ---
function TableInplaceControls({
  editor,
  containerRef,
}: {
  editor: Editor
  containerRef: React.RefObject<HTMLDivElement | null>
}) {
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null)
  const [hoveredTable, setHoveredTable] = useState<HTMLTableElement | null>(null)
  const barRef = useRef<HTMLDivElement>(null)

  // Lắng nghe di chuột: chỉ hiển thị khi rê chuột vào bảng hoặc rê chuột lên chính thanh công cụ
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let isOverBar = false

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target) return

      // Nếu đang hover trên chính thanh tác vụ bảng thì giữ nguyên trạng thái
      if (barRef.current && barRef.current.contains(target)) {
        isOverBar = true
        return
      }
      isOverBar = false

      // Kiểm tra xem chuột có đang nằm trên thẻ table nào không
      const table = target.closest('table') as HTMLTableElement | null
      if (table && container.contains(table)) {
        setHoveredTable(table)
      } else {
        setHoveredTable(null)
      }
    }

    const handleMouseLeave = () => {
      if (!isOverBar) {
        setHoveredTable(null)
      }
    }

    container.addEventListener('mousemove', handleMouseMove)
    container.addEventListener('mouseleave', handleMouseLeave)
    return () => {
      container.removeEventListener('mousemove', handleMouseMove)
      container.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [containerRef])

  const updateCoords = useCallback(() => {
    if (!editor?.view?.dom || !containerRef.current) return

    // 1. Kiểm tra xem con trỏ chuột/soạn thảo có đang nằm trong bảng không
    const isInsideTable =
      editor.isActive('table') ||
      editor.isActive('tableRow') ||
      editor.isActive('tableCell') ||
      editor.isActive('tableHeader')

    // 2. CHỈ hiển thị khi con trỏ ở trong bảng HOẶC chuột đang rê vào bảng
    if (!isInsideTable && !hoveredTable) {
      setCoords(null)
      return
    }

    // Xác định phần tử bảng mục tiêu
    let activeTableEl: HTMLTableElement | null = null

    if (isInsideTable) {
      try {
        const { $from } = editor.state.selection
        const domAtPos = editor.view.domAtPos($from.pos)
        const node = domAtPos.node
        const el = node instanceof Element ? node : node.parentElement
        activeTableEl = (el?.closest('table') as HTMLTableElement) || null
      } catch {
        // ignore
      }
    }

    // Nếu con trỏ ở ngoài nhưng chuột đang rê vào bảng
    if (!activeTableEl && hoveredTable) {
      activeTableEl = hoveredTable
    }

    // Nếu không có bảng nào đang được chọn hoặc hover -> ẩn hoàn toàn
    if (!activeTableEl) {
      setCoords(null)
      return
    }

    const containerRect = containerRef.current.getBoundingClientRect()
    const tableRect = activeTableEl.getBoundingClientRect()

    // Khoảng cách tương đối từ đỉnh vùng soạn thảo đến mép trên của bảng
    const relativeTop = tableRect.top - containerRect.top + containerRef.current.scrollTop
    const relativeLeft = tableRect.left - containerRect.left + containerRef.current.scrollLeft

    // Đặt thanh tác vụ ngay phía trên bảng (cách mép trên 38px)
    let top = relativeTop - 38
    // Nếu quá sát đỉnh editor (ít hơn 40px), hiển thị ngay sát mép dưới của bảng để không bị che khuất
    if (relativeTop < 40) {
      top = relativeTop + tableRect.height + 8
    }

    const left = Math.max(8, relativeLeft)
    setCoords({ top, left })
  }, [editor, containerRef, hoveredTable])

  useEffect(() => {
    updateCoords()

    editor.on('selectionUpdate', updateCoords)
    editor.on('transaction', updateCoords)
    editor.on('update', updateCoords)
    editor.on('focus', updateCoords)

    window.addEventListener('scroll', updateCoords, true)
    window.addEventListener('resize', updateCoords)

    // Cập nhật lại sau 1 nhịp render DOM
    const timer = setTimeout(updateCoords, 60)

    return () => {
      clearTimeout(timer)
      editor.off('selectionUpdate', updateCoords)
      editor.off('transaction', updateCoords)
      editor.off('update', updateCoords)
      editor.off('focus', updateCoords)
      window.removeEventListener('scroll', updateCoords, true)
      window.removeEventListener('resize', updateCoords)
    }
  }, [editor, updateCoords])

  // Tìm bảng cha hiện tại
  const getTableContext = () => {
    const { state } = editor.view
    const { $from } = state.selection
    let tableNode: any = null
    let tablePos = -1
    let currentRowNode: any = null
    let currentRowPos = -1
    let currentColIndex = -1

    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d)
      if ((node.type.name === 'tableCell' || node.type.name === 'tableHeader') && currentColIndex === -1) {
        currentColIndex = $from.index(d - 1)
      }
      if (node.type.name === 'tableRow' && !currentRowNode) {
        currentRowNode = node
        currentRowPos = $from.before(d)
      }
      if (node.type.name === 'table') {
        tableNode = node
        tablePos = $from.before(d)
      }
    }

    // Nếu con trỏ chưa focus vào bảng nhưng editor đã có bảng (ví dụ vừa tạo bảng xong)
    if (!tableNode) {
      state.doc.descendants((node, pos) => {
        if (node.type.name === 'table' && !tableNode) {
          tableNode = node
          tablePos = pos
          if (node.childCount > 0) {
            currentRowNode = node.lastChild
            let currentOffset = pos + 1
            node.forEach((child) => {
              if (child === currentRowNode) {
                currentRowPos = currentOffset
              }
              currentOffset += child.nodeSize
            })
          }
          return false
        }
      })
    }

    return { tableNode, tablePos, currentRowNode, currentRowPos, currentColIndex }
  }

  // Thêm hàng mới: Đảm bảo hàng mới có đúng số lượng ô bằng số cột lớn nhất của bảng
  const addRow = () => {
    const { state, dispatch } = editor.view
    const { tableNode, currentRowNode, currentRowPos } = getTableContext()
    if (!currentRowNode || currentRowPos === -1) return

    // Tìm số cột chuẩn (số ô lớn nhất trong các hàng của bảng)
    let maxCols = currentRowNode.childCount
    if (tableNode) {
      tableNode.forEach((row: any) => {
        if (row.childCount > maxCols) maxCols = row.childCount
      })
    }

    const cells = []
    for (let i = 0; i < maxCols; i++) {
      cells.push(state.schema.nodes.tableCell.create(null))
    }
    const newRow = state.schema.nodes.tableRow.create(null, cells)
    const tr = state.tr.insert(currentRowPos + currentRowNode.nodeSize, newRow)
    dispatch(tr)
    setTimeout(updateCoords, 30)
  }

  // Thêm 1 cột mới cho toàn bộ các hàng trong bảng
  const addCol = () => {
    const { state, dispatch } = editor.view
    const { tableNode, tablePos } = getTableContext()
    if (!tableNode || tablePos === -1) return

    let tr = state.tr
    let currentOffset = tablePos + 1
    tableNode.forEach((row: any, offset: number, index: number) => {
      const isHeader = index === 0
      const cellType = isHeader ? state.schema.nodes.tableHeader : state.schema.nodes.tableCell
      const newCell = cellType.create(null)
      const insertAt = currentOffset + row.nodeSize - 1
      tr = tr.insert(insertAt, newCell)
      currentOffset += row.nodeSize + newCell.nodeSize
    })
    dispatch(tr)
    setTimeout(updateCoords, 30)
  }

  // Xóa 1 cột khỏi bảng (tại vị trí ô đang đặt con trỏ hoặc cột cuối cùng)
  const deleteCol = () => {
    const { state, dispatch } = editor.view
    const { tableNode, tablePos, currentColIndex } = getTableContext()
    if (!tableNode || tablePos === -1) return

    // Tìm số cột lớn nhất của bảng
    let maxCols = 0
    tableNode.forEach((row: any) => {
      if (row.childCount > maxCols) maxCols = row.childCount
    })

    if (maxCols <= 1) {
      if (window.confirm('Bảng chỉ còn 1 cột. Xóa cột này sẽ xóa luôn bảng?')) {
        deleteTable()
      }
      return
    }

    // Ưu tiên xóa cột đang đặt con trỏ, nếu không xác định được thì xóa cột cuối cùng
    const targetCol = currentColIndex >= 0 && currentColIndex < maxCols ? currentColIndex : maxCols - 1

    const newRows: any[] = []
    tableNode.forEach((row: any) => {
      const newCells: any[] = []
      row.forEach((cell: any, _: any, cellIndex: number) => {
        if (cellIndex !== targetCol) {
          newCells.push(cell)
        }
      })
      if (newCells.length > 0) {
        newRows.push(state.schema.nodes.tableRow.create(row.attrs, newCells))
      }
    })

    if (newRows.length > 0) {
      const newTableNode = state.schema.nodes.table.create(tableNode.attrs, newRows)
      const tr = state.tr.replaceWith(tablePos, tablePos + tableNode.nodeSize, newTableNode)
      dispatch(tr)
      editor.commands.focus()
      setTimeout(updateCoords, 30)
    }
  }

  // Xóa hàng: Xóa hàng hiện tại hoặc tự động làm sạch sạch sẽ các hàng thiếu cột
  const deleteRow = () => {
    const currentHtml = editor.getHTML()
    const cleaned = sanitizeTableHtml(currentHtml)
    if (cleaned !== currentHtml) {
      editor.commands.setContent(cleaned, { emitUpdate: true })
      setTimeout(updateCoords, 30)
      return
    }

    // Nếu các hàng đã đồng đều, xóa hàng đang đặt trỏ chuột
    const { state, dispatch } = editor.view
    const { currentRowNode, currentRowPos } = getTableContext()
    if (currentRowPos !== -1 && currentRowNode) {
      const tr = state.tr.delete(currentRowPos, currentRowPos + currentRowNode.nodeSize)
      dispatch(tr)
      editor.commands.focus()
      setTimeout(updateCoords, 30)
    }
  }

  // Xóa toàn bộ bảng
  const deleteTable = () => {
    const { state, dispatch } = editor.view
    const { tableNode, tablePos } = getTableContext()
    if (tablePos !== -1 && tableNode) {
      if (window.confirm('Xóa toàn bộ bảng này?')) {
        const tr = state.tr.delete(tablePos, tablePos + tableNode.nodeSize)
        dispatch(tr)
        setCoords(null)
      }
    }
  }

  if (!coords) return null

  return (
    <div
      ref={barRef}
      style={{
        position: 'absolute',
        top: `${coords.top}px`,
        left: `${coords.left}px`,
      }}
      className="z-20 w-fit flex items-center gap-1.5 px-3 py-1.5 bg-[#1D2B4F] text-white border-2 border-[#1D2B4F] shadow-[3px_3px_0_#C1432E] text-xs font-mono font-bold animate-in fade-in transition-all duration-75"
    >
      <span className="text-[#E7DEC9] text-[11px] mr-1 flex items-center gap-1">
        <Table size={12} className="text-[#E3A73B]" /> Thao tác bảng:
      </span>
      <button
        type="button"
        onClick={addRow}
        className="px-2 py-0.5 bg-[#FFFDF7] text-[#1D2B4F] hover:bg-[#E7DEC9] transition-all flex items-center gap-1 cursor-pointer"
        title="Thêm hàng mới ngay bên dưới với đầy đủ cột"
      >
        <Plus size={11} /> Hàng
      </button>
      <button
        type="button"
        onClick={addCol}
        className="px-2 py-0.5 bg-[#FFFDF7] text-[#1D2B4F] hover:bg-[#E7DEC9] transition-all flex items-center gap-1 cursor-pointer"
        title="Thêm 1 cột mới vào bảng"
      >
        <Plus size={11} /> Cột
      </button>
      <button
        type="button"
        onClick={deleteRow}
        className="px-2 py-0.5 bg-[#F3DAD3] text-[#C1432E] hover:bg-[#EAA] transition-all flex items-center gap-1 cursor-pointer"
        title="Xóa hàng đang chọn"
      >
        <Minus size={11} /> Hàng
      </button>
      <button
        type="button"
        onClick={deleteCol}
        className="px-2 py-0.5 bg-[#F3DAD3] text-[#C1432E] hover:bg-[#EAA] transition-all flex items-center gap-1 cursor-pointer"
        title="Xóa cột đang chọn (hoặc cột cuối cùng)"
      >
        <Minus size={11} /> Cột
      </button>
      <button
        type="button"
        onClick={deleteTable}
        className="p-1 text-[#F3DAD3] hover:text-white transition-all ml-1 cursor-pointer"
        title="Xóa toàn bộ bảng"
      >
        <Trash2 size={13} />
      </button>
    </div>
  )
}

// --- Main Component ---
export default function RichTextEditor({
  content = '',
  placeholder = 'Bắt đầu soạn thảo nội dung bài học...',
  onChange,
  className,
  minHeight = 300,
  availableAudios = [],
}: RichTextEditorProps) {
  const editorWrapperRef = useRef<HTMLDivElement>(null)

  // Luôn làm sạch HTML trước khi nạp vào editor để 3 hàng thiếu cột bị xóa sạch ngay từ đầu
  const sanitizedInitialContent = sanitizeTableHtml(content)
  const isInternalUpdateRef = useRef(false)

  // Hàm trích xuất dữ liệu dạng bảng từ clipboard
  const extractClipboardData = (
    clipboardData: DataTransfer,
    isInsideTable: boolean
  ): { matrix: string[][]; isExplicitTable: boolean } | null => {
    let html = clipboardData.getData('text/html') || ''
    const text = clipboardData.getData('text/plain') || ''

    // 1. Chuẩn hóa HTML: Nếu HTML chứa <tr>, <td>, <th> hoặc <tbody> nhưng thiếu thẻ <table> bao ngoài
    // (rất phổ biến khi chọn và copy 1 hàng từ web/Chrome) -> tự động bọc <table> để DOMParser nhận diện đúng
    if (html && (html.includes('<tr') || html.includes('<td') || html.includes('<th') || html.includes('<tbody'))) {
      if (!html.includes('<table')) {
        if (!html.includes('<tr')) {
          html = `<table><tr>${html}</tr></table>`
        } else {
          html = `<table>${html}</table>`
        }
      }
    }

    // 2. Kiểm tra HTML table (thẻ <table> chuẩn từ Word, Excel, Web)
    if (html && html.includes('<table')) {
      try {
        const parser = new DOMParser()
        const doc = parser.parseFromString(html, 'text/html')
        const table = doc.querySelector('table')
        if (table) {
          const rows = Array.from(table.querySelectorAll('tr'))
          if (rows.length > 0) {
            const matrix: string[][] = []
            for (const row of rows) {
              const cells = Array.from(row.querySelectorAll(':scope > th, :scope > td'))
              if (cells.length > 0) {
                const rowValues = cells.map((cell) => {
                  return (cell.textContent || '')
                    .trim()
                    .replace(/[\r\n]+/g, ' ')
                    .replace(/\s+/g, ' ')
                })
                matrix.push(rowValues)
              }
            }
            if (matrix.length > 0 && matrix.some((r) => r.length > 0)) {
              return { matrix, isExplicitTable: true }
            }
          }
        }
      } catch (err) {
        console.warn('[TABLE_HTML_PARSE_ERROR]', err)
      }
    }

    // 3. Kiểm tra nếu có Plain Text
    if (text) {
      const rawLines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
      // Lọc bỏ các dòng bản quyền chèn tự động của loigiaihay, vietjack, tuyensinh247...
      const filteredLines = rawLines
        .map((l) => l.trim())
        .filter((l) => {
          if (!l) return false
          const lower = l.toLowerCase()
          if (
            lower.startsWith('xem thêm tại:') ||
            lower.startsWith('xem chi tiết tại:') ||
            lower.startsWith('nguồn:') ||
            lower.startsWith('source:')
          ) {
            return false
          }
          return true
        })

      if (filteredLines.length > 0) {
        // 3A. Nếu có ký tự tab \t (Excel, Google Sheets dạng TSV)
        if (filteredLines.some((l) => l.includes('\t'))) {
          const matrix = filteredLines.map((line) =>
            line.split('\t').map((c) => c.trim().replace(/[\r\n]+/g, ' '))
          )
          return { matrix, isExplicitTable: true }
        }

        // 3B. Nếu là Markdown Table (| Col 1 | Col 2 |)
        if (filteredLines.some((l) => l.includes('|'))) {
          const matrix: string[][] = []
          for (const line of filteredLines) {
            if (/^\|?(\s*:?-+:?\s*\|?)+$/.test(line)) continue
            const cols = line.split('|').map((c) => c.trim())
            if (cols[0] === '') cols.shift()
            if (cols[cols.length - 1] === '') cols.pop()
            if (cols.length > 0) matrix.push(cols)
          }
          if (matrix.length > 0 && matrix.some((r) => r.length > 1)) {
            return { matrix, isExplicitTable: true }
          }
        }
      }
    }

    // Nếu không phải là dữ liệu cấu trúc bảng thực sự (thẻ <table>, TSV từ Excel có tab \t, hoặc Markdown Table)
    // -> Trả về null để TipTap tự nhiên dán văn bản trọn vẹn vào ô hiện tại, KHÔNG tự ý tách thành nhiều cột
    return null
  }

  const editor = useEditor({
    immediatelyRender: false, // Tránh SSR hydration mismatch
    extensions: [
      StarterKit.configure({
        // Tắt link và underline trong StarterKit v3 nếu có để tránh duplicate với extension độc lập
        // @ts-ignore TipTap v3 StarterKit bundle
        link: false,
        // @ts-ignore
        underline: false,
      }),
      Underline,
      Highlight.configure({ multicolor: false }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Image.configure({ allowBase64: false, inline: false }),
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder }),
      TextStyle,
      Color,
      CustomTable,
      CustomTableRow,
      CustomTableHeader,
      CustomTableCell,
      CustomAudio,
    ],
    content: sanitizedInitialContent,
    editorProps: {
      attributes: {
        class: cn(
          'tiptap prose max-w-none focus:outline-none px-6 py-4 font-sans text-sm leading-relaxed',
          'prose-headings:font-serif prose-headings:font-bold prose-headings:text-[#1D2B4F]',
          'prose-p:text-[#1D2B4F]',
          'prose-a:text-[#C1432E] prose-a:underline hover:prose-a:text-[#1D2B4F]',
          'prose-blockquote:border-l-2 prose-blockquote:border-[#C1432E] prose-blockquote:bg-[#FBF6EC] prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:italic prose-blockquote:text-[#6B7A94]',
          'prose-code:bg-[#E7DEC9] prose-code:font-mono prose-code:px-1.5 prose-code:py-0.5 prose-code:text-[#C1432E] prose-code:text-xs',
          'prose-img:border-2 prose-img:border-[#1D2B4F] prose-img:shadow-[4px_4px_0_#1D2B4F] prose-img:max-w-full',
          'prose-mark:bg-[#E3A73B]/30 prose-mark:px-1',
          'prose-table:border-collapse prose-table:w-full prose-table:my-4 prose-table:border-2 prose-table:border-[#1D2B4F] prose-table:bg-[#FFFDF7] prose-table:shadow-[4px_4px_0_#1D2B4F]',
          'prose-th:bg-[#1D2B4F] prose-th:text-[#FBF6EC] prose-th:font-mono prose-th:font-bold prose-th:text-xs prose-th:uppercase prose-th:tracking-wider prose-th:p-3 prose-th:border prose-th:border-[#3A4A72] prose-th:text-left',
          'prose-td:border prose-td:border-[#D8CDAE] prose-td:p-3 prose-td:text-sm prose-td:text-[#1D2B4F]'
        ),
      },
      handleKeyDown(view, event) {
        if (event.key === 'Enter') {
          const { state, dispatch } = view
          const { $from } = state.selection

          // Kiểm tra xem vị trí con trỏ hiện tại có đang nằm trong Table Cell / Header không
          let isInsideCell = false
          for (let d = $from.depth; d > 0; d--) {
            const name = $from.node(d).type.name
            if (name === 'tableCell' || name === 'tableHeader') {
              isInsideCell = true
              break
            }
          }

          if (isInsideCell) {
            event.preventDefault()
            const hardBreakType = state.schema.nodes.hardBreak
            if (hardBreakType) {
              const tr = state.tr.replaceSelectionWith(hardBreakType.create()).scrollIntoView()
              dispatch(tr)
              return true
            }
          }
        }
        return false
      },
      handlePaste(view, event) {
        const clipboardData = event.clipboardData
        if (!clipboardData) return false

        const { state, dispatch } = view
        const { selection } = state
        const { $from } = selection

        // Kiểm tra xem vị trí con trỏ hiện tại có đang nằm trong Table Cell không
        let cellDepth = -1
        for (let d = $from.depth; d > 0; d--) {
          const node = $from.node(d)
          if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') {
            cellDepth = d
            break
          }
        }

        const isInsideTable = cellDepth !== -1
        const extracted = extractClipboardData(clipboardData, isInsideTable)

        // Nếu ở ngoài bảng và không phải cấu trúc bảng -> để TipTap paste văn bản bình thường
        if (!isInsideTable && (!extracted || !extracted.isExplicitTable)) {
          return false
        }

        if (!extracted || extracted.matrix.length === 0) {
          return false
        }

        const tableMatrix = extracted.matrix

        // TRƯỜNG HỢP 1: Con trỏ ĐANG NẰM TRONG một ô của bảng đã có sẵn trong trang soạn bài
        if (isInsideTable) {
          event.preventDefault()

          const rowDepth = cellDepth - 1
          const tableDepth = cellDepth - 2
          const tableNode = $from.node(tableDepth)
          const tablePos = $from.before(tableDepth)

          const currentRowIndex = $from.index(tableDepth) // Hàng đang chọn (0-based)
          const currentColIndex = $from.index(rowDepth)   // Cột đang chọn (0-based)

          const existingRowCount = tableNode.childCount
          let existingColCount = 0
          tableNode.forEach((row) => {
            if (row.childCount > existingColCount) existingColCount = row.childCount
          })

          const pasteRowCount = tableMatrix.length
          let pasteColCount = 0
          tableMatrix.forEach((r) => {
            if (r.length > pasteColCount) pasteColCount = r.length
          })

          // Kích thước mới của bảng: tự động mở rộng thêm hàng/cột nếu dữ liệu dán vượt quá kích thước hiện có
          const finalRowCount = Math.max(existingRowCount, currentRowIndex + pasteRowCount)
          const finalColCount = Math.max(existingColCount, currentColIndex + pasteColCount)

          // Đọc nội dung hiện có vào lưới 2 chiều
          const grid: { text: string; isHeader: boolean }[][] = []
          for (let r = 0; r < finalRowCount; r++) {
            grid[r] = []
            const rowNode = r < existingRowCount ? tableNode.child(r) : null
            for (let c = 0; c < finalColCount; c++) {
              const isHeader = r === 0
              let cellText = ''
              if (rowNode && c < rowNode.childCount) {
                cellText = rowNode.child(c).textContent || ''
              }
              grid[r][c] = { text: cellText, isHeader }
            }
          }

          // Dán đè các giá trị từ clipboard vào lưới bắt đầu từ ô (currentRowIndex, currentColIndex)
          for (let pr = 0; pr < pasteRowCount; pr++) {
            for (let pc = 0; pc < tableMatrix[pr].length; pc++) {
              const targetR = currentRowIndex + pr
              const targetC = currentColIndex + pc
              if (targetR < finalRowCount && targetC < finalColCount) {
                grid[targetR][targetC].text = tableMatrix[pr][pc]
              }
            }
          }

          // Dựng lại toàn bộ Table Nodes chuẩn cho ProseMirror
          const newRowNodes = []
          for (let r = 0; r < finalRowCount; r++) {
            const cellNodes = []
            for (let c = 0; c < finalColCount; c++) {
              const cell = grid[r][c]
              const nodeType = cell.isHeader ? state.schema.nodes.tableHeader : state.schema.nodes.tableCell
              const textNode = cell.text ? state.schema.text(cell.text) : null
              cellNodes.push(nodeType.create(null, textNode ? [textNode] : []))
            }
            newRowNodes.push(state.schema.nodes.tableRow.create(null, cellNodes))
          }

          const newTableNode = state.schema.nodes.table.create(tableNode.attrs, newRowNodes)
          const tr = state.tr.replaceWith(tablePos, tablePos + tableNode.nodeSize, newTableNode)
          dispatch(tr)
          return true
        }

        // TRƯỜNG HỢP 2: Con trỏ ĐANG Ở NGOÀI BẢNG (đoạn văn bản bình thường)
        // Dán bảng bên ngoài vào -> Tự động chèn một bảng mới chuẩn đẹp
        event.preventDefault()
        let maxCols = 0
        tableMatrix.forEach((r) => {
          if (r.length > maxCols) maxCols = r.length
        })
        if (maxCols === 0) return false

        const newRowNodes = []
        for (let r = 0; r < tableMatrix.length; r++) {
          const cellNodes = []
          const isHeader = r === 0
          for (let c = 0; c < maxCols; c++) {
            const cellText = tableMatrix[r][c] || ''
            const nodeType = isHeader ? state.schema.nodes.tableHeader : state.schema.nodes.tableCell
            const textNode = cellText ? state.schema.text(cellText) : null
            cellNodes.push(nodeType.create(null, textNode ? [textNode] : []))
          }
          newRowNodes.push(state.schema.nodes.tableRow.create(null, cellNodes))
        }

        const newTableNode = state.schema.nodes.table.create(null, newRowNodes)
        const tr = state.tr.replaceSelectionWith(newTableNode)
        dispatch(tr)
        return true
      },
    },
    onUpdate({ editor }) {
      isInternalUpdateRef.current = true
      onChange?.(editor.getHTML())
      setTimeout(() => {
        isInternalUpdateRef.current = false
      }, 50)
    },
  })

  // Đồng bộ nội dung khi prop content thay đổi từ bên ngoài (ví dụ khôi phục bản nháp từ localStorage)
  useEffect(() => {
    if (!editor || isInternalUpdateRef.current) return
    const currentHtml = editor.getHTML()
    if (content !== undefined && content !== currentHtml) {
      const sanitized = sanitizeTableHtml(content || '')
      if (editor.isEmpty && sanitized) {
        editor.commands.setContent(sanitized, { emitUpdate: false })
      } else if (sanitized !== currentHtml && !editor.isFocused) {
        editor.commands.setContent(sanitized, { emitUpdate: false })
      }
    }
  }, [editor, content])

  // Khi editor mount: nếu nội dung gốc có hàng thiếu cột (đã bị lọc bỏ), ghi HTML sạch ngược về form
  // để bản xem trước, bản lưu và DB không còn giữ hàng lỗi.
  useEffect(() => {
    if (!editor) return
    if (sanitizedInitialContent !== content) {
      onChange?.(editor.getHTML())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor])

  // Lắng nghe sự kiện chèn Audio từ danh sách Audio bên ngoài vào ngay vị trí con trỏ
  useEffect(() => {
    if (!editor) return
    const handleInsertAudioEvent = (e: any) => {
      const { src, title, description } = e.detail || {}
      if (src && editor) {
        editor
          .chain()
          .focus()
          .insertContent({
            type: 'customAudio',
            attrs: {
              src: src.trim(),
              title: title?.trim() || 'Bài nghe (Audio)',
              description: description?.trim() || '',
            },
          })
          .run()
      }
    }

    const handleRemoveAudioEvent = (e: any) => {
      const { src } = e.detail || {}
      if (src && editor) {
        const tr = editor.state.tr
        let deleted = false
        const toDelete: { from: number; to: number }[] = []
        editor.state.doc.descendants((node, pos) => {
          if (node.type.name === 'customAudio' && node.attrs.src === src) {
            toDelete.push({ from: pos, to: pos + node.nodeSize })
          }
        })
        for (let i = toDelete.length - 1; i >= 0; i--) {
          tr.delete(toDelete[i].from, toDelete[i].to)
          deleted = true
        }
        if (deleted) {
          editor.view.dispatch(tr)
        }
      }
    }

    window.addEventListener('insert-audio-to-tiptap', handleInsertAudioEvent)
    window.addEventListener('remove-audio-from-tiptap', handleRemoveAudioEvent)
    return () => {
      window.removeEventListener('insert-audio-to-tiptap', handleInsertAudioEvent)
      window.removeEventListener('remove-audio-from-tiptap', handleRemoveAudioEvent)
    }
  }, [editor])

  // Xử lý khi người dùng nhấn trực tiếp vào nút "✕ Xóa audio" ngay trên khối audio trong editor
  const handleWrapperClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement
    const deleteBtn = target.closest('[data-delete-audio]') as HTMLElement
    if (deleteBtn && editor) {
      e.preventDefault()
      e.stopPropagation()
      const src = deleteBtn.getAttribute('data-delete-audio')
      if (src && window.confirm('Bạn có muốn gỡ phần nghe audio này khỏi bài đọc không?')) {
        const tr = editor.state.tr
        let deleted = false
        const toDelete: { from: number; to: number }[] = []
        editor.state.doc.descendants((node, pos) => {
          if (node.type.name === 'customAudio' && node.attrs.src === src) {
            toDelete.push({ from: pos, to: pos + node.nodeSize })
          }
        })
        for (let i = toDelete.length - 1; i >= 0; i--) {
          tr.delete(toDelete[i].from, toDelete[i].to)
          deleted = true
        }
        if (deleted) {
          editor.view.dispatch(tr)
        }
      }
    }
  }

  if (!editor) {
    return (
      <div className={cn('border-2 border-[#1D2B4F] bg-[#FFFDF7] flex items-center justify-center shadow-[4px_4px_0_#1D2B4F]', className)} style={{ minHeight }}>
        <Loader2 className="animate-spin text-[#C1432E]" size={24} />
      </div>
    )
  }

  return (
    <div className={cn('border-2 border-[#1D2B4F] bg-[#FFFDF7] shadow-[4px_4px_0_#1D2B4F] transition-all', className)}>
      <Toolbar editor={editor} availableAudios={availableAudios} />
      <div ref={editorWrapperRef} onClick={handleWrapperClick} className="relative bg-[#FFFDF7]">
        <EditorContent
          editor={editor}
          style={{ minHeight }}
          className="bg-[#FFFDF7]"
        />
        {/* Thanh điều khiển nổi xuất hiện ngay tại vị trí bảng đang thao tác */}
        <TableInplaceControls
          editor={editor}
          containerRef={editorWrapperRef}
        />
      </div>
    </div>
  )
}
