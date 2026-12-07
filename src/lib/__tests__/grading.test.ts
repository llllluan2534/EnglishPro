import assert from 'node:assert/strict'
import { gradeQuestion, gradeExamSubmission, normalizeTextAnswer, GradableQuestion } from '../grading'

function runTests() {
  console.log('🧪 Chạy unit test cho src/lib/grading.ts...\n')

  // 1. normalizeTextAnswer
  assert.equal(normalizeTextAnswer('  Hello   World!  '), 'hello world')
  assert.equal(normalizeTextAnswer('She goes to school.'), 'she goes to school')
  console.log('✅ normalizeTextAnswer passed')

  // 2. MULTIPLE_CHOICE
  const mcQuestion: GradableQuestion = {
    id: 'q-mc',
    type: 'MULTIPLE_CHOICE',
    content: { text: 'Choose the right answer' },
    options: [
      { id: 'opt-1', text: 'A', isCorrect: false, order: 0 },
      { id: 'opt-2', text: 'B', isCorrect: true, order: 1 },
    ],
  }
  const mcCorrect = gradeQuestion(mcQuestion, 'opt-2', 2)
  assert.equal(mcCorrect.isCorrect, true)
  assert.equal(mcCorrect.score, 2)
  const mcWrong = gradeQuestion(mcQuestion, 'opt-1', 2)
  assert.equal(mcWrong.isCorrect, false)
  assert.equal(mcWrong.score, 0)
  console.log('✅ MULTIPLE_CHOICE passed')

  // 3. MULTIPLE_SELECT
  const msQuestion: GradableQuestion = {
    id: 'q-ms',
    type: 'MULTIPLE_SELECT',
    content: { text: 'Select all prime numbers' },
    options: [
      { id: 'o1', text: '2', isCorrect: true, order: 0 },
      { id: 'o2', text: '3', isCorrect: true, order: 1 },
      { id: 'o3', text: '4', isCorrect: false, order: 2 },
    ],
  }
  assert.equal(gradeQuestion(msQuestion, ['o2', 'o1'], 2).isCorrect, true)
  assert.equal(gradeQuestion(msQuestion, ['o1'], 2).isCorrect, false)
  assert.equal(gradeQuestion(msQuestion, ['o1', 'o2', 'o3'], 2).isCorrect, false)
  console.log('✅ MULTIPLE_SELECT passed')

  // 4. FILL_IN_BLANK (1 ô & không phân biệt hoa thường/trim)
  const fibQuestion: GradableQuestion = {
    id: 'q-fib',
    type: 'FILL_IN_BLANK',
    content: { text: 'She [BLANK] to school every day.', expected: 'goes|walks' },
    options: [],
  }
  assert.equal(gradeQuestion(fibQuestion, '  GOES. ', 1).isCorrect, true)
  assert.equal(gradeQuestion(fibQuestion, 'walks', 1).isCorrect, true)
  assert.equal(gradeQuestion(fibQuestion, 'go', 1).isCorrect, false)

  // 4b. FILL_IN_BLANK (nhiều ô)
  const fibMulti: GradableQuestion = {
    id: 'q-fib-multi',
    type: 'FILL_IN_BLANK',
    content: { blanksAnswers: ['has', 'been'] },
    options: [],
  }
  const fibMultiPartial = gradeQuestion(fibMulti, ['HAS', 'be'], 2)
  assert.equal(fibMultiPartial.isCorrect, false)
  assert.equal(fibMultiPartial.score, 1)
  assert.equal(gradeQuestion(fibMulti, ['has', 'been'], 2).isCorrect, true)
  console.log('✅ FILL_IN_BLANK passed')

  // 5. MATCHING
  const matchQuestion: GradableQuestion = {
    id: 'q-match',
    type: 'MATCHING',
    content: {
      correctPairs: [
        { left: 'Apple', right: 'Quả táo' },
        { left: 'Book', right: 'Quyển sách' },
      ],
    },
    options: [],
  }
  const matchOk = gradeQuestion(
    matchQuestion,
    [
      { left: 'Book', right: 'Quyển sách' },
      { left: 'Apple', right: 'Quả táo' },
    ],
    2
  )
  assert.equal(matchOk.isCorrect, true)
  assert.equal(matchOk.score, 2)

  const matchPartial = gradeQuestion(
    matchQuestion,
    [
      { left: 'Apple', right: 'Quả táo' },
      { left: 'Book', right: 'Sai' },
    ],
    2
  )
  assert.equal(matchPartial.isCorrect, false)
  assert.equal(matchPartial.score, 1)
  console.log('✅ MATCHING passed')

  // 6. ORDERING
  const orderQuestion: GradableQuestion = {
    id: 'q-order',
    type: 'ORDERING',
    content: {
      correctOrder: ['I', 'love', 'learning', 'English'],
    },
    options: [],
  }
  assert.equal(gradeQuestion(orderQuestion, ['I', 'love', 'learning', 'English'], 1).isCorrect, true)
  assert.equal(gradeQuestion(orderQuestion, ['I', 'learning', 'love', 'English'], 1).isCorrect, false)
  console.log('✅ ORDERING passed')

  // 7. READING_COMPREHENSION (với câu hỏi con)
  const rcQuestion: GradableQuestion = {
    id: 'q-rc',
    type: 'READING_COMPREHENSION',
    content: {
      passage: 'A short passage...',
      subQuestions: [
        { id: 's1', correctOptionId: 'a' },
        { id: 's2', correctOptionId: 'b' },
      ],
    },
    options: [],
  }
  const rcHalf = gradeQuestion(rcQuestion, { s1: 'a', s2: 'c' }, 4)
  assert.equal(rcHalf.isCorrect, false)
  assert.equal(rcHalf.score, 2)
  assert.equal(gradeQuestion(rcQuestion, { s1: 'a', s2: 'b' }, 4).isCorrect, true)
  console.log('✅ READING_COMPREHENSION passed')

  // 8. SHORT_ANSWER (không có đáp án mẫu → chờ chấm) & AUDIO_RESPONSE
  const saManual: GradableQuestion = {
    id: 'q-sa',
    type: 'SHORT_ANSWER',
    content: { text: 'Write a short paragraph about your hobby.' },
    options: [],
  }
  assert.equal(gradeQuestion(saManual, 'My hobby is reading.', 2).isCorrect, null)

  const audioQ: GradableQuestion = {
    id: 'q-audio',
    type: 'AUDIO_RESPONSE',
    content: { targetText: 'Hello world' },
    options: [],
  }
  assert.equal(gradeQuestion(audioQ, { audioUrl: 'https://r2/a.webm' }, 2).isCorrect, null)
  console.log('✅ SHORT_ANSWER (manual) & AUDIO_RESPONSE passed')

  // 9. gradeExamSubmission tổng hợp
  const summary = gradeExamSubmission(
    [
      { question: mcQuestion, points: 2 },
      { question: fibQuestion, points: 2 },
      { question: audioQ, points: 2 },
    ],
    {
      'q-mc': 'opt-2', // đúng (2đ)
      'q-fib': 'go', // sai (0đ)
      'q-audio': { audioUrl: 'test.mp3' }, // chờ chấm
    },
    50
  )
  assert.equal(summary.totalEarned, 2)
  assert.equal(summary.maxGradableScore, 4)
  assert.equal(summary.percentage, 50)
  assert.equal(summary.scoreOnScale10, 5)
  assert.equal(summary.isPassed, true)
  assert.equal(summary.pendingManualCount, 1)
  console.log('✅ gradeExamSubmission passed')

  console.log('\n🎉 Tất cả unit test chấm điểm đều vượt qua!')
}

runTests()

