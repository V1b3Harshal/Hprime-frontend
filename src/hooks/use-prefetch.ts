import { useCallback } from 'react'
import { api } from '@/lib/api'

export function usePrefetch() {
  const prefetchMedia = useCallback((type: 'movie' | 'tv', id: number) => {
    if (!id) return
    const endpoints = [type === 'movie' ? `/movie/${id}` : `/tv/${id}`]
    endpoints.forEach((url) => {
      api.get(url).catch(() => {})
    })
  }, [])

  return { prefetchMedia }
}
