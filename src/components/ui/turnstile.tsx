"use client"

import { Turnstile as ReactTurnstile, TurnstileProps as ReactTurnstileProps, TurnstileInstance } from '@marsidev/react-turnstile'
import { forwardRef, useRef, useImperativeHandle, useState } from 'react'

interface TurnstileProps extends Partial<ReactTurnstileProps> {
    onSuccess: (token: string) => void
    onError?: (error: string) => void
    onExpire?: () => void
}

export type { TurnstileInstance }

export const Turnstile = forwardRef<TurnstileInstance, TurnstileProps>(({ onSuccess, onError, onExpire, ...props }, ref) => {
    // Auto-detect localhost/development to use official dummy site key to avoid domain restriction issues
    const isLocalhost = typeof window !== 'undefined' && 
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    
    const siteKey = isLocalhost 
        ? '1x00000000000000000000AA' 
        : (process.env.NEXT_PUBLIC_CF_TURNSTILE_SITE_KEY || '1x00000000000000000000AA')

    const localRef = useRef<TurnstileInstance>(null)
    const [renderKey, setRenderKey] = useState(0)
    const [errorCount, setErrorCount] = useState(0)

    useImperativeHandle(ref, () => ({
        reset: () => {
            setErrorCount(0)
            try {
                if (localRef.current) {
                    localRef.current.reset()
                } else {
                    setRenderKey(prev => prev + 1)
                }
            } catch (err) {
                setRenderKey(prev => prev + 1)
            }
        },
        render: () => {
            if (localRef.current?.render) {
                return localRef.current.render()
            }
            return ''
        },
        execute: () => {
            localRef.current?.execute?.()
        },
        remove: () => {
            localRef.current?.remove?.()
        },
        getResponse: () => {
            return localRef.current?.getResponse?.() || ''
        },
        getResponsePromise: async (timeout?: number, retry?: number) => {
            if (localRef.current?.getResponsePromise) {
                return localRef.current.getResponsePromise(timeout, retry)
            }
            return ''
        },
        isExpired: () => {
            return localRef.current?.isExpired?.() || false
        }
    }))

    if (!siteKey) {
        if (process.env.NODE_ENV === 'development') {
            return <div className="p-3 border text-xs text-red-500 rounded bg-red-500/10 border-red-500/20">Turnstile Site Key missing</div>
        }
        return null
    }

    const handleError = () => {
        // Increment error count
        setErrorCount(prev => {
            const next = prev + 1
            if (next < 3) {
                // Try to automatically remount/reset up to 2 times after 1.5s delay
                setTimeout(() => {
                    setRenderKey(k => k + 1)
                }, 1500)
            }
            return next
        })

        if (onError) {
            onError("Verification failed. Please try again.")
        }
    }

    const handleExpire = () => {
        // Automatically reset so they get a fresh challenge instead of an expired one
        setErrorCount(0)
        setRenderKey(prev => prev + 1)
        if (onExpire) {
            onExpire()
        } else if (onError) {
            onError("Verification expired. Please verify again.")
        }
    }

    if (errorCount >= 3) {
        return (
            <div className="w-full flex flex-col items-center justify-center p-4 border text-xs text-red-400 rounded-[4px] bg-[#141414] border-red-500/30 gap-3 min-h-[75px] backdrop-blur-md">
                <span className="text-center font-medium text-red-200">Security check failed to load.</span>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            setErrorCount(0)
                            setRenderKey(prev => prev + 1)
                        }}
                        className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-[4px] font-medium transition-colors cursor-pointer text-xs border border-neutral-700"
                    >
                        Try Again
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            window.location.reload()
                        }}
                        className="px-3 py-1.5 bg-[#e50914] hover:bg-[#c11119] text-white rounded-[4px] font-medium transition-colors cursor-pointer text-xs"
                    >
                        Reload Page
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="w-full h-[65px] flex items-center justify-center overflow-hidden">
            <ReactTurnstile
                key={renderKey}
                ref={localRef}
                siteKey={siteKey}
                onSuccess={(token) => {
                    setErrorCount(0)
                    onSuccess(token)
                }}
                onError={handleError}
                onExpire={handleExpire}
                options={{
                    theme: 'dark',
                    size: 'flexible'
                }}
                {...props}
            />
        </div>
    )
})

Turnstile.displayName = 'Turnstile'


