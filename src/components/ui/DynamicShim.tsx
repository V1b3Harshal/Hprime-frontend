import React from 'react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function dynamic(importFn: () => Promise<any>, _options?: any) {
  const LazyComponent = React.lazy(async () => {
    const res = await importFn()
    if (res && res.__esModule && res.default) {
      return res
    }
    if (typeof res === 'function') {
      return { default: res }
    }
    if (res && typeof res === 'object') {
      return { default: res.default || res }
    }
    return { default: res }
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function DynamicWrapper(props: any) {
    return (
      <React.Suspense fallback={null}>
        <LazyComponent {...props} />
      </React.Suspense>
    )
  }
}
