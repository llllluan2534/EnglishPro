import { QuestionType } from '@prisma/client'
import type { GradeResult, MatchingPair } from '@/types/exam.types'

export interface GradableOption {
  id: string
  text: string
  isCorrect: boolean
  order: number
  matchKey?: string | null
}

export interface GradableQuestion {
  id: string
  type: QuestionType
  content: any
  options: GradableOption[]
}

/**
 * Chuẩn hóa chuỗi văn bản khi so khớp đáp án điền từ:
 * không phân biệt hoa thường, trim khoảng trắng, bỏ dấu câu thừa ở cuối.
 */
export function normalizeTextAnswer(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[.,!?;:]+$/, '')
    .replace(/\s+/g, ' ')
}

function parseContent(content: any): Record<string, any> {
  if (!content) return {}
  if (typeof content === 'string') {
    try {
      return JSON.parse(content)
    } catch {
      return { text: content }
    }
  }
  return content
}

/**
 * Chấm điểm cho một câu hỏi bất kỳ dựa trên loại câu hỏi (QuestionType).
 * Đảm bảo toàn bộ logic chấm điểm chạy thuần phía server, có thể unit test độc lập.
 */
export function gradeQuestion(
  question: GradableQuestion,
  studentAnswer: any,
  points: number = 1
): GradeResult {
  const content = parseContent(question.content)
  const maxScore = points > 0 ? points : 1

  switch (question.type) {
    case 'MULTIPLE_CHOICE':
    case 'READING_COMPREHENSION': {
      // Nếu là READING_COMPREHENSION có nhiều câu hỏi con (subQuestions)
      if (
        question.type === 'READING_COMPREHENSION' &&
        Array.isArray(content.subQuestions) &&
        content.subQuestions.length > 0
      ) {
        const subAnswers: Record<string, string> =
          studentAnswer && typeof studentAnswer === 'object' ? studentAnswer : {}
        const totalSubs = content.subQuestions.length
        let correctSubs = 0

        for (const sub of content.subQuestions) {
          const expectedId = sub.correctOptionId ?? sub.correctAnswer
          const given = subAnswers[sub.id]
          if (given && expectedId && String(given) === String(expectedId)) {
            correctSubs++
          }
        }

        const ratio = totalSubs > 0 ? correctSubs / totalSubs : 0
        const score = Math.round(maxScore * ratio * 100) / 100
        const isCorrect = correctSubs === totalSubs && totalSubs > 0

        return {
          isCorrect,
          score,
          maxScore,
          feedback: `Đúng ${correctSubs}/${totalSubs} câu hỏi đọc hiểu`,
          normalizedAnswer: { subAnswers },
        }
      }

      // Trắc nghiệm 1 đáp án chuẩn
      const selectedOptionId =
        typeof studentAnswer === 'string'
          ? studentAnswer
          : studentAnswer?.selectedOptionId ?? null

      const correctOption = question.options.find((o) => o.isCorrect)
      const isCorrect = Boolean(
        selectedOptionId && correctOption && selectedOptionId === correctOption.id
      )

      return {
        isCorrect,
        score: isCorrect ? maxScore : 0,
        maxScore,
        feedback: isCorrect ? 'Chính xác' : 'Chưa chính xác',
        normalizedAnswer: { selectedOptionId: selectedOptionId || '' },
      }
    }

    case 'MULTIPLE_SELECT': {
      const correctIds = question.options
        .filter((o) => o.isCorrect)
        .map((o) => o.id)
        .sort()

      const rawSelected = Array.isArray(studentAnswer)
        ? studentAnswer
        : Array.isArray(studentAnswer?.selectedOptionIds)
        ? studentAnswer.selectedOptionIds
        : []

      const studentIds = [...new Set(rawSelected.map(String))].sort()
      const isCorrect =
        correctIds.length > 0 &&
        correctIds.length === studentIds.length &&
        correctIds.every((id, idx) => id === studentIds[idx])

      return {
        isCorrect,
        score: isCorrect ? maxScore : 0,
        maxScore,
        feedback: isCorrect ? 'Chính xác' : 'Chưa chọn đủ hoặc chọn sai đáp án',
        normalizedAnswer: { selectedOptionIds: studentIds },
      }
    }

    case 'FILL_IN_BLANK': {
      // Hỗ trợ cả điền 1 ô (string) lẫn điền nhiều ô (string[])
      const correctOptions = question.options.filter((o) => o.isCorrect)
      const acceptedAnswers: string[] = [
        ...correctOptions.map((o) => o.text),
        ...(Array.isArray(content.acceptedAnswers) ? content.acceptedAnswers : []),
        ...(typeof content.expected === 'string' ? [content.expected] : []),
      ]
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .flatMap((s) => s.split('|').map((part) => part.trim()))

      // Trường hợp nhiều chỗ trống (array of expected blanks)
      if (Array.isArray(content.blanksAnswers) && content.blanksAnswers.length > 0) {
        const studentBlanks: string[] = Array.isArray(studentAnswer)
          ? studentAnswer
          : Array.isArray(studentAnswer?.answers)
          ? studentAnswer.answers
          : []

        let correctCount = 0
        content.blanksAnswers.forEach((expected: string | string[], idx: number) => {
          const given = studentBlanks[idx] ?? ''
          const expectedList = Array.isArray(expected) ? expected : expected.split('|')
          const matched = expectedList.some(
            (exp) => normalizeTextAnswer(given) === normalizeTextAnswer(exp)
          )
          if (matched) correctCount++
        })

        const isCorrect = correctCount === content.blanksAnswers.length
        const score =
          content.blanksAnswers.length > 0
            ? Math.round((maxScore * (correctCount / content.blanksAnswers.length)) * 100) / 100
            : 0

        return {
          isCorrect,
          score,
          maxScore,
          feedback: isCorrect
            ? 'Chính xác'
            : `Đúng ${correctCount}/${content.blanksAnswers.length} chỗ trống`,
          normalizedAnswer: { answers: studentBlanks },
        }
      }

      // Trường hợp 1 ô điền từ
      const rawText =
        typeof studentAnswer === 'string'
          ? studentAnswer
          : typeof studentAnswer?.text === 'string'
          ? studentAnswer.text
          : Array.isArray(studentAnswer?.answers)
          ? String(studentAnswer.answers[0] ?? '')
          : ''

      const normalizedStudent = normalizeTextAnswer(rawText)
      const isCorrect =
        normalizedStudent.length > 0 &&
        acceptedAnswers.some((exp) => normalizeTextAnswer(exp) === normalizedStudent)

      return {
        isCorrect,
        score: isCorrect ? maxScore : 0,
        maxScore,
        feedback: isCorrect ? 'Chính xác' : 'Chưa chính xác',
        normalizedAnswer: { text: rawText, answers: [rawText] },
      }
    }

    case 'MATCHING': {
      // Đáp án chuẩn: lấy từ content.correctPairs hoặc từ options có matchKey
      const expectedPairs: MatchingPair[] = Array.isArray(content.correctPairs)
        ? content.correctPairs
        : question.options
            .filter((o) => o.matchKey)
            .map((o) => ({ left: o.text, right: o.matchKey as string }))

      const studentPairs: MatchingPair[] = Array.isArray(studentAnswer)
        ? studentAnswer
        : Array.isArray(studentAnswer?.pairs)
        ? studentAnswer.pairs
        : []

      if (expectedPairs.length === 0) {
        return {
          isCorrect: false,
          score: 0,
          maxScore,
          feedback: 'Câu hỏi chưa có đáp án nối cặp chuẩn',
          normalizedAnswer: { pairs: studentPairs },
        }
      }

      let matchedCount = 0
      for (const exp of expectedPairs) {
        const found = studentPairs.find(
          (p) =>
            normalizeTextAnswer(String(p.left ?? '')) === normalizeTextAnswer(exp.left) &&
            normalizeTextAnswer(String(p.right ?? '')) === normalizeTextAnswer(exp.right)
        )
        if (found) matchedCount++
      }

      const isCorrect = matchedCount === expectedPairs.length && studentPairs.length === expectedPairs.length
      const score = Math.round(maxScore * (matchedCount / expectedPairs.length) * 100) / 100

      return {
        isCorrect,
        score,
        maxScore,
        feedback: isCorrect
          ? 'Chính xác'
          : `Nối đúng ${matchedCount}/${expectedPairs.length} cặp`,
        normalizedAnswer: { pairs: studentPairs },
      }
    }

    case 'ORDERING': {
      // Đáp án chuẩn: content.correctOrder (string[]) hoặc options sắp xếp theo order
      const expectedOrder: string[] = Array.isArray(content.correctOrder)
        ? content.correctOrder.map(String)
        : [...question.options].sort((a, b) => a.order - b.order).map((o) => o.text)

      const studentOrder: string[] = Array.isArray(studentAnswer)
        ? studentAnswer.map(String)
        : Array.isArray(studentAnswer?.order)
        ? studentAnswer.order.map(String)
        : []

      const isCorrect =
        expectedOrder.length > 0 &&
        expectedOrder.length === studentOrder.length &&
        expectedOrder.every(
          (item, idx) => normalizeTextAnswer(item) === normalizeTextAnswer(studentOrder[idx] ?? '')
        )

      return {
        isCorrect,
        score: isCorrect ? maxScore : 0,
        maxScore,
        feedback: isCorrect ? 'Sắp xếp chính xác' : 'Thứ tự sắp xếp chưa chính xác',
        normalizedAnswer: { order: studentOrder },
      }
    }

    case 'SHORT_ANSWER': {
      const rawText =
        typeof studentAnswer === 'string'
          ? studentAnswer
          : typeof studentAnswer?.text === 'string'
          ? studentAnswer.text
          : ''

      // Nếu giáo viên có cung cấp đáp án mẫu tự động (correctOption hoặc content.expected) thì chấm tự động
      const correctOption = question.options.find((o) => o.isCorrect)
      const expectedRaw = (correctOption?.text || content.expected || '').trim()

      if (expectedRaw.length > 0) {
        const expectedVariants = expectedRaw.split('|').map((s: string) => s.trim())
        const isCorrect =
          rawText.trim().length > 0 &&
          expectedVariants.some(
            (exp: string) => normalizeTextAnswer(rawText) === normalizeTextAnswer(exp)
          )

        return {
          isCorrect,
          score: isCorrect ? maxScore : 0,
          maxScore,
          feedback: isCorrect ? 'Chính xác' : 'Chưa khớp với đáp án mẫu',
          normalizedAnswer: { text: rawText },
        }
      }

      // Không có đáp án mẫu cố định → đánh dấu chờ giáo viên chấm tay (isCorrect = null)
      return {
        isCorrect: null,
        score: 0,
        maxScore,
        feedback: 'Đã ghi nhận bài làm — đang chờ giáo viên chấm điểm',
        normalizedAnswer: { text: rawText },
      }
    }

    case 'AUDIO_RESPONSE': {
      const audioPayload =
        studentAnswer && typeof studentAnswer === 'object'
          ? studentAnswer
          : { audioUrl: typeof studentAnswer === 'string' ? studentAnswer : '' }

      return {
        isCorrect: null,
        score: 0,
        maxScore,
        feedback: 'Đã ghi nhận bản ghi âm — đang chờ chấm phát âm',
        normalizedAnswer: audioPayload,
      }
    }

    default:
      return {
        isCorrect: null,
        score: 0,
        maxScore,
        feedback: 'Định dạng câu hỏi đang chờ chấm',
        normalizedAnswer:
          typeof studentAnswer === 'object' && studentAnswer !== null
            ? studentAnswer
            : { value: studentAnswer ?? null },
      }
  }
}

