import React, { useEffect, useState, useRef } from 'react'
import { useAuthModalStore } from '../../stores/useAuthModalStore'
import { supabase } from '../../lib/supabase'
import { X, Tv, Loader2 } from 'lucide-react'

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    google?: any
  }
}

async function generateNoncePair() {
  const rawNonce = crypto.randomUUID()
  const encoder = new TextEncoder()
  const data = encoder.encode(rawNonce)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashedNonce = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
  return { rawNonce, hashedNonce }
}

export const AuthModal: React.FC = () => {
  const { isOpen, title, description, closeModal } = useAuthModalStore()
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const rawNonceRef = useRef<string | null>(null)
  const googleBtnContainerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isOpen) return

    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

    const initGis = async () => {
      const { rawNonce, hashedNonce } = await generateNoncePair()
      rawNonceRef.current = rawNonce

      const setupGis = () => {
        if (!googleClientId || !window.google?.accounts?.id) return

        try {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            callback: (response: any) => handleGoogleIdTokenResponse(response, rawNonce),
            nonce: hashedNonce,
            auto_select: false,
            use_fedcm_for_prompt: false, // Disable FedCM to prevent browser cooldown blocks on localhost
          })

          // Render official Google Sign-In button inside modal container if present
          if (googleBtnContainerRef.current) {
            googleBtnContainerRef.current.innerHTML = ''
            window.google.accounts.id.renderButton(googleBtnContainerRef.current, {
              theme: 'outline',
              size: 'large',
              type: 'standard',
              shape: 'rectangular',
              text: 'continue_with',
              logo_alignment: 'left',
              width: 360,
            })
          }
        } catch (e) {
          console.warn('GIS initialization warning:', e)
        }
      }

      if (!document.getElementById('google-gis-script')) {
        const script = document.createElement('script')
        script.id = 'google-gis-script'
        script.src = 'https://accounts.google.com/gsi/client'
        script.async = true
        script.defer = true
        script.onload = setupGis
        document.head.appendChild(script)
      } else {
        setupGis()
      }
    }

    initGis().catch(console.error)
  }, [isOpen])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleGoogleIdTokenResponse = async (response: any, rawNonce: string | null) => {
    if (!response || !response.credential) return
    setLoading(true)
    setErrorMsg(null)

    try {
      const nonceToUse = rawNonce || rawNonceRef.current || undefined

      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: response.credential,
        nonce: nonceToUse,
      })

      if (error) throw error

      if (data.session) {
        closeModal()
      }
    } catch (err) {
      console.error('Google One-Tap sign-in error:', err)
      // Fall back to standard OAuth flow if token verification fails
      fallbackOAuthLogin('google')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleClick = () => {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

    if (googleClientId && window.google?.accounts?.id) {
      // Try prompt, fallback to standard OAuth if prompt is suppressed or in cooldown
      window.google.accounts.id.prompt((notification: { isNotDisplayed: () => boolean; isSkippedValue: () => boolean }) => {
        if (notification.isNotDisplayed() || notification.isSkippedValue()) {
          fallbackOAuthLogin('google')
        }
      })
    } else {
      fallbackOAuthLogin('google')
    }
  }

  const fallbackOAuthLogin = async (provider: 'google' | 'facebook') => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const redirectUrl = `${window.location.origin}/auth/callback`
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: redirectUrl,
        },
      })
      if (error) throw error
    } catch (err) {
      console.error('OAuth error:', err)
      const msg = err instanceof Error ? err.message : 'Sign-in failed.'
      setErrorMsg(msg)
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#141414] p-6 text-white shadow-2xl">
        {/* Close Button */}
        <button
          onClick={closeModal}
          disabled={loading}
          className="absolute right-4 top-4 rounded-full bg-white/5 p-2 text-white/60 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Branding Header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E50914] text-white shadow-lg shadow-[#E50914]/30">
            <Tv className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">{title}</h2>
          <p className="mt-2 text-xs leading-relaxed text-white/60">{description}</p>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-center text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        {/* Social Provider Buttons */}
        <div className="space-y-3">
          {/* Render Google Official GIS Button Container */}
          <div className="flex w-full justify-center min-h-[44px]">
            <div ref={googleBtnContainerRef} className="w-full flex justify-center" />
          </div>

          {/* Backup Custom Google Button (if GIS hasn't rendered) */}
          <button
            onClick={handleGoogleClick}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin text-white" />
            ) : (
              <>
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.15C3.27 21.3 7.35 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.39l3.99-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.27 2.7 1.29 6.61l3.99 3.15c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                Continue with Google
              </>
            )}
          </button>

          <button
            onClick={() => fallbackOAuthLogin('facebook')}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-[#1877F2]/20 px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1877F2]/30 active:scale-[0.98] disabled:opacity-50"
          >
            <svg className="h-5 w-5 fill-[#1877F2]" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            Continue with Facebook
          </button>
        </div>

        {/* Security Note */}
        <p className="mt-6 text-center text-[10px] text-white/40">
          By continuing, you agree to our Terms of Service. No password needed.
        </p>
      </div>
    </div>
  )
}
