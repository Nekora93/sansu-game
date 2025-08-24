"use client"

import { useState, useMemo, useCallback, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Circle, Check, Download } from "lucide-react"

import {
  generateProblems,
  type Operation,
  type NumValues,
  type DigitCount,
  type Difficulty,
  type Problem,
} from "@/lib/game-logic"

// PWAインストールボタンコンポーネント
function PWAInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [showInstallButton, setShowInstallButton] = useState(false)

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowInstallButton(true)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    }
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return

    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice

    if (outcome === "accepted") {
      console.log("PWA installed")
    }

    setDeferredPrompt(null)
    setShowInstallButton(false)
  }

  if (!showInstallButton) return null

  return (
    <Button onClick={handleInstallClick} className="w-full mb-4 bg-green-600 hover:bg-green-700" variant="default">
      <Download className="w-4 h-4 mr-2" />
      アプリをインストール
    </Button>
  )
}

// 時間表示を「X分Y秒」形式にフォーマットするヘルパー関数
function formatTimeDisplay(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}ふん${seconds}びょう`
}

// Placeholder for a simple character display
function CharacterDisplay() {
  // 花びらの位置を計算するヘルパー関数
  const getPetalPositions = (
    centerX: number,
    centerY: number,
    radius: number,
    numPetals: number,
    petalSize: number,
  ) => {
    const positions = []
    for (let i = 0; i < numPetals; i++) {
      const angle = ((Math.PI * 2) / numPetals) * i - Math.PI / 2 // -PI/2 で上から開始
      const x = centerX + radius * Math.cos(angle)
      const y = centerY + radius * Math.sin(angle)
      positions.push({ x, y })
    }
    return positions
  }

  const petalSize = 6 // 花びらの丸のサイズ
  const centerRadius = 8 // 中央の丸のサイズ
  // 花びらが中央の丸に接するように距離を調整
  const petalOrbitRadius = centerRadius + petalSize // これで花びらの内側が中央の丸の外側に接する

  const flower1Petals = getPetalPositions(30, 45, petalOrbitRadius, 7, petalSize)
  const flower2Petals = getPetalPositions(90, 45, petalOrbitRadius, 7, petalSize)
  const flower3Petals = getPetalPositions(150, 45, petalOrbitRadius, 7, petalSize)

  // Base64エンコードされた、黄色い丸の周りに別の色の丸が7つ並んだお花を3つ並べたSVG画像データ
  const animatedFlowerSvg = `
    <svg width="180" height="100" viewBox="0 0 180 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Flower 1 (Left) - Pink Petals -->
      <circle cx="30" cy="45" r="${centerRadius}" fill="#FFD700"/> <!-- Yellow Center -->
      ${flower1Petals.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${petalSize}" fill="#FF69B4"/>`).join("")}
      <rect x="28" y="53" width="4" height="30" fill="#32CD32"/> <!-- Green Stem -->
      <path d="M32 63 Q38 58 40 68 Q35 73 32 68 Z" fill="#32CD32"/> <!-- Leaf -->

      <!-- Flower 2 (Center) - Sky Blue Petals -->
      <circle cx="90" cy="45" r="${centerRadius}" fill="#FFD700"/> <!-- Yellow Center -->
      ${flower2Petals.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${petalSize}" fill="#87CEEB"/>`).join("")}
      <rect x="88" y="53" width="4" height="30" fill="#32CD32"/> <!-- Green Stem -->
      <path d="M92 63 Q98 58 100 68 Q95 73 92 68 Z" fill="#32CD32"/> <!-- Leaf -->

      <!-- Flower 3 (Right) - Orange Petals -->
      <circle cx="150" cy="45" r="${centerRadius}" fill="#FFD700"/> <!-- Yellow Center -->
      ${flower3Petals.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${petalSize}" fill="#FFA500"/>`).join("")}
      <rect x="148" y="53" width="4" height="30" fill="#32CD32"/> <!-- Green Stem -->
      <path d="M152 63 Q158 58 160 68 Q155 73 152 68 Z" fill="#32CD32"/> <!-- Leaf -->
    </svg>
  `

  const base64Image = `data:image/svg+xml;base64,${btoa(animatedFlowerSvg)}`

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-gray-100 rounded-lg border border-gray-200 dark:bg-gray-800 dark:border-gray-700">
      <img
        src={base64Image || "/placeholder.svg"}
        alt="かわいいお花"
        width={180} // 幅を明示的に指定 (3つ並べるため広めに)
        height={100} // 高さを明示的に指定
        className="mb-2 animate-float-subtle" // アニメーションクラスを適用
      />
      {/* 「キャラクターがあなたをまっています！」のテキストは削除済み */}
    </div>
  )
}

export default function ArithmeticGame() {
  const [gameStarted, setGameStarted] = useState(false)
  const [gameFinished, setGameFinished] = useState(false)

  // Game Settings
  const [operation, setOperation] = useState<Operation>("add")
  const [numValues, setNumValues] = useState<NumValues>(2)
  const [digitCount, setDigitCount] = useState<DigitCount>("1-digit")
  const [numQuestions, setNumQuestions] = useState<number>(20)
  const [difficulty, setDifficulty] = useState<Difficulty>("easy")

  // Game State
  const [problems, setProblems] = useState<Problem[]>([])
  const [currentProblemIndex, setCurrentProblemIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState<string>("")
  const [startTime, setStartTime] = useState<number | null>(null)
  const [endTime, setEndTime] = useState<number | null>(null)
  const [totalAccumulatedPoints, setTotalAccumulatedPoints] = useState(0)
  const [feedbackType, setFeedbackType] = useState<"correct" | "incorrect" | null>(null)

  const correctAudioRef = useRef<HTMLAudioElement>(null)
  const incorrectAudioRef = useRef<HTMLAudioElement>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    // Load total points from localStorage on component mount
    const storedPoints = localStorage.getItem("totalArithmeticPoints")
    if (storedPoints) {
      setTotalAccumulatedPoints(Number.parseInt(storedPoints, 10))
    }
  }, [])

  const playSound = useCallback((type: "correct" | "incorrect") => {
    // AudioContext を lazily 作成
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
    const ctx = audioCtxRef.current
    if (!ctx) return

    // ユーザー操作後か確認して再開
    if (ctx.state === "suspended") {
      ctx.resume().catch(console.warn)
    }

    if (type === "correct") {
      // ピンポン！のような2音を生成
      const now = ctx.currentTime

      // 1つ目の音
      const osc1 = ctx.createOscillator()
      const gain1 = ctx.createGain()
      osc1.type = "sine"
      osc1.frequency.value = 600 // 1つ目の音の周波数
      gain1.gain.setValueAtTime(0.2, now)
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.1) // 短くフェードアウト
      osc1.connect(gain1).connect(ctx.destination)
      osc1.start(now)
      osc1.stop(now + 0.11)

      // 2つ目の音 (少し高め)
      const osc2 = ctx.createOscillator()
      const gain2 = ctx.createGain()
      osc2.type = "sine"
      osc2.frequency.value = 800 // 2つ目の音の周波数
      gain2.gain.setValueAtTime(0.2, now + 0.1) // 1つ目の音の後に開始
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.2) // 短くフェードアウト
      osc2.connect(gain2).connect(ctx.destination)
      osc2.start(now + 0.1)
      osc2.stop(now + 0.21)
    } else {
      // 不正解の音はそのまま
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 220 // 低い音
      gain.gain.setValueAtTime(0.2, ctx.currentTime)
      osc.connect(gain).connect(ctx.destination)
      osc.start()
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2)
      osc.stop(ctx.currentTime + 0.21)
    }
  }, [])

  const handleStartGame = () => {
    console.log("[Game Start] handleStartGame called.")
    // ゲーム開始時にオーディオコンテキストをアンロックする試み

    const generatedProblems = generateProblems({
      operation,
      numValues,
      digitCount,
      numQuestions,
      difficulty,
    })
    setProblems(generatedProblems)
    setCurrentProblemIndex(0)
    setUserAnswer("")
    setStartTime(performance.now())
    setEndTime(null)
    setGameFinished(false)
    setGameStarted(true)
    setFeedbackType(null) // Reset feedback
  }

  // テスト用のボタンハンドラー
  const handleTestFinishGame = () => {
    setGameStarted(false)
    setGameFinished(true)
    setStartTime(performance.now() - 5000) // 5秒経過したと仮定
    setEndTime(performance.now())
    setNumQuestions(20) // getPerformanceMessageとgetPointsのために設定
    setTotalAccumulatedPoints(12345) // テスト用のポイント
    setProblems(
      generateProblems({
        // ダミーの問題を生成
        operation: "add",
        numValues: 2,
        digitCount: "1-digit",
        numQuestions: 20,
        difficulty: "easy",
      }),
    )
    setCurrentProblemIndex(19) // 最後の問題まで進んだと仮定
  }

  const currentProblem = useMemo(() => problems[currentProblemIndex], [problems, currentProblemIndex])

  const handleNumberClick = (num: number) => {
    console.log(`[Number Click] Clicked: ${num}. Current answer: ${userAnswer}.`)
    setFeedbackType(null) // Clear previous feedback when typing new number
    setUserAnswer((prev) => {
      const newAnswer = prev + num
      const parsedNewAnswer = Number.parseInt(newAnswer, 10)
      const correctAnswer = currentProblem?.answer

      if (currentProblem) {
        if (!Number.isNaN(parsedNewAnswer) && parsedNewAnswer === correctAnswer) {
          console.log("[Number Click] Correct answer detected.")
          setFeedbackType("correct")
          playSound("correct")
          setTimeout(() => {
            setUserAnswer("") // Clear input for next question
            setFeedbackType(null) // Hide feedback
            if (currentProblemIndex < problems.length - 1) {
              setCurrentProblemIndex((prevIndex) => prevIndex + 1)
            } else {
              // Game finished
              setEndTime(performance.now())
              setGameFinished(true)
              setGameStarted(false)

              // Calculate and save total points
              const newPoints = getPoints()
              setTotalAccumulatedPoints((prevTotal) => {
                const updatedTotal = prevTotal + newPoints
                localStorage.setItem("totalArithmeticPoints", updatedTotal.toString())
                return updatedTotal
              })
            }
          }, 500) // 500ms delay for feedback
        } else if (
          String(newAnswer).length >= String(correctAnswer).length &&
          !Number.isNaN(parsedNewAnswer) &&
          parsedNewAnswer !== correctAnswer
        ) {
          console.log("[Number Click] Incorrect answer detected.")
          // Incorrect answer (and user has typed enough digits to be definitively wrong)
          setFeedbackType("incorrect")
          playSound("incorrect")
          setTimeout(() => {
            setFeedbackType(null) // Hide feedback after a short delay
          }, 500) // 500ms delay for feedback
        }
      }
      return newAnswer
    })
  }

  const handleClearClick = () => {
    setUserAnswer("")
    setFeedbackType(null) // Clear feedback on clear
  }

  const handleBackspaceClick = () => {
    setUserAnswer((prev) => prev.slice(0, -1))
    setFeedbackType(null) // Clear feedback on backspace
  }

  const handleGoHome = () => {
    setGameStarted(false)
    setGameFinished(false)
    setProblems([]) // Clear problems
    setCurrentProblemIndex(0) // Reset problem index
    setUserAnswer("") // Clear answer
    setStartTime(null) // Clear timers
    setEndTime(null)
    setFeedbackType(null) // Reset feedback
  }

  // totalTimeSecondsは計算用として残し、表示はformatTimeDisplayを使う
  const totalTimeSeconds = useMemo(() => {
    if (startTime && endTime) {
      return ((endTime - startTime) / 1000).toFixed(1)
    }
    return "0.0"
  }, [startTime, endTime])

  const getPerformanceMessage = useCallback(() => {
    // numQuestionsが0の場合のNaNを避ける
    if (numQuestions === 0) return "もんだいがありませんでした。"
    const timePerQuestion = Number.parseFloat(totalTimeSeconds) / numQuestions
    if (timePerQuestion < 2) return "Excellent job!"
    if (timePerQuestion < 4) return "Great job!"
    if (timePerQuestion < 7) return "Good job!"
    return "Nice try!"
  }, [totalTimeSeconds, numQuestions])

  const getPoints = useCallback(() => {
    let basePoints = numQuestions * 10
    // Removed "gradual" from this condition
    if (difficulty === "normal") basePoints *= 1.2
    if (difficulty === "hard" || difficulty === "random") basePoints *= 1.5
    if (numValues === 3) basePoints *= 1.1
    // digitCount === "2-digits" は削除されたため、"mixed" のみ考慮
    if (digitCount === "mixed") basePoints *= 1.15 // ミックスは少し高めに
    if (operation === "mixed") basePoints *= 1.1
    const timeFactor = Math.max(0.5, 1 - Number.parseFloat(totalTimeSeconds) / (numQuestions * 10))
    basePoints *= 1 + timeFactor

    return Math.floor(basePoints)
  }, [numQuestions, difficulty, numValues, digitCount, operation, totalTimeSeconds])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      {!gameStarted && !gameFinished && (
        <Card className="w-full max-w-md rounded-xl shadow-lg">
          <CardHeader>
            <CardTitle className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-500 text-center drop-shadow-lg">
              さんすうけいさん
            </CardTitle>
            {/* CardDescriptionを削除しました */}
          </CardHeader>
          <CardContent className="grid gap-6">
            <PWAInstallButton />
            <div className="text-lg font-semibold text-center">
              <span className="text-yellow-500 text-2xl">⭐️</span>ごうけいポイント:{" "}
              <span className="text-red-500">{totalAccumulatedPoints}</span>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="operation" className="font-bold">
                ・けいさんのしゅるい
              </Label>
              <RadioGroup
                value={operation}
                onValueChange={(value: Operation) => setOperation(value)}
                className="grid grid-cols-3 gap-4"
              >
                <Label
                  htmlFor="add"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="add" id="add" className="sr-only" />
                  たしざん
                </Label>
                <Label
                  htmlFor="subtract"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="subtract" id="subtract" className="sr-only" />
                  ひきざん
                </Label>
                <Label
                  htmlFor="mixed"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="mixed" id="mixed" className="sr-only" />
                  ミックス
                </Label>
              </RadioGroup>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="num-values" className="font-bold">
                ・すうじのかず
              </Label>
              <RadioGroup
                value={String(numValues)}
                onValueChange={(value: string) => setNumValues(Number.parseInt(value, 10) as NumValues)}
                className="grid grid-cols-2 gap-4"
              >
                <Label
                  htmlFor="values-2"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="2" id="values-2" className="sr-only" />
                  2つ <br /> (れい: 1 + 2)
                </Label>
                <Label
                  htmlFor="values-3"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="3" id="values-3" className="sr-only" />
                  3つ <br /> (れい: 1 + 3 + 3)
                </Label>
              </RadioGroup>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="digit-count" className="font-bold">
                ・けたすう
              </Label>
              <RadioGroup
                value={digitCount}
                onValueChange={(value: DigitCount) => setDigitCount(value)}
                className="grid grid-cols-2 gap-4" // 3列から2列に変更
              >
                {" "}
                <Label
                  htmlFor="1-digit"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="1-digit" id="1-digit" className="sr-only" />
                  1けた <br /> (1-9)
                </Label>
                {/* 2けたオプションを削除 */}
                <Label
                  htmlFor="mixed-digits"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="mixed" id="mixed-digits" className="sr-only" />
                  1けた(1-9)2けた(10-20)ミックス
                </Label>
              </RadioGroup>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="num-questions" className="font-bold">
                ・もんだいすう
              </Label>
              <Select
                value={String(numQuestions)}
                onValueChange={(value) => setNumQuestions(Number.parseInt(value, 10))}
              >
                <SelectTrigger id="num-questions">
                  <SelectValue placeholder="もんだいすうをせんたく" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="20">20もん</SelectItem>
                  <SelectItem value="30">30もん</SelectItem>
                  <SelectItem value="50">50もん</SelectItem>
                  <SelectItem value="100">100もん</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="difficulty" className="font-bold">
                ・むずかしさ
              </Label>
              <RadioGroup
                value={difficulty}
                onValueChange={(value: Difficulty) => setDifficulty(value)}
                className="grid grid-cols-3 gap-4"
              >
                <Label
                  htmlFor="easy"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="easy" id="easy" className="sr-only" />
                  かんたん
                </Label>
                <Label
                  htmlFor="normal"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="normal" id="normal" className="sr-only" />
                  ふつう
                </Label>
                <Label
                  htmlFor="hard"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="hard" id="hard" className="sr-only" />
                  むずかしい
                </Label>
                {/* Removed "すこしずつむずかしくなる" option */}
                <Label
                  htmlFor="random"
                  className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                >
                  <RadioGroupItem value="random" id="random" className="sr-only" />
                  ランダム
                </Label>
              </RadioGroup>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button className="w-full" onClick={handleStartGame}>
              スタート
            </Button>
            <Button className="w-full bg-transparent" variant="outline" onClick={handleTestFinishGame}>
              テストでけっか画面へ
            </Button>
          </CardFooter>
        </Card>
      )}
      {gameStarted && currentProblem && (
        <Card className="w-full max-w-md rounded-xl shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>
              もんだい {currentProblemIndex + 1} / {problems.length}
            </CardDescription>
            <Progress value={((currentProblemIndex + 1) / problems.length) * 100} className="w-2/3 h-2" />
          </CardHeader>
          <CardContent className="grid gap-6">
            <div className="text-center text-4xl font-bold py-8">{currentProblem.question} = ?</div>
            <div className="relative text-center text-5xl font-bold border-b-2 border-gray-300 pb-2 min-h-[60px] flex items-center justify-center">
              {userAnswer || <span className="text-gray-400">_</span>}
              {feedbackType === "correct" && (
                <Circle className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-green-500 w-24 h-24" />
              )}
              {feedbackType === "incorrect" && (
                <Check className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-red-500 w-24 h-24" />
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <Button key={num} className="h-16 text-2xl" onClick={() => handleNumberClick(num)}>
                  {num}
                </Button>
              ))}
              <Button className="h-16 text-2xl" onClick={handleClearClick}>
                C
              </Button>
              <Button className="h-16 text-2xl" onClick={() => handleNumberClick(0)}>
                0
              </Button>
              <Button className="h-16 text-2xl" onClick={handleBackspaceClick}>
                ←
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      {gameFinished && (
        <Card className="w-full max-w-md text-center rounded-xl shadow-lg">
          <CardHeader>
            <CardTitle>けっかはっぴょう！</CardTitle>
            {/* CardDescriptionを削除しました */}
          </CardHeader>
          <CardContent className="grid gap-4">
            <p className="text-2xl font-semibold">かかったじかん: {formatTimeDisplay(endTime! - startTime!)}</p>
            <p className="text-2xl font-semibold">
              かくとくポイント: <span className="text-red-500">{getPoints()}</span>
            </p>
            <CharacterDisplay />
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button className="w-full" onClick={handleStartGame}>
              もういちどあそぶ
            </Button>
            <Button className="w-full bg-transparent" variant="outline" onClick={handleGoHome}>
              ホームにもどる
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  )
}