/**
 * Chấm toàn bộ bài thi và tính điểm quy đổi hệ 10.
 */
export function gradeExamSubmission(
  items: { question: GradableQuestion; points: number }[],
  answersMap: Record<string, any>,
  passingScorePercent: number = 50
) {
  let totalEarned = 0
  let maxGradableScore = 0
  let totalMaxScore = 0
  let pendingManualCount = 0

  const results = items.map(({ question, points }) => {
    const res = gradeQuestion(question, answersMap[question.id], points)
    totalMaxScore += res.maxScore

    if (res.isCorrect === null) {
      pendingManualCount++
    } else {
      maxGradableScore += res.maxScore
      totalEarned += res.score
    }

    return {
      questionId: question.id,
      ...res,
    }
  })

  const denominator = maxGradableScore > 0 ? maxGradableScore : totalMaxScore
  const percentage = denominator > 0 ? Math.round((totalEarned / denominator) * 100) : 0
  const scoreOnScale10 =
    denominator > 0 ? Math.round(((totalEarned / denominator) * 10) * 10) / 10 : 0
  const isPassed = percentage >= passingScorePercent

  return {
    totalEarned,
    totalMaxScore,
    maxGradableScore,
    percentage,
    scoreOnScale10,
    isPassed,
    pendingManualCount,
    results,
  }
}

