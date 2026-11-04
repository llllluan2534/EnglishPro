import zlib from 'zlib'

export interface ParsedOption {
  text: string
  isCorrect: boolean
  order: number
}

export interface ParsedQuestion {
  order: number
  skill: 'READING' | 'LISTENING' | 'GRAMMAR' | 'VOCABULARY' | 'WRITING'
  type: 'MULTIPLE_CHOICE' | 'SHORT_ANSWER'
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  points: number
  text: string
  passage?: string
  options: ParsedOption[]
  explanation?: string
}

/**
 * Trích xuất text từ Buffer file .docx
 */
export function extractTextFromDocx(buffer: Buffer): string {
  try {
    let offset = 0
    let documentXmlBuffer: Buffer | null = null

    while (offset < buffer.length - 30) {
      const sig = buffer.readUInt32LE(offset)
      if (sig !== 0x04034b50) {
        offset++
        continue
      }

      const compressionMethod = buffer.readUInt16LE(offset + 8)
      const compressedSize = buffer.readUInt32LE(offset + 18)
      const fileNameLen = buffer.readUInt16LE(offset + 26)
      const extraLen = buffer.readUInt16LE(offset + 28)

      const fileNameStart = offset + 30
      const fileNameEnd = fileNameStart + fileNameLen
      const fileName = buffer.toString('utf8', fileNameStart, fileNameEnd)

      const dataStart = fileNameEnd + extraLen
      const dataEnd = dataStart + compressedSize

      if (fileName === 'word/document.xml') {
        const compressedData = buffer.subarray(dataStart, dataEnd)
        if (compressionMethod === 8) {
          documentXmlBuffer = zlib.inflateRawSync(compressedData)
        } else if (compressionMethod === 0) {
          documentXmlBuffer = compressedData
        }
        break
      }

      offset = dataEnd
    }

    if (!documentXmlBuffer) {
      throw new Error('Không tìm thấy tệp word/document.xml trong file Word .docx')
    }

    const xml = documentXmlBuffer.toString('utf8')

    // Phân tích từng w:p hoặc các tag bên trong
    // Giữ cấu trúc: w:br, w:cr, w:p -> newline, w:tab -> tab
    // Đặc biệt: với <w:r>, nếu bên trong có <w:u .../> thì bọc text <w:t> bằng <u>...</u>
    let parsedXml = xml
      .replace(/<w:pPr>[\s\S]*?<\/w:pPr>/gi, '')
      .replace(/<w:br[^>]*>/gi, '\n')
      .replace(/<w:cr[^>]*>/gi, '\n')
      .replace(/<w:tab[^>]*>/gi, '\t')
      .replace(/<\/w:p>/gi, '\n')

    // Bóc tách từng thẻ <w:r> để giữ underline
    const runRegex = /<w:r\b[\s\S]*?<\/w:r>|(\n)/gi
    const textPieces: string[] = []
    let runMatch: RegExpExecArray | null

    while ((runMatch = runRegex.exec(parsedXml)) !== null) {
      if (runMatch[1] === '\n') {
        textPieces.push('\n')
        continue
      }

      const runContent = runMatch[0]
      const hasUnderline = /<w:u\b[^>]*\/>|<w:u\b[^>]*>[\s\S]*?<\/w:u>/i.test(runContent) && !/<w:u\b[^>]*w:val="none"/i.test(runContent)

      // Lấy tất cả text trong <w:t> của run này
      const tRegex = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi
      let tMatch: RegExpExecArray | null
      let runText = ''
      while ((tMatch = tRegex.exec(runContent)) !== null) {
        runText += tMatch[1]
      }

      if (runText) {
        if (hasUnderline && runText.trim().length > 0) {
          textPieces.push(`<u>${runText}</u>`)
        } else {
          textPieces.push(runText)
        }
      }
    }

    let fullText = textPieces.join('')

    // Gộp các thẻ </u><u> liền nhau do Word tách thành nhiều run
    fullText = fullText.replace(/<\/u><u>/g, '')

    fullText = fullText
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))

    return fullText
  } catch (err: any) {
    throw new Error(`Lỗi khi đọc file Word (.docx): ${err.message}`)
  }
}

/**
 * Trích xuất text từ Buffer file .pdf
 */
export function extractTextFromPdf(buffer: Buffer): string {
  try {
    const raw = buffer.toString('latin1')
    const textBlocks: string[] = []

    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g
    let streamMatch: RegExpExecArray | null

    while ((streamMatch = streamRegex.exec(raw)) !== null) {
      const streamData = streamMatch[1]
      let decompressed = ''

      try {
        const streamBuf = Buffer.from(streamData, 'latin1')
        const uncompressed = zlib.inflateSync(streamBuf)
        decompressed = uncompressed.toString('latin1')
      } catch {
        decompressed = streamData
      }

      const tjRegex = /\(([^)]*)\)\s*Tj/g
      let tjMatch: RegExpExecArray | null
      while ((tjMatch = tjRegex.exec(decompressed)) !== null) {
        textBlocks.push(tjMatch[1])
      }

      const tjArrayRegex = /\[([^\]]*)\]\s*TJ/g
      let tjArrayMatch: RegExpExecArray | null
      while ((tjArrayMatch = tjArrayRegex.exec(decompressed)) !== null) {
        const inner = tjArrayMatch[1]
        const strRegex = /\(([^)]*)\)/g
        let strMatch: RegExpExecArray | null
        const parts: string[] = []
        while ((strMatch = strRegex.exec(inner)) !== null) {
          parts.push(strMatch[1])
        }
        if (parts.length > 0) {
          textBlocks.push(parts.join(''))
        }
      }
    }

    if (textBlocks.length === 0) {
      const fallbackStrings = raw.match(/\(([^)]{2,})\)/g)
      if (fallbackStrings && fallbackStrings.length > 0) {
        return fallbackStrings.map(s => s.slice(1, -1)).join('\n')
      }
      throw new Error('Không thể trích xuất văn bản từ PDF (file có thể là bản scan dạng ảnh)')
    }

    return textBlocks.join('\n')
  } catch (err: any) {
    throw new Error(`Lỗi khi đọc file PDF: ${err.message}`)
  }
}

