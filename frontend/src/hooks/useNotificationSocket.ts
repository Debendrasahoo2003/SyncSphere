'use client'
import { useEffect, useRef } from 'react'
import { useAppStore } from '@/store/appStore'
import { Notification } from '@/types'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000'

export function useNotificationSocket() {
  const ws = useRef<WebSocket | null>(null)
  const addNotification = useAppStore((s) => s.addNotification)
  const updateUserPresence = useAppStore((s) => s.updateUserPresence)

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (!token) return

    ws.current = new WebSocket(`${WS_URL}/ws/notifications/?token=${token}`)
    ws.current.onerror = () => ws.current?.close()

    ws.current.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (data.type === 'notification') {
          addNotification(data.notification as Notification)
        } else if (data.type === 'presence') {
          updateUserPresence(data.user_id, data.is_online)
        }
      } catch {}
    }

    return () => ws.current?.close()
  }, [addNotification, updateUserPresence])
}
