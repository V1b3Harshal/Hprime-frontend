import { useState, useEffect, useCallback } from "react"

interface UseRateLimitTimerReturn {
  isRateLimited: boolean
  remainingSeconds: number
  formattedTime: string
  startCooldown: (seconds: number) => void
  resetCooldown: () => void
}

export function useRateLimitTimer(key: string): UseRateLimitTimerReturn {
  const [cooldownEndTime, setCooldownEndTime] = useState<number | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(`ratelimit_${key}`)
      if (stored) {
        const end = parseInt(stored, 10)
        if (end > Date.now()) return end
        localStorage.removeItem(`ratelimit_${key}`)
      }
    }
    return null
  })
  const [remainingSeconds, setRemainingSeconds] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(`ratelimit_${key}`)
      if (stored) {
        const end = parseInt(stored, 10)
        if (end > Date.now()) return Math.ceil((end - Date.now()) / 1000)
      }
    }
    return 0
  })

  useEffect(() => {
    if (!cooldownEndTime) return

    const interval = setInterval(() => {
      const now = Date.now()
      const left = Math.ceil((cooldownEndTime - now) / 1000)

      if (left <= 0) {
        setRemainingSeconds(0)
        setCooldownEndTime(null)
        localStorage.removeItem(`ratelimit_${key}`)
        clearInterval(interval)
      } else {
        setRemainingSeconds(left)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [cooldownEndTime, key])

  const startCooldown = useCallback((seconds: number) => {
    const end = Date.now() + (seconds * 1000)
    setCooldownEndTime(end)
    setRemainingSeconds(seconds)
    localStorage.setItem(`ratelimit_${key}`, end.toString())
  }, [key])

  const resetCooldown = useCallback(() => {
    setCooldownEndTime(null)
    setRemainingSeconds(0)
    localStorage.removeItem(`ratelimit_${key}`)
  }, [key])

  const formatTime = (totalSeconds: number) => {
    if (totalSeconds <= 0) return ""

    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60

    if (hours > 0) {
      return `${hours}h ${minutes}m`
    }
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`
    }
    return `${seconds}s`
  }

  return {
    isRateLimited: remainingSeconds > 0,
    remainingSeconds,
    formattedTime: formatTime(remainingSeconds),
    startCooldown,
    resetCooldown
  }
}
