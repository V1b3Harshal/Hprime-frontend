import { useState, useCallback, useRef } from "react"
import { sileo } from "@/lib/custom-toast"

export interface ImageUploadOptions {
  maxSizeMB?: number
  maxWidth?: number
  maxHeight?: number
  quality?: number
  allowedTypes?: string[]
}

export interface ImageUploadState {
  preview: string | null
  file: File | null
  isCompressing: boolean
  isUploading: boolean
  progress: number
  error: string | null
}

const DEFAULT_OPTIONS: ImageUploadOptions = {
  maxSizeMB: 5,
  maxWidth: 1024,
  maxHeight: 1024,
  quality: 0.85,
  allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
}

export function useImageUpload(options: ImageUploadOptions = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  const [state, setState] = useState<ImageUploadState>({
    preview: null,
    file: null,
    isCompressing: false,
    isUploading: false,
    progress: 0,
    error: null
  })

  const abortControllerRef = useRef<AbortController | null>(null)

  const validateFile = useCallback((file: File): string | null => {
    if (!opts.allowedTypes?.includes(file.type)) {
      return `Invalid file type. Allowed: ${opts.allowedTypes?.map(t => t.replace('image/', '').toUpperCase()).join(', ')}`
    }
    if (opts.maxSizeMB && file.size > opts.maxSizeMB * 1024 * 1024) {
      return `File too large (max ${opts.maxSizeMB}MB)`
    }
    return null
  }, [opts.allowedTypes, opts.maxSizeMB])

  const compressImage = useCallback((file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          let { width, height } = img
          const maxW = opts.maxWidth || 1024
          const maxH = opts.maxHeight || 1024

          if (width > maxW || height > maxH) {
            const ratio = Math.min(maxW / width, maxH / height)
            width = Math.round(width * ratio)
            height = Math.round(height * ratio)
          }

          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            reject(new Error('Canvas not supported'))
            return
          }

          ctx.fillStyle = '#000000'
          ctx.fillRect(0, 0, width, height)
          ctx.drawImage(img, 0, 0, width, height)

          const quality = opts.quality || 0.85
          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob)
              else reject(new Error('Compression failed'))
            },
            'image/jpeg',
            quality
          )
        }
        img.onerror = () => reject(new Error('Failed to load image'))
        img.src = e.target?.result as string
      }
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsDataURL(file)
    })
  }, [opts.maxWidth, opts.maxHeight, opts.quality])

  const selectFile = useCallback(async (file: File) => {
    if (state.preview) URL.revokeObjectURL(state.preview)
    abortControllerRef.current?.abort()

    const validationError = validateFile(file)
    if (validationError) {
      setState(prev => ({ ...prev, error: validationError }))
      sileo.error({ title: "Invalid Image", description: validationError })
      return
    }

    setState({
      preview: URL.createObjectURL(file),
      file,
      isCompressing: true,
      isUploading: false,
      progress: 0,
      error: null
    })

    try {
      const compressedBlob = await compressImage(file)
      const compressedFile = new File([compressedBlob], file.name.replace(/\.[^/.]+$/, '.jpg'), {
        type: 'image/jpeg'
      })

      setState(prev => ({
        ...prev,
        file: compressedFile,
        isCompressing: false
      }))
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image processing failed'
      setState(prev => ({ ...prev, isCompressing: false, error: msg }))
      sileo.error({ title: "Processing Failed", description: msg })
    }
  }, [validateFile, compressImage, state.preview])

  const upload = useCallback(async (
    uploadFn: (file: File, signal: AbortSignal, onProgress?: (p: number) => void) => Promise<string>
  ): Promise<string | null> => {
    if (!state.file || state.isUploading) return null

    abortControllerRef.current = new AbortController()
    setState(prev => ({ ...prev, isUploading: true, progress: 0, error: null }))

    try {
      const url = await uploadFn(
        state.file,
        abortControllerRef.current.signal,
        (progress) => setState(prev => ({ ...prev, progress }))
      )

      setState(prev => ({ ...prev, isUploading: false, progress: 100 }))
      return url
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed'
      setState(prev => ({ ...prev, isUploading: false, error: msg }))
      sileo.error({ title: "Upload Failed", description: msg })
      return null
    }
  }, [state.file, state.isUploading])

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort()
    if (state.preview) URL.revokeObjectURL(state.preview)
    setState({
      preview: null,
      file: null,
      isCompressing: false,
      isUploading: false,
      progress: 0,
      error: null
    })
  }, [state.preview])

  const reset = useCallback(() => {
    cancel()
  }, [cancel])

  return {
    ...state,
    selectFile,
    upload,
    cancel,
    reset,
    hasFile: !!state.file && !state.isCompressing
  }
}
