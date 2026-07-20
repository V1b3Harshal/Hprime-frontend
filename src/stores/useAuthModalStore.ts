import { create } from 'zustand'

interface AuthModalState {
  isOpen: boolean
  title?: string
  description?: string
  openModal: (options?: { title?: string; description?: string }) => void
  closeModal: () => void
}

export const useAuthModalStore = create<AuthModalState>((set) => ({
  isOpen: false,
  title: 'Sign in to start watching',
  description: 'Connect with 1-click social login to access high-quality streams and custom watchlists.',
  openModal: (options) =>
    set({
      isOpen: true,
      title: options?.title ?? 'Sign in to start watching',
      description:
        options?.description ??
        'Connect with 1-click social login to access high-quality streams and custom watchlists.',
    }),
  closeModal: () => set({ isOpen: false }),
}))
