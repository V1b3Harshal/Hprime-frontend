export function useRouter() {
  return {
    push: (url: string) => { 
      const target = url === '/login' ? '/' : url
      window.location.href = target 
    },
    replace: (url: string) => { 
      const target = url === '/login' ? '/' : url
      window.location.replace(target) 
    },
    refresh: () => { window.location.reload() },
    back: () => { window.history.back() },
    forward: () => { window.history.forward() },
  }
}

export function usePathname() {
  return typeof window !== 'undefined' ? window.location.pathname : '/'
}

export function useSearchParams() {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
  return params
}
