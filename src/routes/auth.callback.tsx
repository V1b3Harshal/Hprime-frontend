import { useEffect } from 'react'
import { createRoute } from '@tanstack/react-router'
import { rootRoute } from './__root'
import { supabase } from '../lib/supabase'

export const authCallbackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/auth/callback',
  component: AuthCallbackComponent,
})

function AuthCallbackComponent() {
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session || event === 'SIGNED_IN') {
        window.location.href = '/'
      }
    })

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        window.location.href = '/'
      }
    })

    // Safety timeout in case no session exists
    const timer = setTimeout(() => {
      window.location.href = '/'
    }, 2500)

    return () => {
      subscription.unsubscribe()
      clearTimeout(timer)
    }
  }, [])

  return (
    <div className="flex min-h-screen items-center justify-center bg-black text-white">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#E50914] border-t-transparent"></div>
        <p className="text-sm text-white/60">Completing sign in...</p>
      </div>
    </div>
  )
}
