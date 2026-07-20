import { useRef, useLayoutEffect, useEffect } from "react"

export interface UseSquircleOptions {
  radius?: number
  smoothing?: number
  border?: {
    width: number
    color: string
  }
  deps?: any[]
  topOnly?: boolean
}

export function useSquircle<T extends HTMLElement = HTMLDivElement>({
  radius = 20,
  topOnly = false,
}: UseSquircleOptions = {}) {
  const ref = useRef<T | null>(null)
  const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

  useIsomorphicLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    element.style.clipPath = ""
    // Modern CSS Squircle Corner Shape Support
    element.style.cornerShape = "squircle"
    if (topOnly) {
      element.style.borderTopLeftRadius = `${radius}px`
      element.style.borderTopRightRadius = `${radius}px`
      element.style.borderBottomLeftRadius = "0px"
      element.style.borderBottomRightRadius = "0px"
    } else {
      element.style.borderRadius = `${radius}px`
    }
  }, [radius, topOnly])

  return ref
}

export function generateSquirclePath(
  width: number,
  height: number,
  radius: number = 20,
  smoothing: number = 0.6,
  inset: number = 0,
  topOnly: boolean = false
): string {
  const r = Math.min(radius, Math.min(width, height) / 2)
  return `M 0,${r} Q 0,0 ${r},0 L ${width - r},0 Q ${width},0 ${width},${r} L ${width},${height - r} Q ${width},${height} ${width - r},${height} L ${r},${height} Q 0,${height} 0,${height - r} Z`
}