/**
 * Trích xuất bảng đáp án ở cuối đề thi
 * Chỉ tìm sau header đáp án THỰC SỰ (đứng riêng một dòng)
 */
function extractAnswerKeyMap(text: string): Map<number, string> {
  const answerMap = new Map<number, string>()

  // Header đáp án phải là: đứng riêng hoặc theo sau bởi dấu : hoặc newline
  // KHÔNG match "Answer the questions..." hay "Answer all of the following"
  const keyHeaderRegex = /(?:^|\n)[ \t]*(?:(?:BẢNG\s+)?ĐÁP\s*ÁN|ANSWER\s*KEY(?:S)?|HƯỚNG\s*DẪN\s*(?:CHẤM|GIẢI)|LỜI\s*GIẢI\s*(?:CHI\s*TIẾT)?)[ \t]*(?:[:\r\n]|$)/im
  const keyMatch = text.match(keyHeaderRegex)

  // Nếu không có header đáp án rõ ràng, KHÔNG extract (tránh nhầm với nội dung câu hỏi)
  if (!keyMatch) {
    return answerMap
  }

  const searchText = text.substring(keyMatch.index || 0)

  // Chỉ tìm các cặp số - chữ cái đáp án dạng: "1-A", "1.A", "1:A", "1 A", "Câu 1: A"
  // Không match "1. A. text" vì sau chữ cái đáp án phải là whitespace/newline/end hoặc số tiếp theo
  const pairRegex = /(?:(?:Câu|Question)\s*)?(\d+)[ \t]*[.:\-\/)][ \t]*([A-D])(?=\s*(?:[\d,;\|\t]|$|\n|Câu|Question|\.|,))/gi
  let match: RegExpExecArray | null

  while ((match = pairRegex.exec(searchText)) !== null) {
    const qNum = parseInt(match[1], 10)
    const ans = match[2].toUpperCase()
    if (qNum > 0 && qNum <= 200) {
      answerMap.set(qNum, ans)
    }
  }

  return answerMap
}

function isAnswerKeyRow(line: string): boolean {
  // Dòng đáp án thuần túy: chỉ chứa cặp số-chữ cái như "1-A 2-B 3-C" hoặc "1.A 2.B 3.C"
  // Phải có ít nhất 4 cặp liên tiếp
  // KHÔNG match dòng chứa từ tiếng Anh thông thường (đang là câu hỏi hay đáp án MCQ)

  // Nếu line quá dài (>120 chars), có khả năng là câu hỏi, không phải answer key row
  if (line.length > 120) return false

  // Nếu chứa nhiều hơn 3 chữ thường liên tiếp -> là câu hỏi/đáp án có nghĩa, không phải answer key
  if (/[a-záàảãạăắặẳẵằâấầẩẫậđéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵ]{3,}/i.test(line)) {
    return false
  }

  // Dạng answer key: "1-A", "2-B", "3.C", "4:D" — số NGAY SAU dấu phân cách là chữ A-D
  const strictPairRegex = /\b(\d+)[ \t]*[-.:]([ \t]*)([A-D])(?=\s|$|[,;|\d])/gi
  const matches = line.match(strictPairRegex)
  return matches !== null && matches.length >= 4
}

/**
 * Tự động chuẩn hóa và làm đẹp nội dung bài đọc Reading (Passage):
 * - Hàn gắn các dòng PDF bị ngắt giữa chừng thành đoạn văn hoàn chỉnh
 * - Tách tiêu đề bài đọc rõ ràng ở trên đầu
 * - Chuẩn hóa các chỗ trống điền từ: (1) _____ thay vì bị rách dòng
 * - Khắc phục các lỗi tách ký tự / kerning do font PDF (s haring -> sharing, mess aging -> messaging, ...)
 * - Chuẩn hóa dấu câu, ngoặc kép và từ ghép có gạch nối (fast-paced, well-being, ...)
 */
