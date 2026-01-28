"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { ChevronUp, ChevronDown, RotateCcw } from "lucide-react"

interface Obstacle {
  x: number
  gapY: number
  passed: boolean
}

export default function FlappyBirdGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [gameStarted, setGameStarted] = useState(false)
  const [gameOver, setGameOver] = useState(false)
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)

  const birdRef = useRef({ y: 250, velocity: 0 })
  const obstaclesRef = useRef<Obstacle[]>([])
  const frameRef = useRef<number>(0)
  const itaipawaImageRef = useRef<HTMLImageElement | null>(null)

  const GRAVITY = 0.4
  const JUMP_FORCE = -7
  const DROP_FORCE = 5
  const OBSTACLE_WIDTH = 60
  const OBSTACLE_GAP = 180
  const OBSTACLE_SPEED = 3
  const BIRD_SIZE = 40

  useEffect(() => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.src = "/itaipava.jpg"
    img.onload = () => {
      itaipawaImageRef.current = img
    }
  }, [])

  const jump = useCallback(() => {
    if (!gameOver) {
      birdRef.current.velocity = JUMP_FORCE
      if (!gameStarted) setGameStarted(true)
    }
  }, [gameOver, gameStarted])

  const drop = useCallback(() => {
    if (!gameOver && gameStarted) {
      birdRef.current.velocity = DROP_FORCE
    }
  }, [gameOver, gameStarted])

  const resetGame = useCallback(() => {
    birdRef.current = { y: 250, velocity: 0 }
    obstaclesRef.current = []
    setScore(0)
    setGameOver(false)
    setGameStarted(false)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault()
        jump()
      }
      if (e.code === "ArrowDown") {
        e.preventDefault()
        drop()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [jump, drop])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animationId: number

    const gameLoop = () => {
      ctx.fillStyle = "#87CEEB"
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Draw ground
      ctx.fillStyle = "#8B4513"
      ctx.fillRect(0, canvas.height - 50, canvas.width, 50)
      ctx.fillStyle = "#228B22"
      ctx.fillRect(0, canvas.height - 50, canvas.width, 10)

      // Draw clouds
      ctx.fillStyle = "rgba(255,255,255,0.8)"
      ctx.beginPath()
      ctx.arc(100, 80, 30, 0, Math.PI * 2)
      ctx.arc(130, 80, 40, 0, Math.PI * 2)
      ctx.arc(160, 80, 30, 0, Math.PI * 2)
      ctx.fill()

      ctx.beginPath()
      ctx.arc(300, 120, 25, 0, Math.PI * 2)
      ctx.arc(325, 120, 35, 0, Math.PI * 2)
      ctx.arc(350, 120, 25, 0, Math.PI * 2)
      ctx.fill()

      if (gameStarted && !gameOver) {
        // Update bird
        birdRef.current.velocity += GRAVITY
        birdRef.current.y += birdRef.current.velocity

        // Add obstacles
        if (
          obstaclesRef.current.length === 0 ||
          obstaclesRef.current[obstaclesRef.current.length - 1].x < canvas.width - 250
        ) {
          const gapY = Math.random() * (canvas.height - OBSTACLE_GAP - 150) + 75
          obstaclesRef.current.push({ x: canvas.width, gapY, passed: false })
        }

        // Update obstacles
        obstaclesRef.current = obstaclesRef.current.filter((obs) => obs.x > -OBSTACLE_WIDTH)
        obstaclesRef.current.forEach((obs) => {
          obs.x -= OBSTACLE_SPEED

          // Check collision
          const birdLeft = 50
          const birdRight = 50 + BIRD_SIZE
          const birdTop = birdRef.current.y
          const birdBottom = birdRef.current.y + BIRD_SIZE

          if (birdRight > obs.x && birdLeft < obs.x + OBSTACLE_WIDTH) {
            if (birdTop < obs.gapY || birdBottom > obs.gapY + OBSTACLE_GAP) {
              setGameOver(true)
              setHighScore((prev) => Math.max(prev, score))
            }
          }

          // Score
          if (!obs.passed && obs.x + OBSTACLE_WIDTH < 50) {
            obs.passed = true
            setScore((prev) => prev + 1)
          }
        })

        // Check boundaries
        if (birdRef.current.y < 0 || birdRef.current.y + BIRD_SIZE > canvas.height - 50) {
          setGameOver(true)
          setHighScore((prev) => Math.max(prev, score))
        }
      }

      // Draw obstacles (Itaipava cans)
      obstaclesRef.current.forEach((obs) => {
        if (itaipawaImageRef.current) {
          // Top obstacle (inverted can)
          const topHeight = obs.gapY
          for (let y = 0; y < topHeight; y += 100) {
            ctx.save()
            ctx.translate(obs.x + OBSTACLE_WIDTH / 2, y + 50)
            ctx.rotate(Math.PI)
            ctx.drawImage(
              itaipawaImageRef.current,
              -OBSTACLE_WIDTH / 2,
              -50,
              OBSTACLE_WIDTH,
              100
            )
            ctx.restore()
          }

          // Bottom obstacle
          const bottomStart = obs.gapY + OBSTACLE_GAP
          for (let y = bottomStart; y < canvas.height - 50; y += 100) {
            ctx.drawImage(
              itaipawaImageRef.current,
              obs.x,
              y,
              OBSTACLE_WIDTH,
              100
            )
          }
        } else {
          // Fallback rectangles
          ctx.fillStyle = "#DC2626"
          ctx.fillRect(obs.x, 0, OBSTACLE_WIDTH, obs.gapY)
          ctx.fillRect(obs.x, obs.gapY + OBSTACLE_GAP, OBSTACLE_WIDTH, canvas.height - obs.gapY - OBSTACLE_GAP - 50)
        }
      })

      // Draw bird
      ctx.fillStyle = "#FCD34D"
      ctx.beginPath()
      ctx.ellipse(50 + BIRD_SIZE / 2, birdRef.current.y + BIRD_SIZE / 2, BIRD_SIZE / 2, BIRD_SIZE / 2.5, 0, 0, Math.PI * 2)
      ctx.fill()

      // Bird eye
      ctx.fillStyle = "white"
      ctx.beginPath()
      ctx.arc(50 + BIRD_SIZE / 2 + 8, birdRef.current.y + BIRD_SIZE / 2 - 5, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = "black"
      ctx.beginPath()
      ctx.arc(50 + BIRD_SIZE / 2 + 10, birdRef.current.y + BIRD_SIZE / 2 - 5, 4, 0, Math.PI * 2)
      ctx.fill()

      // Bird beak
      ctx.fillStyle = "#F97316"
      ctx.beginPath()
      ctx.moveTo(50 + BIRD_SIZE, birdRef.current.y + BIRD_SIZE / 2)
      ctx.lineTo(50 + BIRD_SIZE + 15, birdRef.current.y + BIRD_SIZE / 2 + 5)
      ctx.lineTo(50 + BIRD_SIZE, birdRef.current.y + BIRD_SIZE / 2 + 10)
      ctx.fill()

      // Bird wing
      ctx.fillStyle = "#FBBF24"
      ctx.beginPath()
      ctx.ellipse(50 + BIRD_SIZE / 2 - 5, birdRef.current.y + BIRD_SIZE / 2 + 5, 10, 6, -0.3, 0, Math.PI * 2)
      ctx.fill()

      // Draw score
      ctx.fillStyle = "white"
      ctx.strokeStyle = "black"
      ctx.lineWidth = 3
      ctx.font = "bold 36px Arial"
      ctx.strokeText(`${score}`, canvas.width / 2 - 10, 50)
      ctx.fillText(`${score}`, canvas.width / 2 - 10, 50)

      animationId = requestAnimationFrame(gameLoop)
    }

    gameLoop()

    return () => cancelAnimationFrame(animationId)
  }, [gameStarted, gameOver, score])

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 to-sky-600 flex flex-col items-center justify-center p-4">
      <h1 className="text-3xl md:text-4xl font-bold text-white mb-4 drop-shadow-lg">
        Flappy Bird Itaipava
      </h1>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={400}
          height={600}
          className="rounded-xl shadow-2xl border-4 border-white"
        />

        {!gameStarted && !gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 rounded-xl">
            <p className="text-white text-2xl font-bold mb-4">Pressione para jogar!</p>
            <p className="text-white text-sm">Use os botões ou setas do teclado</p>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 rounded-xl">
            <p className="text-red-500 text-4xl font-bold mb-2">Game Over!</p>
            <p className="text-white text-xl mb-1">Pontuação: {score}</p>
            <p className="text-yellow-400 text-lg mb-4">Recorde: {highScore}</p>
            <Button
              onClick={resetGame}
              className="bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-3 rounded-full"
            >
              <RotateCcw className="mr-2 h-5 w-5" />
              Jogar Novamente
            </Button>
          </div>
        )}
      </div>

      <div className="flex gap-4 mt-6">
        <Button
          onPointerDown={jump}
          className="bg-green-500 hover:bg-green-600 text-white font-bold px-8 py-6 rounded-full shadow-lg active:scale-95 transition-transform"
        >
          <ChevronUp className="h-8 w-8" />
          <span className="sr-only">Subir</span>
        </Button>
        <Button
          onPointerDown={drop}
          className="bg-red-500 hover:bg-red-600 text-white font-bold px-8 py-6 rounded-full shadow-lg active:scale-95 transition-transform"
        >
          <ChevronDown className="h-8 w-8" />
          <span className="sr-only">Descer</span>
        </Button>
      </div>

      <p className="text-white/80 text-sm mt-4">
        Desvie das latas de Itaipava! 🍺
      </p>
    </div>
  )
}
