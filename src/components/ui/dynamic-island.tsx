"use client"
import React, { createContext, useContext, useReducer, useRef, type ReactNode, useCallback, useMemo, useEffect } from "react"
import { gsap } from "gsap"
import { useGSAP } from "@gsap/react"
import { cn } from "@/lib/utils"
import { LiquidGlassCard } from '@/components/ui/liquid-glass'

const SPRING_DURATION = 0.55
const SPRING_EASE = "elastic.out(1, 0.6)"

export type SizePresets = "empty" | "compact" | "expanded"

type Preset = {
  width: number | string
  height: number | string
  borderRadius: number
}

const DynamicIslandSizePresets: Record<SizePresets, Preset> = {
  empty: { width: 0, height: 0, borderRadius: 0 },
  compact: { width: 360, height: 64, borderRadius: 24 },
  expanded: { width: 380, height: 240, borderRadius: 32 },
}

type BlobStateType = {
  size: SizePresets
  previousSize: SizePresets | undefined
}

type BlobAction = { type: "SET_SIZE"; newSize: SizePresets }

type BlobContextType = {
  state: BlobStateType
  setSize: (size: SizePresets) => void
  presets: Record<SizePresets, Preset>
}

const BlobContext = createContext<BlobContextType | undefined>(undefined)

const blobReducer = (state: BlobStateType, action: BlobAction): BlobStateType => {
  if (action.type === "SET_SIZE") {
    return { size: action.newSize, previousSize: state.size }
  }
  return state
}

export const DynamicIslandProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(blobReducer, {
    size: "empty",
    previousSize: undefined,
  })

  const setSize = useCallback((newSize: SizePresets) => {
    dispatch({ type: "SET_SIZE", newSize })
  }, [])

  const contextValue = useMemo(() => ({ state, setSize, presets: DynamicIslandSizePresets }), [state, setSize])

  return (
    <BlobContext.Provider value={contextValue}>
      {children}
    </BlobContext.Provider>
  )
}

export const useDynamicIslandSize = () => {
  const context = useContext(BlobContext)
  if (!context) throw new Error("useDynamicIslandSize must be used within a DynamicIslandProvider")
  return context
}

export const DynamicIsland = ({ children, className, ...props }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) => {
  const { state, presets } = useDynamicIslandSize()
  const isEmpty = state.size === "empty"
  const currentPreset = presets[state.size]
  const pillRef = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    if (!pillRef.current) return
    if (isEmpty) {
      gsap.to(pillRef.current, {
        width: 0, height: 0, borderRadius: 0, opacity: 0, scale: 0.8,
        duration: 0.3, ease: "power2.inOut",
      })
    } else {
      gsap.to(pillRef.current, {
        width: currentPreset.width,
        height: currentPreset.height,
        borderRadius: currentPreset.borderRadius,
        opacity: 1,
        scale: 1,
        duration: SPRING_DURATION,
        ease: SPRING_EASE,
      })
    }
  }, { dependencies: [state.size, isEmpty, currentPreset.width, currentPreset.height, currentPreset.borderRadius] })

  return (
    <div className={cn(
      "z-[99999] flex w-screen justify-center items-start pointer-events-none bg-transparent pt-[14px] md:pt-3",
      isEmpty ? "absolute top-0 left-0 h-24" : "fixed inset-0"
    )}>
      <div
        ref={pillRef}
        {...props}
        className={cn(
          "relative overflow-hidden pointer-events-auto origin-top select-none shadow-2xl",
          "bg-zinc-900 border border-white/10 ring-1 ring-black/50",
          isEmpty && "h-[32px] w-[120px] rounded-[16px] md:h-[48px] md:w-[140px] md:rounded-[24px]",
          className
        )}
        style={{ opacity: 0, scale: '0.8', width: 0, height: 0 }}
      >
        <div className="relative z-30 h-full w-full text-white">
          {children}
        </div>
      </div>
    </div>
  )
}

export const DynamicContent = ({ children, className, show }: { children: ReactNode; className?: string; show: boolean }) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    if (show) {
      gsap.fromTo(ref.current,
        { opacity: 0, filter: "blur(4px)" },
        { opacity: 1, filter: "blur(0px)", duration: 0.3, delay: 0.1, ease: "power2.out" }
      )
    } else {
      gsap.to(ref.current, { opacity: 0, filter: "blur(4px)", duration: 0.1, ease: "power2.in" })
    }
  }, [show])

  if (!show) return null

  return (
    <div ref={ref} className={className} style={{ opacity: 0 }}>
      {children}
    </div>
  )
}