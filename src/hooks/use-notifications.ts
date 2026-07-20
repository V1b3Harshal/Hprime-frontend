import { useEffect, useState } from "react"
import { messaging, requestNotificationPermission } from "@/lib/firebase-config"
import { onMessage } from "firebase/messaging"
import { api } from "@/lib/api"
import { useAuth } from "@/components/auth-provider"
import { notificationEmitter, type NotificationType } from "@/lib/notification-store"

export function useNotifications() {
  const { user } = useAuth()
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return

    const setupNotifications = async () => {
      if (Notification.permission === 'granted') {
        const fcmToken = await requestNotificationPermission()
        if (fcmToken) {
          setToken(fcmToken)
          try {
            await api.post("/v1/notifications/register", {
              token: fcmToken,
              userId: user.id,
              platform: 'web',
              topic: 'all_users'
            })
          } catch (error) {
            console.error("Failed to register FCM token", error)
          }
        }
      }
    }

    setupNotifications()

    const setupRealtimeNotifications = async () => {
      const { supabase } = await import("@/lib/supabase")
      const channel = supabase.channel('global-notifications')
      channel.on('broadcast', { event: 'admin-broadcast' }, (payload) => {
        const data = payload.payload;
        if (data.topic === 'single' && data.userId !== user.id) return;
        const id = data.id || Math.random().toString(36).substring(2, 9)
        notificationEmitter.emit(id, data.title || "HPRIME ALERT", data.body || "", data.type || "info")
      }).subscribe()
      
      return () => {
        supabase.removeChannel(channel)
      }
    }
    
    const cleanupPromise = setupRealtimeNotifications()

    let unsubscribeFcm: (() => void) | undefined
    if (messaging) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      unsubscribeFcm = onMessage(messaging, (payload: any) => {
        const id = payload.messageId || Math.random().toString(36).substring(2, 9)
        const title = payload.notification?.title || "HPRIME ALERT"
        const body = payload.notification?.body || ""
        const type = payload.data?.type;
        const validTypes: NotificationType[] = ["info", "update", "error", "warning", "celebration", "promotion", "other", "announcement", "personal"];
        const validatedType = validTypes.includes(type as NotificationType) ? (type as NotificationType) : "info";
        notificationEmitter.emit(id, title, body, validatedType)
      })
    }
    
    return () => {
      if (unsubscribeFcm) unsubscribeFcm()
      cleanupPromise.then(cleanup => cleanup && cleanup())
    }
  }, [user])

  return { token }
}