export function formatPassageText(rawLines: string[]): string {
  if (!rawLines || rawLines.length === 0) return ''

  // 1. Gộp sơ bộ text và sửa lỗi font kerning, chỗ trống điền từ
  let text = rawLines.join('\n').trim()

  // Chuẩn hóa chỗ trống điền từ (cloze blanks):
  text = text.replace(/\(\s*(\d+)\s*\)\s*\n+\s*_{2,}/g, '($1) _____')
  text = text.replace(/\(\s*(\d+)\s*\)\s*_{2,}/g, '($1) _____')
  text = text.replace(/\((\d+)\)\s*_{2,}(?:\s*_{2,})+/g, '($1) _____')

  // Sửa các lỗi kerning phổ biến của PDF khi scan tiếng Anh
  const kerningReplacements: [RegExp, string][] = [
    [/\bs\s+haring\b/gi, 'sharing'],
    [/\bcommo\s+n\b/gi, 'common'],
    [/\bmess\s+aging\b/gi, 'messaging'],
    [/\blon\s+gevity\b/gi, 'longevity'],
    [/\bacti\s+vities\b/gi, 'activities'],
    [/\bemotion\s+al\b/gi, 'emotional'],
    [/\bco\s+nversations\b/gi, 'conversations'],
    [/\bgrowt\s+h\b/gi, 'growth'],
    [/\bintegra\s+tion\b/gi, 'integration'],
    [/\bi\s+ntricate\b/gi, 'intricate'],
    [/\bEmpa\s+thetic\b/gi, 'Empathetic'],
    [/\bpassive\s*[-–—]\s*aggre\s+ssive\b/gi, 'passive-aggressive'],
    [/\bqu\s+ality\b/gi, 'quality'],
    [/\bwel\s+l\s*[-–—]\s*being\b/gi, 'well-being'],
    [/\bclub\s+s\b/gi, 'clubs'],
    [/\bad\s+vice\b/gi, 'advice'],
    [/\bcommuni\s+cation\b/gi, 'communication'],
    [/\binter\s+personal\b/gi, 'interpersonal'],
    [/\bpsycho\s+logical\b/gi, 'psychological'],
    [/\bdeve\s+lopment\b/gi, 'development'],
    [/\btrans\s+formation\b/gi, 'transformation'],
    [/\bcon\s+nection\b/gi, 'connection'],
    [/\bcon\s+nections\b/gi, 'connections'],
    [/\bcharac\s+terized\b/gi, 'characterized'],
  ]

  for (const [regex, replacement] of kerningReplacements) {
    text = text.replace(regex, replacement)
  }

  // Gộp các từ ghép có gạch nối bị tách: "fast - paced" -> "fast-paced", "well - being" -> "well-being"
  text = text.replace(/\b([a-zA-Z]{3,})\s+[-–—]\s+([a-zA-Z]{3,})\b/g, '$1-$2')

  // Chuẩn hóa dấu câu: bỏ space trước dấu câu, chuẩn hóa ngoặc kép
  text = text.replace(/\s+([,.:;?!])/g, '$1')
  text = text.replace(/“\s+([^”]+?)\s+”/g, '“$1”')
  text = text.replace(/"\s+([^"]+?)\s+"/g, '"$1"')

  // 2. Tái tạo cấu trúc đoạn văn (Paragraphs)
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean)

  const paragraphs: string[] = []
  let currentLines: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Tiêu đề: Viết hoa toàn bộ hoặc có dạng "ANNOUNCEMENT: ...", "LEAFLET: ...", "ADVERTISEMENT: ..."
    const isHeading =
      /^(?:ADVERTISEMENT|LEAFLET|ANNOUNCEMENT|NOTICE|ARTICLE|READING PASSAGE)[:\s]/i.test(line) ||
      (/^[A-Z0-9\s:,'-]{4,60}$/.test(line) && !line.includes('.') && line.length < 60)

    // Ký hiệu bắt đầu đoạn mới: [I], [II], Paragraph 1:, etc.
    const isSectionStart = /^(\[[I|V|X\d]+\]|Paragraph\s+\d+[:\.]?)/i.test(line)

    if (isHeading) {
      if (currentLines.length > 0) {
        paragraphs.push(currentLines.join(' '))
        currentLines = []
      }
      paragraphs.push(line)
      continue
    }

    if (isSectionStart) {
      if (currentLines.length > 0) {
        paragraphs.push(currentLines.join(' '))
        currentLines = []
      }
      currentLines.push(line)
      continue
    }

    if (currentLines.length === 0) {
      currentLines.push(line)
    } else {
      const prev = currentLines[currentLines.length - 1]
      // Nếu dòng trước kết thúc bằng dấu chấm và dòng ngắn (< 45 ký tự) -> ngắt đoạn
      const prevEndsSentence = /[.!?:]$/.test(prev)
      const prevIsShort = prev.length < 45 && prevEndsSentence

      if (prevIsShort) {
        paragraphs.push(currentLines.join(' '))
        currentLines = [line]
      } else {
        currentLines.push(line)
      }
    }
  }

  if (currentLines.length > 0) {
    paragraphs.push(currentLines.join(' '))
  }

  return paragraphs.join('\n\n')
}

/**
 * Phân tích văn bản đề thi và bóc tách thành danh sách câu hỏi chuẩn hóa
 * Hỗ trợ bóc tách đầy đủ mọi phần: Phát âm, Trọng âm, Ngữ pháp, Từ vựng, Đọc hiểu (Reading), Viết lại câu
 */
