export type Operation = "add" | "subtract" | "mixed"
export type NumValues = 2 | 3
export type DigitCount = "1-digit" | "mixed"
export type Difficulty = "easy" | "normal" | "hard" | "random"

export interface Problem {
  id: string
  question: string
  answer: number
  operation: "add" | "subtract" | "mixed"
}

interface GameSettings {
  operation: Operation
  numValues: NumValues
  digitCount: DigitCount
  numQuestions: number
  difficulty: Difficulty
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function generateOperand(
  digitCount: DigitCount,
  difficulty: Difficulty,
  operandIndex: number, // 何番目のオペランドか (0から始まる)
): number {
  let min = 0
  let max = 0

  let effectiveDifficulty: "easy" | "normal" | "hard"
  if (difficulty === "random") {
    const difficulties: ("easy" | "normal" | "hard")[] = ["easy", "normal", "hard"]
    effectiveDifficulty = difficulties[Math.floor(Math.random() * difficulties.length)]
  } else {
    effectiveDifficulty = difficulty
  }

  if (digitCount === "1-digit") {
    if (effectiveDifficulty === "easy") {
      min = 1
      max = 5
    } else if (effectiveDifficulty === "normal") {
      min = 1
      max = 9
    } else if (effectiveDifficulty === "hard") {
      min = 6 // 難しい1桁は6-9
      max = 9
    }
  } else if (digitCount === "mixed") {
    // 「けたミックス」の場合
    if (effectiveDifficulty === "easy") {
      // 「かんたん」難易度の場合、1桁の数字と2桁の数字が生成される確率を均等に (50/50)
      const isOneDigit = Math.random() < 0.5
      if (isOneDigit) {
        min = 1
        max = 9
      } else {
        // 2桁の場合も、より簡単な範囲 (10-15) に制限
        min = 10
        max = 15
      }
    } else if (effectiveDifficulty === "normal") {
      // 「ふつう」難易度の場合、1桁の数字の割合を増やす (例: 70%で1桁, 30%で2桁)
      const isOneDigit = Math.random() < 0.7
      if (isOneDigit) {
        min = 1
        max = 9
      } else {
        min = 10
        max = 20
      }
    } else if (effectiveDifficulty === "hard") {
      // 「むずかしい」難易度の場合、2桁の数字の割合をさらに増やす (例: 20%で1桁, 80%で2桁)
      const isOneDigit = Math.random() < 0.2
      if (isOneDigit) {
        min = 6 // 難しい1桁は6-9
        max = 9
      } else {
        min = 10
        max = 20
      }
    } else {
      // random の場合、ふつうと同じ比率で開始
      const isOneDigit = Math.random() < 0.5
      if (isOneDigit) {
        min = 1
        max = 9
      } else {
        min = 10
        max = 20
      }
    }
  }
  return getRandomInt(min, max)
}

// Helper function to check for "too simple" problems (+1 or -1 patterns)
function isProblemTooSimple(
  operands: number[],
  operation: Operation,
  difficulty: Difficulty,
  answer: number,
  digitCount: DigitCount, // digitCountを引数に追加
): boolean {
  console.log(
    `  [isProblemTooSimple] Checking problem: ${operands.join(
      operation === "add" ? " + " : " - ",
    )}. Answer: ${answer}. Difficulty: ${difficulty}. DigitCount: ${digitCount}`,
  )

  if (difficulty === "easy") {
    console.log("  - Accepted: Easy difficulty, simplicity allowed (except for explicit mixed digit requirement).")
    // 「けたミックス」の「かんたん」難易度で、すべて1桁になる問題はここで弾かず、生成ループで保証する
    return false
  }

  // +1 や -1 のパターンをチェック (easy以外)
  if (operands.some((op) => op === 1)) {
    console.log("  - Rejected: Contains 1 as an operand.")
    return true
  }

  // 答えが小さすぎる場合 (0, 1, 2) (easy以外)
  if (answer <= 2) {
    console.log("  - Rejected: Answer is 0, 1, or 2 for non-easy difficulty.")
    return true
  }

  // 「けたミックス」の場合の追加チェックは、生成ループに移動したため、ここでは不要に。
  // ただし、numValues === 3 の場合は、まだここでチェックが必要。
  // (generateProblems内で、numValues === 2の場合の桁ミックス保証を優先的に行っているため)
  if (digitCount === "mixed" && operands.every((op) => op < 10) && operands.length === 3) {
    if (difficulty === "normal" || difficulty === "hard") {
      console.log(
        "  - Rejected: Mixed digit count (3 values), but all operands are 1-digit for normal/hard difficulty.",
      )
      return true
    }
  }

  // 難しい難易度での追加チェック (これはhardのみに適用)
  if (difficulty === "hard") {
    if (operation === "add" && operands.length === 2) {
      // 1桁の足し算で繰り上がりが無い場合 (例: 6+3=9)
      if (operands[0] < 10 && operands[1] < 10 && answer < 10) {
        console.log("  - Rejected: 1-digit addition without carry-over for hard difficulty.")
        return true
      }
    } else if (operation === "subtract" && operands.length === 2) {
      // 1桁の引き算で結果が小さすぎる場合 (例: 8-7=1, 9-7=2)
      if (operands[0] < 10 && operands[1] < 10 && answer < 3) {
        console.log("  - Rejected: 1-digit subtraction with very small result for hard difficulty.")
        return true
      }
    }
  }

  console.log("  - Accepted: Passed all simplicity checks.")
  return false
}

export function generateProblems(settings: GameSettings): Problem[] {
  const problems: Problem[] = []
  const { operation, numValues, digitCount, numQuestions, difficulty } = settings

  const MAX_ATTEMPTS_PER_PROBLEM = 4500 // 試行回数をさらに増加
  const RECENT_PROBLEMS_HISTORY_SIZE = 5 // 直近N個の問題を記憶
  const recentProblemQuestions: string[] = []

  console.log(`[GenerateProblems] Starting generation for ${numQuestions} problems. Settings:`, settings)

  for (let i = 0; i < numQuestions; i++) {
    let problemGenerated = false
    let attempts = 0

    while (!problemGenerated && attempts < MAX_ATTEMPTS_PER_PROBLEM) {
      attempts++

      let currentProblemOperation: "add" | "subtract" | "mixed"
      let operandsTry: number[] = [] // オペランド生成を試行する配列
      let questionString = "" // 混合演算子の場合に生成時に確定させる
      let answer = 0 // 混合演算子の場合に生成時に確定させる

      // オペランドをまず生成
      if (operation === "add") {
        currentProblemOperation = "add"
        for (let j = 0; j < numValues; j++) {
          operandsTry.push(generateOperand(digitCount, difficulty, j))
        }
        questionString = operandsTry.join(" + ")
        answer = operandsTry.reduce((sum, op) => sum + op, 0)
      } else if (operation === "subtract") {
        currentProblemOperation = "subtract"
        if (numValues === 2) {
          let op1 = generateOperand(digitCount, difficulty, 0)
          let op2 = generateOperand(digitCount, difficulty, 1)
          if (op1 < op2) {
            ;[op1, op2] = [op2, op1] // 結果が負にならないように調整
          }
          operandsTry = [op1, op2]
          questionString = `${op1} - ${op2}`
          answer = op1 - op2
        } else {
          // numValues === 3
          const op1 = generateOperand(digitCount, difficulty, 0)
          const op2 = generateOperand(digitCount, difficulty, 1)
          const op3 = generateOperand(digitCount, difficulty, 2)
          const sumOfSubtracted = op2 + op3
          if (op1 < sumOfSubtracted) {
            // 結果が負にならないように調整
            operandsTry = [sumOfSubtracted + getRandomInt(1, 5), op2, op3]
          } else {
            operandsTry = [op1, op2, op3]
          }
          questionString = `${operandsTry[0]} - ${operandsTry[1]} - ${operandsTry[2]}`
          answer = operandsTry[0] - operandsTry[1] - operandsTry[2]
        }
      } else {
        // operation === "mixed"
        currentProblemOperation = "mixed"
        const operationType = Math.random() < 0.5 ? "add" : "subtract"
        if (operationType === "add") {
          for (let j = 0; j < numValues; j++) {
            operandsTry.push(generateOperand(digitCount, difficulty, j))
          }
          questionString = operandsTry.join(" + ")
          answer = operandsTry.reduce((sum, op) => sum + op, 0)
        } else {
          if (numValues === 2) {
            let op1 = generateOperand(digitCount, difficulty, 0)
            let op2 = generateOperand(digitCount, difficulty, 1)
            if (op1 < op2) {
              ;[op1, op2] = [op2, op1]
            }
            operandsTry = [op1, op2]
            questionString = `${op1} - ${op2}`
            answer = op1 - op2
          } else {
            const op1 = generateOperand(digitCount, difficulty, 0)
            const op2 = generateOperand(digitCount, difficulty, 1)
            const op3 = generateOperand(digitCount, difficulty, 2)
            const sumOfSubtracted = op2 + op3
            if (op1 < sumOfSubtracted) {
              operandsTry = [sumOfSubtracted + getRandomInt(1, 5), op2, op3]
            } else {
              operandsTry = [op1, op2, op3]
            }
            questionString = `${operandsTry[0]} - ${operandsTry[1]} - ${operandsTry[2]}`
            answer = operandsTry[0] - operandsTry[1] - operandsTry[2]
          }
        }
      }

      // 「けたミックス」の場合の特別な処理
      if (digitCount === "mixed") {
        // 「けたミックス」では常に1桁と2桁の数字が混在する必要がある
        const hasOneDigit = operandsTry.some((op) => op < 10)
        const hasTwoDigit = operandsTry.some((op) => op >= 10)

        if (!hasOneDigit || !hasTwoDigit) {
          console.log(
            `  [Attempt ${attempts}] Mixed digit requirement not met. Has 1-digit: ${hasOneDigit}, Has 2-digit: ${hasTwoDigit}. Retrying...`,
          )
          continue // 桁ミックスの条件を満たさない場合は再試行
        }

        // 「かんたん」難易度の場合、2桁の数字が全体に占める割合をチェック
        if (difficulty === "easy") {
          const twoDigitCount = operandsTry.filter((op) => op >= 10).length
          const twoDigitRatio = twoDigitCount / operandsTry.length

          // 2桁の数字が全体の50%を超える場合は再試行
          if (twoDigitRatio > 0.5) {
            console.log(
              `  [Attempt ${attempts}] Too many 2-digit numbers for easy difficulty. 2-digit ratio: ${twoDigitRatio}. Retrying...`,
            )
            continue
          }

          // すべて2桁の場合は絶対に再試行
          if (operandsTry.every((op) => op >= 10)) {
            console.log(`  [Attempt ${attempts}] All operands are 2-digit for easy difficulty. Retrying...`)
            continue
          }
        }
      }

      // 問題の簡単さをチェック
      if (isProblemTooSimple(operandsTry, operation, difficulty, answer, digitCount)) {
        console.log(`  [Attempt ${attempts}] Problem too simple. Retrying...`)
        continue
      }

      // 重複チェック
      if (recentProblemQuestions.includes(questionString)) {
        console.log(`  [Attempt ${attempts}] Duplicate problem detected: ${questionString}. Retrying...`)
        continue
      }

      // 問題を生成
      const problem: Problem = {
        id: `problem-${i + 1}`,
        question: questionString,
        answer: answer,
        operation: currentProblemOperation,
      }

      problems.push(problem)
      recentProblemQuestions.push(questionString)

      // 履歴サイズを制限
      if (recentProblemQuestions.length > RECENT_PROBLEMS_HISTORY_SIZE) {
        recentProblemQuestions.shift()
      }

      problemGenerated = true
      console.log(`  [Problem ${i + 1}] Generated: ${questionString} = ${answer} (attempts: ${attempts})`)
    }

    // 最大試行回数に達した場合のフォールバック
    if (!problemGenerated) {
      console.warn(`[Problem ${i + 1}] Max attempts reached. Generating fallback problem.`)
      const fallbackProblem = generateFallbackProblem(i + 1, digitCount, difficulty)
      problems.push(fallbackProblem)
    }
  }

  console.log(`[GenerateProblems] Completed. Generated ${problems.length} problems.`)
  return problems
}

function generateFallbackProblem(index: number, digitCount: DigitCount, difficulty: Difficulty): Problem {
  // フォールバック問題の生成
  let operands: number[]
  let questionString: string
  let answer: number

  if (digitCount === "mixed") {
    // 桁ミックスの場合、確実に1桁と2桁を混在させる
    if (difficulty === "easy") {
      operands = [getRandomInt(1, 9), getRandomInt(10, 15)] // 1桁 + 2桁（簡単）
    } else {
      operands = [getRandomInt(1, 9), getRandomInt(10, 20)] // 1桁 + 2桁
    }
  } else {
    // 1桁のみの場合
    if (difficulty === "easy") {
      operands = [getRandomInt(2, 5), getRandomInt(2, 5)]
    } else if (difficulty === "normal") {
      operands = [getRandomInt(2, 9), getRandomInt(2, 9)]
    } else {
      operands = [getRandomInt(6, 9), getRandomInt(6, 9)]
    }
  }

  // 足し算で生成
  questionString = operands.join(" + ")
  answer = operands.reduce((sum, op) => sum + op, 0)

  return {
    id: `fallback-problem-${index}`,
    question: questionString,
    answer: answer,
    operation: "add",
  }
}
