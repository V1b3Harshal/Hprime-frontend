import { useUserContent as useUserContentFromProvider, UserMediaItem as ProviderUserMediaItem } from "@/components/user-content-provider"

export type UserMediaItem = ProviderUserMediaItem

export function useUserContent() {
  return useUserContentFromProvider()
}
