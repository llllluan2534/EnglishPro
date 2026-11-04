import React from 'react'

interface FormattedTextProps {
  text: string
  className?: string
  as?: 'span' | 'div' | 'p' | 'h3' | 'h4'
}

/**
 * Phân tích và render văn bản có chứa:
 * - <u>...</u> (gạch chân)
 * - **...** (in đậm)
 * - *...* (in nghiêng)
 * Phù hợp cho các dạng bài thi tiếng Anh: phát âm (underlined letters),
 * tìm lỗi sai, từ đồng nghĩa/trái nghĩa, và trích dẫn trong bài đọc.
 */
export function renderFormattedContent(text: string): React.ReactNode[] {
  if (!text) return []

  // Regex nhận diện <u>...</u>, **...**, *...*
  const regex = /<u>([\s\S]*?)<\/u>|\*\*([^*]+)\*\*|\*([^*]+)\*/g
  const nodes: React.ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }

    if (match[1] !== undefined) {
      // <u>...</u> - kiểm tra nếu bên trong có lồng **bold**
      const inner = match[1]
      const boldInside = /\*\*([^*]+)\*\*/.exec(inner)
      const content = boldInside ? boldInside[1] : inner
      nodes.push(
        <u
          key={`u_${match.index}`}
          className="underline decoration-2 underline-offset-4 decoration-current font-semibold"
          style={{ textDecorationThickness: '2px', textUnderlineOffset: '3px' }}
        >
          {content}
        </u>
      )
    } else if (match[2] !== undefined) {
      // **bold**
      nodes.push(
        <strong key={`b_${match.index}`} className="font-bold">
          {match[2]}
        </strong>
      )
    } else if (match[3] !== undefined) {
      // *italic*
      nodes.push(
        <em key={`i_${match.index}`} className="italic">
          {match[3]}
        </em>
      )
    }

    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }

  return nodes
}

export default function FormattedText({
  text,
  className = '',
  as = 'span',
}: FormattedTextProps) {
  if (!text) return null

  const elements = renderFormattedContent(text)

  const Tag = as
  return <Tag className={className}>{elements}</Tag>
}
