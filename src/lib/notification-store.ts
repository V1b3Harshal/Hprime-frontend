/**
 * Shared notification pub/sub store.
 * 
 * Guaranteed singleton using globalThis to avoid duplication in HMR.
 */

export type NotificationType =
    | "info"
    | "update"
    | "error"
    | "warning"
    | "celebration"
    | "promotion"
    | "other"
    | "announcement"
    | "personal"

export interface NotificationPayload {
    id: string
    title: string
    body: string
    type: NotificationType
}

// ─── Emitter Definition ──────────────────────────────────────────────────────
class NotificationStore {
    private listeners = new Set<(payload: NotificationPayload) => void>()
    private panelListeners = new Set<(id?: string, payload?: NotificationPayload) => void>()

    // Notification Emitter with polymorphic overload signatures
    emit(title: string, body: string, type?: NotificationType): void;
    emit(id: string, title: string, body: string, type?: NotificationType): void;
    emit(idOrTitle: string, titleOrBody: string, bodyOrType?: string, type?: NotificationType) {
        let id: string
        let title: string
        let body: string
        let finalType: NotificationType

        const validTypes = ["info", "update", "error", "warning", "celebration", "promotion", "other", "announcement", "personal"]
        const isThirdArgType = bodyOrType && validTypes.includes(bodyOrType)

        if (type !== undefined || isThirdArgType || bodyOrType === undefined) {
            // Called as: emit(title, body, type)
            id = Math.random().toString(36).substring(2, 9)
            title = idOrTitle
            body = titleOrBody
            finalType = (bodyOrType as NotificationType) || "info"
        } else {
            // Called as: emit(id, title, body, type)
            id = idOrTitle
            title = titleOrBody
            body = bodyOrType
            finalType = type || "info"
        }

        console.log("[NotificationStore] Emitting:", { id, title, body, type: finalType })
        const payload: NotificationPayload = { id, title, body, type: finalType }
        this.listeners.forEach((l) => l(payload))
    }

    subscribe(listener: (payload: NotificationPayload) => void) {
        this.listeners.add(listener)
        return () => { this.listeners.delete(listener) }
    }

    // Panel Events
    openPanel(id?: string, payload?: NotificationPayload) {
        console.log("[NotificationStore] Opening panel for ID:", id, "Payload:", payload)
        this.panelListeners.forEach((l) => l(id, payload))
    }

    subscribePanel(listener: (id?: string, payload?: NotificationPayload) => void) {
        this.panelListeners.add(listener)
        return () => { this.panelListeners.delete(listener) }
    }
}

// ─── Singleton Management ────────────────────────────────────────────────────
const globalForStore = globalThis as unknown as {
    hprimeNotificationStore: NotificationStore
}

export const store = globalForStore.hprimeNotificationStore || new NotificationStore()
globalForStore.hprimeNotificationStore = store

export const notificationEmitter = {
    emit: (idOrTitle: string, titleOrBody: string, bodyOrType?: string, type?: NotificationType) => 
        store.emit(idOrTitle, titleOrBody, bodyOrType as string, type),
    subscribe: (l: (p: NotificationPayload) => void) => store.subscribe(l),
}

export const panelEvents = {
    open: (id?: string, payload?: NotificationPayload) => store.openPanel(id, payload),
    subscribe: (l: (id?: string, payload?: NotificationPayload) => void) => store.subscribePanel(l),
}