export function parseExamText(rawText: string): ParsedQuestion[] {
  if (!rawText || !rawText.trim()) {
    return []
  }

  // === PRE-PROCESS: chuẩn hóa text từ PDF bị tách số/ký tự ===
  let processedText = rawText

  // Gộp các chữ số bị tách trong toàn bộ văn bản (ví dụ "from 20 to 2 4", "(2 0 )", "Question 1 0 :", "Question 3 8 :")
  processedText = processedText.replace(/\b(\d)\s+(\d)\b/g, '$1$2')
  processedText = processedText.replace(/\b(\d)\s+(\d)\b/g, '$1$2')

  // Fix số bị tách: "Question 1 0 :" → "Question 10:", "Question 3 1 :" → "Question 31:"
  // PDF đôi khi tách các chữ số ra bằng khoảng trắng
  processedText = processedText.replace(
    /\b(Question|Câu|Bài|Item)\s+(\d)\s+(\d)\s*([:\.])/gi,
    (_, prefix, d1, d2, sep) => `${prefix} ${d1}${d2}${sep}`
  )
  // "Question 1 0" (không có dấu câu ngay sau) → "Question 10"
  processedText = processedText.replace(
    /\b(Question|Câu|Bài|Item)\s+(\d{1,2})\s+(\d)\b/gi,
    (_, prefix, d1, d2) => `${prefix} ${d1}${d2}`
  )
  // "Question  7 :" (khoảng trắng thừa giữa Question và số, và số và dấu :)
  // Ví dụ: "Question  7 :" → "Question 7:"
  processedText = processedText.replace(
    /\b(Question|Câu|Bài|Item)\s{2,}(\d{1,3})\s+([:\.])/gi,
    (_, prefix, num, sep) => `${prefix} ${num}${sep}`
  )
  // "Question 7 :" (1 khoảng trắng trước dấu :)
  processedText = processedText.replace(
    /\b(Question|Câu|Bài|Item)\s+(\d{1,3})\s+([:\.])/gi,
    (_, prefix, num, sep) => `${prefix} ${num}${sep}`
  )

  // Fix "Read the following...\nto indicate the best answer...from X to Y"
  // → gộp 2 dòng chỉ dẫn thành 1 để detect range đúng
  processedText = processedText.replace(
    /(Read the following[^\n]*?)\n(to indicate[^\n]*?(?:from|questions?)\s+\d+\s+to\s+\d+[^\n]*)/gi,
    (_, part1, part2) => `${part1} ${part2}`
  )
  // Gộp "Mark the letter...\n<dòng tiếp>\n...from X to Y" (3 dòng thành 1)
  // Ví dụ: "Mark the letter...\nutterances or sentences...\nfollowing questions from 7 to 11"
  processedText = processedText.replace(
    /(Mark the letter[^\n]{5,})\n([^\n]{5,})\n([^\n]*?(?:questions?|from)\s+\d+[^\n]*)/gi,
    (_, p1, p2, p3) => `${p1} ${p2} ${p3}`
  )
  // Gộp "Mark the letter...\nfollowing questions from X to Y" (2 dòng)
  processedText = processedText.replace(
    /(Mark the letter[^\n]*?)\n([^\n]*?(?:from|questions?)\s+\d+\s+to\s+\d+[^\n]*)/gi,
    (_, part1, part2) => `${part1} ${part2}`
  )
  // Nếu vẫn còn dòng tiếp theo của "Mark the letter" (không có số câu), gộp nốt
  processedText = processedText.replace(
    /(Mark the letter[^\n]{5,})\n([a-z][^\n]{10,})/g,
    (_, p1, p2) => `${p1} ${p2}`
  )

  const answerKeyMap = extractAnswerKeyMap(processedText)

  const lines = processedText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0)
    .filter(l => {
      // Bỏ các dòng watermark, số trang hoặc header/footer giáo viên/trung tâm
      if (/^(?:Trang|Page)\s+\d+(?:\s*[\/\-]\s*\d+|\s+of\s+\d+)?$/i.test(l)) return false
      if (/TH\s*Ầ\s*Y\s+(?:T\s*Đ\s*Ạ\s*T|TI\s*Ể\s*U\s*Đ\s*Ạ\s*T)|Đăng\s*k[íi]\s*h\s*ọ\s*c\s*:\s*0\d+|L\s*Ớ\s*P\s*TI\s*Ế\s*NG\s*ANH\s+TH\s*Ầ\s*Y/i.test(l)) return false
      return true
    })

  // Nhận diện dòng bắt đầu câu hỏi:
  // "Question 1.", "Question 10:", "Câu 1:", "1. ", "1) "
  // Cũng nhận "Question 10 :" (có khoảng trắng trước dấu :)
  const questionStartRegex = /^(?:(?:Câu|Question|Bài|Item)\s*)?\s*(\d{1,3})\s*[\.\:\)\/\-\]]\s*(.*)/i

  // Nhận diện dòng mở đầu bài đọc Reading (tin tức, quảng cáo, tờ rơi, thông báo, bài đọc)
  const readingStartRegex = /^(?:Read\s+the\s+following(?:\s+piece\s+of\s+news|\s+advertisement|\s+announcement|\s+leaflet|\s+article|\s+text|\s+passage|\s+information|\s+brochure|\s+email|\s+letter)?\b|Đọc\s+(?:đoạn\s+văn|bài\s+báo|bài\s+đọc|thông\s+báo|quảng\s+cáo|tờ\s+rơi)\s+sau)/i

  // Nhận diện dòng chỉ dẫn chung các phần khác
  // Hỗ trợ cả đề thi trắc nghiệm THPT và đề kiểm tra bài tập ngữ pháp (Viết lại câu, Điền từ vào ô trống...)
  const instructionRegex = /^(?:Exercise\s+\d+\s*[:\.]|Mark\s+the\s+letter|Choose\s+the|Change\s+the\s+following|Rewrite\s+the|Fill\s+in\s+each\s+blank|Complete\s+each|Put\s+the\s+verbs|Supply\s+the\s+correct|Give\s+the\s+correct|PHẦN\s+[IVX\d]+|PART\s+[IVX\d]+|SECTION\s+[IVX\d]+|EXERCISE\s+\d+|(?:I{1,3}|IV|VI{0,3}|IX|X)[\.\:][\s]+[A-ZÀ-Ỹ]{2,}[A-ZÀ-Ỹ\s]*$|Đọc\s+đoạn\s+văn|Chọn\s+phương\s+án|Sắp\s+xếp|Viết\s+lại|Điền\s+từ|Chuyển\s+các\s+câu)/i

  // Nhận diện dòng chỉ chứa 4 đáp án không có số thứ tự (dạng phát âm / trọng âm)
  // VD: "A. childhood    B. biography    C. marriage    D. biological"
  const unnumberedOptionsRegex = /^A\.\s+\S+.*?B\.\s+\S+.*?C\.\s+\S+.*?D\.\s+\S+/i

  // Header đáp án phải đứng riêng một dòng, KHÔNG match 'Answer the questions...'
  const answerHeaderRegex = /^(?:(?:BẢNG\s+)?ĐÁP\s*ÁN|ANSWER\s*KEY(?:S)?|HƯỚNG\s*DẪN\s*(?:CHẤM|GIẢI)|LỜI\s*GIẢI\s*(?:CHI\s*TIẾT)?)\s*[:\s]*$/i

  const rawQuestions: {
    num: number
    header: string
    instruction: string
    passage?: string
    contentLines: string[]
  }[] = []

  let currentQ: {
    num: number
    header: string
    instruction: string
    passage?: string
    contentLines: string[]
  } | null = null

  let activeInstruction = ''
  let isCollectingPassage = false
  let collectedPassageLines: string[] = []
  let activePassage: string | null = null
  let passageRange: { start: number; end: number } | null = null
  let autoQuestionNum = 0 // Số tự tăng cho câu hỏi không có số thứ tự
  let lastSeenNum = 0 // Ghi nhớ số thứ tự của câu có số gần nhất
  let pendingOrphanLines: string[] = [] // Gom các dòng đề bài không có số thứ tự

  for (const line of lines) {
    // 1. Dừng khi gặp khu vực BẢNG ĐÁP ÁN ở cuối đề hoặc cụm đáp án liên tiếp
    if (answerHeaderRegex.test(line) || isAnswerKeyRow(line)) {
      if (currentQ) {
        rawQuestions.push(currentQ)
        currentQ = null
      }
      break
    }

    // 2. Nhận diện dòng bắt đầu bài đọc Reading mới
    if (readingStartRegex.test(line)) {
      if (currentQ) {
        rawQuestions.push(currentQ)
        currentQ = null
      }
      activeInstruction = line
      isCollectingPassage = true
      collectedPassageLines = []
      activePassage = null
      pendingOrphanLines = []

      const rangeMatch = line.match(/(?:from|từ)\s+(?:câu\s+)?(\d+)\s+(?:to|đến)\s+(?:câu\s+)?(\d+)|questions?\s+(\d+)\s*(?:-|to)\s*(\d+)/i)
      if (rangeMatch) {
        const start = parseInt(rangeMatch[1] || rangeMatch[3], 10)
        const end = parseInt(rangeMatch[2] || rangeMatch[4], 10)
        passageRange = { start, end }
      } else {
        passageRange = null
      }
      continue
    }

    // 3. Chỉ dẫn thông thường khác (không phải reading) -> ngắt bài đọc cũ và chuẩn bị section mới
    if (instructionRegex.test(line) && !isCollectingPassage) {
      if (currentQ) {
        rawQuestions.push(currentQ)
        currentQ = null
      }
      activeInstruction = line
      activePassage = null
      passageRange = null
      pendingOrphanLines = []
      continue
    }

    // 3b. Nhận diện phương án lựa chọn khi câu hỏi không có số thứ tự:
    // (Bao gồm: dạng phát âm / trọng âm chỉ có các từ A. B. C. D., hoặc câu trắc nghiệm bị quên gõ số câu ở đầu)
    const isOptionsLine = unnumberedOptionsRegex.test(line) || /^(?:[\*\(|\[])?A[\.\)\:\/\-\]]\s+/i.test(line.trim())
    if (isOptionsLine && !isCollectingPassage) {
      const instLower = (activeInstruction || '').toLowerCase()
      const isPronunciationOrStress = instLower.includes('pronunciation') || instLower.includes('underlined part differs') ||
        instLower.includes('stress') || instLower.includes('primary stress') ||
        instLower.includes('phát âm') || instLower.includes('trọng âm')

      // Nếu đang ở section phát âm/trọng âm và currentQ đã tồn tại: mỗi dòng 4 phương án là một câu riêng biệt
      if (isPronunciationOrStress && currentQ) {
        rawQuestions.push(currentQ)
        currentQ = null
      }

      // Nếu currentQ chưa được tạo: đây là câu hỏi không số thứ tự vừa đến dòng phương án
      if (!currentQ) {
        const nextNum = (lastSeenNum > 0 ? lastSeenNum : autoQuestionNum) + 1
        lastSeenNum = nextNum
        autoQuestionNum = nextNum

        currentQ = {
          num: nextNum,
          header: pendingOrphanLines[0] || line,
          instruction: activeInstruction,
          contentLines: [...pendingOrphanLines, line]
        }
        pendingOrphanLines = []
        continue
      }
    }

    // 4. Kiểm tra dòng bắt đầu câu hỏi có số thứ tự rõ ràng (Question 1:, 1. ...)
    const qMatch = line.match(questionStartRegex)
    if (qMatch) {
      const qNum = parseInt(qMatch[1], 10)
      const afterText = qMatch[2] ? qMatch[2].trim() : ''

      if (qNum > 0 && qNum <= 250) {
        if (isCollectingPassage) {
          isCollectingPassage = false
          activePassage = formatPassageText(collectedPassageLines)
        }

        if (currentQ) {
          rawQuestions.push(currentQ)
        }

        lastSeenNum = qNum
        if (qNum >= autoQuestionNum) {
          autoQuestionNum = qNum
        }
        pendingOrphanLines = []

        let questionPassage: string | undefined = undefined
        if (activePassage) {
          if (passageRange) {
            if (qNum >= passageRange.start && qNum <= passageRange.end) {
              questionPassage = activePassage
            } else {
              activePassage = null
              passageRange = null
            }
          } else {
            questionPassage = activePassage
          }
        }

        currentQ = {
          num: qNum,
          header: afterText,
          instruction: activeInstruction,
          passage: questionPassage,
          contentLines: afterText ? [afterText] : []
        }
        continue
      }
    }

    // 5. Nếu đang gom đoạn văn bài đọc
    if (isCollectingPassage) {
      collectedPassageLines.push(line)
      continue
    }

    // 6. Các dòng của câu hỏi hoặc dòng đề bài không số tạm thời
    // Kiểm tra xem dòng này có phải là câu bài tập tự động (như viết lại câu '→' hoặc điền từ '____' hoặc dạng câu theo sau instruction bài tập)
    const isExerciseItem =
      !!activeInstruction && /^(?:Change\s+the|Rewrite|Fill\s+in|Complete\s+each|Put\s+the|Supply|Give\s+the|Viết\s+lại|Điền\s+từ|Chuyển)/i.test(activeInstruction)

    const isWordBoxLine = /^[ \t]*[A-Za-z\s]+(?:–|-)[A-Za-z\s]+(?:–|-)/.test(line) && !line.includes('→') && !line.includes('____')

    if (isWordBoxLine) {
      activeInstruction = `${activeInstruction}\n${line}`
      continue
    }

    if (isExerciseItem && line.trim().length > 10) {
      // Nếu trước đó đang có câu hỏi dở dang, lưu lại để tạo câu mới riêng biệt
      if (currentQ) {
        rawQuestions.push(currentQ)
        currentQ = null
      }

      const nextNum = (lastSeenNum > 0 ? lastSeenNum : autoQuestionNum) + 1
      lastSeenNum = nextNum
      autoQuestionNum = nextNum

      currentQ = {
        num: nextNum,
        header: line,
        instruction: activeInstruction,
        contentLines: [line]
      }
      continue
    }

    if (currentQ) {
      if (!currentQ.header && line) {
        currentQ.header = line
      }
      currentQ.contentLines.push(line)
    } else {
      if (line.trim()) {
        pendingOrphanLines.push(line)
      }
    }
  }

  if (currentQ) {
    rawQuestions.push(currentQ)
  }

  // 4. Bóc tách từng câu hỏi chi tiết
  const questions: ParsedQuestion[] = []
  let lastPrependedInstruction = ''

  for (let idx = 0; idx < rawQuestions.length; idx++) {
    const rawQ = rawQuestions[idx]
    const fullBlock = rawQ.contentLines.join('\n')

    // Bóc tách Lời giải và Đáp án nội dòng (chỉ tìm ở cuối block)
    let explanation = ''
    let detectedCorrectLetter = answerKeyMap.get(rawQ.num) || ''

    const expMatch = fullBlock.match(/\n(?:Lời\s*giải(?:\s*chi\s*tiết)?|Giải\s*thích|Hướng\s*dẫn\s*giải|Explanation)\s*[\:\-]\s*([\s\S]*?)$/i)
    if (expMatch) {
      explanation = expMatch[1].trim()
    }

    const ansInlineMatch = fullBlock.match(/\n(?:Đáp\s*án(?:\s*đúng)?|Key|Ans|Answer|Correct\s*answer)\s*[\:\-\=\.]\s*([A-D])\b/i)
    if (ansInlineMatch) {
      detectedCorrectLetter = ansInlineMatch[1].toUpperCase()
    }

    // Giới hạn tìm phương án: Cắt bỏ phần Lời giải / Đáp án ở cuối nếu có
    let optionsSearchBlock = fullBlock
    const trailCutMatch = fullBlock.search(/\n(?:Đáp\s*án|Key|Ans|Answer|Lời\s*giải|Giải\s*thích|Explanation)\s*[\:\-\=\.]/i)
    if (trailCutMatch !== -1) {
      optionsSearchBlock = fullBlock.substring(0, trailCutMatch)
    }

    // Chuẩn hóa trường hợp chữ A. B. C. D. bị dính liền vào từ hoặc dấu câu phía trước: "...bond.A. ties" -> "...bond. A. ties"
    optionsSearchBlock = optionsSearchBlock.replace(/([.?!:;,\)\]\w])([A-D]\.\s*)/g, '$1\n$2')

    // Tìm marker phương án: A., B., C., D. (hoặc A), [A], (A), A:, A -, A/)
    const markerRegex = /(?:^|[\s\t\r\n])(?:\*|\(|\[)?([A-D])(?:[\.\)\:\/\-\]]|\s*[-–—])(?:\s+|\s*(?=[A-Za-zÀ-ỹ0-9"']))/g
    const markers: { letter: string; isStarred: boolean; matchIndex: number; textStart: number }[] = []

    let m: RegExpExecArray | null
    while ((m = markerRegex.exec(optionsSearchBlock)) !== null) {
      markers.push({
        letter: m[1].toUpperCase(),
        isStarred: m[0].includes('*'),
        matchIndex: m.index,
        textStart: m.index + m[0].length
      })
    }

    let questionText = ''
    let isShortAnswer = false
    let shortAnswerText = ''
    const optionMap: { [key: string]: string } = {}

    if (markers.length > 0) {
      questionText = optionsSearchBlock.substring(0, markers[0].matchIndex).trim()

      // Trường hợp đề thi bị sót tiền tố "A." ở đáp án đầu tiên:
      // Ví dụ: "...over the moon.\nvery excited B. extremely happy C. ... D. ..."
      if (!markers.some(m => m.letter === 'A') && markers[0]?.letter === 'B') {
        const qLines = questionText.split('\n')
        if (qLines.length > 1) {
          const candidateOptA = qLines.pop()?.trim() || ''
          if (candidateOptA.length > 0 && candidateOptA.length < 150) {
            optionMap['A'] = candidateOptA
            questionText = qLines.join('\n').trim()
          }
        }
      }

      for (let i = 0; i < markers.length; i++) {
        const cur = markers[i]
        const nextStart = (i + 1 < markers.length) ? markers[i + 1].matchIndex : optionsSearchBlock.length
        let optText = optionsSearchBlock.substring(cur.textStart, nextStart).trim().replace(/\s+/g, ' ')
        // Làm sạch watermark/quảng cáo dính vào đáp án nếu có
        optText = optText
          .replace(/(?:TH\s*Ầ\s*Y\s+(?:T\s*Đ\s*Ạ\s*T|TI\s*Ể\s*U\s*Đ\s*Ạ\s*T)|ACADEMY)[^.\n]*(?:Zalo\)?|\b\d{10}\b)?/gi, '')
          .replace(/Đăng\s*k[íi]\s*h\s*ọ\s*c\s*:\s*0\d[\d\.\s\(\)Zalo]+/gi, '')
          .replace(/\s+(?:Warm regards|Best regards|Best wishes|Sincerely|Yours truly)[\s\S]*$/gi, '')
          .trim()

        optionMap[cur.letter] = optText
        if (cur.isStarred) {
          detectedCorrectLetter = cur.letter
        }
      }
    } else {
      questionText = optionsSearchBlock.trim()

      // Dạng tự luận ngắn (Viết lại câu / Bị động '→ ____' hoặc Điền từ '____'):
      // không có A/B/C/D → chỉ 1 dòng đáp án để giáo viên điền
      const hasArrow = /(?:→|->|=>)/.test(questionText)
      const hasBlank = /_{3,}/.test(questionText)
      if (hasArrow || hasBlank) {
        isShortAnswer = true
        if (hasArrow) {
          // Cắt mũi tên và phần gạch dưới phía sau (cả khi nằm cùng dòng hoặc xuống dòng)
          const arrowParts = questionText.split(/\s*(?:→|->|=>)\s*/)
          questionText = arrowParts[0].trim()
          const givenAnswer = arrowParts.slice(1).join(' ').replace(/[_\s-]{3,}/g, ' ').trim()
          shortAnswerText = givenAnswer
        }
      }
    }

    questionText = questionText
      .replace(/^(?:Câu|Question|Bài|Item)\s*\d+[\.\:\)\/\-\]]\s*/i, '')
      .replace(/(?:TH\s*Ầ\s*Y\s+(?:T\s*Đ\s*Ạ\s*T|TI\s*Ể\s*U\s*Đ\s*Ạ\s*T)|ACADEMY)[^.\n]*(?:Zalo\)?|\b\d{10}\b)?/gi, '')
      .replace(/Đăng\s*k[íi]\s*h\s*ọ\s*c\s*:\s*0\d[\d\.\s\(\)Zalo]+/gi, '')
      .trim()

    // Tạo tiêu đề câu hỏi bằng tiếng Anh nếu questionText rỗng
    if (!questionText) {
      if (rawQ.passage) {
        questionText = `Question ${rawQ.num}: Choose the most suitable option to complete blank (${rawQ.num}).`
      } else if (rawQ.instruction) {
        const inst = rawQ.instruction.toLowerCase()
        if (inst.includes('pronunciation') || inst.includes('underlined part differs') || inst.includes('phát âm')) {
          questionText = `Pronunciation: Choose the word whose underlined part differs from the other three in pronunciation.`
        } else if (inst.includes('stress') || inst.includes('primary stress') || inst.includes('trọng âm')) {
          questionText = `Stress: Choose the word that differs from the other three in the position of primary stress.`
        } else if (inst.includes('closest in meaning') || inst.includes('synonym') || inst.includes('đồng nghĩa')) {
          questionText = `Closest in meaning: Choose the word/phrase that is closest in meaning to the underlined word(s).`
        } else if (inst.includes('opposite in meaning') || inst.includes('antonym') || inst.includes('trái nghĩa')) {
          questionText = `Opposite in meaning: Choose the word/phrase that is opposite in meaning to the underlined word(s).`
        } else if (inst.includes('arrangement') || inst.includes('meaningful paragraph') || inst.includes('sắp xếp')) {
          questionText = `Sentence Arrangement: Choose the correct arrangement of sentences to make a meaningful paragraph/letter.`
        } else if (inst.includes('combination') || inst.includes('combines each pair') || inst.includes('kết hợp')) {
          questionText = `Sentence Combination: Choose the sentence that best combines each pair of sentences.`
        } else if (inst.includes('closest in meaning to each of the following sentences') || inst.includes('sentence transformation') || inst.includes('viết lại')) {
          questionText = `Sentence Transformation: Choose the sentence that is closest in meaning to the following sentence.`
        } else if (rawQ.instruction.length < 100) {
          questionText = rawQ.instruction
        } else {
          questionText = `Choose the correct answer for Question ${rawQ.num}.`
        }
      } else {
        questionText = `Choose the correct answer for Question ${rawQ.num}.`
      }
    }

    // Nếu có instruction đầy đủ và KHÔNG phải câu reading (có passage riêng)
    // → CHỈ gắn instruction (câu hỏi chính) vào đầu questionText của CÂU ĐẦU TIÊN trong nhóm (ví dụ câu 7)
    // Từ câu thứ 2 trở đi trong nhóm (như câu 8, 9, 10, 11) KHÔNG lặp lại câu hỏi chính nữa
    // NHƯNG mỗi câu (cả câu 7 và từ câu 8-11) đều có "Question X:" trước các nội dung con (a, b, c...)
    if (rawQ.instruction && !rawQ.passage && questionText && !questionText.startsWith(rawQ.instruction)) {
      const inst = rawQ.instruction.trim()
      const instLower = inst.toLowerCase()
      const shouldPrepend =
        instLower.includes('arrangement') ||
        instLower.includes('utterance') ||
        instLower.includes('exchange') ||
        instLower.includes('meaningful') ||
        instLower.includes('combination') ||
        instLower.includes('combines each pair') ||
        instLower.includes('rewrite') ||
        instLower.includes('transformation') ||
        instLower.includes('sentence that best') ||
        instLower.includes('passive') ||
        instLower.includes('change the following') ||
        instLower.includes('fill in each blank') ||
        instLower.includes('suitable word') ||
        instLower.includes('sắp xếp') ||
        instLower.includes('kết hợp') ||
        instLower.includes('viết lại') ||
        instLower.includes('bị động') ||
        instLower.includes('điền từ')
      if (shouldPrepend) {
        const qPrefix = `Question ${rawQ.num}:`
        const hasPrefix = questionText.toLowerCase().startsWith(qPrefix.toLowerCase())
        const contentWithQ = hasPrefix ? questionText : `${qPrefix}\n${questionText}`

        if (rawQ.instruction !== lastPrependedInstruction) {
          questionText = inst + '\n\n' + contentWithQ
          lastPrependedInstruction = rawQ.instruction
        } else {
          questionText = contentWithQ
        }
      }
    }

    // Đảm bảo mọi câu hỏi (bao gồm 12-19, 31-40) đều có "Question X: " nếu trong nội dung chưa có
    if (!questionText.toLowerCase().includes(`question ${rawQ.num}`)) {
      questionText = `Question ${rawQ.num}: ${questionText}`
    }

    const letters = ['A', 'B', 'C', 'D']
    const options: ParsedOption[] = letters.map((letter, oIdx) => {
      const optText = optionMap[letter] || ''
      const isCorrect = detectedCorrectLetter === letter
      return { text: optText, isCorrect, order: oIdx }
    })

    const validOptions = options.filter(o => o.text.trim().length > 0)
    let finalOptions = validOptions.length >= 2 ? validOptions : [
      { text: optionMap['A'] || 'Option A', isCorrect: detectedCorrectLetter === 'A', order: 0 },
      { text: optionMap['B'] || 'Option B', isCorrect: detectedCorrectLetter === 'B', order: 1 },
      { text: optionMap['C'] || 'Option C', isCorrect: detectedCorrectLetter === 'C', order: 2 },
      { text: optionMap['D'] || 'Option D', isCorrect: detectedCorrectLetter === 'D', order: 3 },
    ]

    if (isShortAnswer) {
      // Chỉ 1 dòng đáp án đúng để giáo viên điền
      finalOptions = [{ text: shortAnswerText, isCorrect: true, order: 0 }]
    } else if (!finalOptions.some(o => o.isCorrect)) {
      finalOptions[0].isCorrect = true
    }

    // Xác định kỹ năng thông minh
    let skill: 'READING' | 'LISTENING' | 'GRAMMAR' | 'VOCABULARY' | 'WRITING' = rawQ.passage ? 'READING' : 'GRAMMAR'
    if (!rawQ.passage) {
      const checkText = (questionText + ' ' + (rawQ.instruction || '')).toLowerCase()
      if (checkText.includes('pronunciation') || checkText.includes('stress') || checkText.includes('underlined') || checkText.includes('phát âm') || checkText.includes('trọng âm') || checkText.includes('meaning') || checkText.includes('synonym') || checkText.includes('antonym')) {
        skill = 'VOCABULARY'
      } else if (checkText.includes('listen') || checkText.includes('audio') || checkText.includes('conversation')) {
        skill = 'LISTENING'
      } else if (checkText.includes('rewrite') || checkText.includes('combine') || checkText.includes('arrangement') || checkText.includes('viết lại')) {
        skill = 'WRITING'
      } else {
        skill = 'GRAMMAR'
      }
    }

    questions.push({
      order: idx + 1,
      skill,
      type: isShortAnswer ? 'SHORT_ANSWER' : 'MULTIPLE_CHOICE',
      difficulty: 'MEDIUM',
      points: 1,
      text: questionText,
      passage: rawQ.passage || undefined,
      options: finalOptions,
      explanation: explanation || undefined,
    })
  }

  // Tự động tìm các từ/câu được trích dẫn trong câu hỏi để gạch chân & in đậm trong bài đọc
  enrichPassagesWithUnderlines(questions)

  return questions
}

