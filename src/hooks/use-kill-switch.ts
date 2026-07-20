import { useContext } from 'react'
import { KillSwitchContext } from '@/components/kill-switch-provider'

export function useKillSwitch() {
  const context = useContext(KillSwitchContext)
  if (context === undefined) {
    return {
      isBanned: () => false,
      getProviderStatus: () => ({ isDisabled: false, message: undefined }),
    }
  }
  return context
}