/**
 * Tự động tìm các cụm từ được trích dẫn trong câu hỏi đọc hiểu (như "the phrase '...'", "the word '...'")
 * và gạch chân + in đậm chúng trong bài đọc tương ứng
 */
function enrichPassagesWithUnderlines(questions: ParsedQuestion[]) {
  const passageTargetsMap = new Map<string, Set<string>>()

  for (const q of questions) {
    if (!q.passage) continue
    if (!passageTargetsMap.has(q.passage)) {
      passageTargetsMap.set(q.passage, new Set())
    }
    const targetSet = passageTargetsMap.get(q.passage)!

    const regex1 = /(?:underlined\s+(?:sentence|clause|phrase|word)|the\s+phrase|the\s+word)\s*[:\s]*[“"']([^”"']{2,200})[”"']/gi
    let m: RegExpExecArray | null
    while ((m = regex1.exec(q.text)) !== null) {
      const clean = m[1].replace(/\s+/g, ' ').trim()
      if (clean.length >= 2) targetSet.add(clean)
    }

    const regex2 = /[“"']([^”"']{2,120})[”"']\s+in\s+paragraph\s+\d+/gi
    while ((m = regex2.exec(q.text)) !== null) {
      const clean = m[1].replace(/\s+/g, ' ').trim()
      if (clean.length >= 2) targetSet.add(clean)
    }
  }

  for (const [origPassage, targetSet] of passageTargetsMap.entries()) {
    if (targetSet.size === 0) continue
    let updatedPassage = origPassage
    // Sắp xếp các cụm dài trước để match cụm dài trước cụm con
    const sortedTargets = Array.from(targetSet).sort((a, b) => b.length - a.length)

    for (const target of sortedTargets) {
      const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
      // Không bọc lại nếu đã nằm trong thẻ <u>
      const targetRegex = new RegExp(`(?<!<u>\\s*\\*\\*)\\b(${escaped})\\b(?!\\*\\*\\s*<\\/u>)`, 'gi')
      updatedPassage = updatedPassage.replace(targetRegex, '<u>**$1**</u>')
    }

    for (const q of questions) {
      if (q.passage === origPassage) {
        q.passage = updatedPassage
      }
    }
  }
}

