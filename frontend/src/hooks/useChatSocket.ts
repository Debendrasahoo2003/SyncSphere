'use client'
import { useEffect, useRef, useCallback } from 'react'
import { WSMessage } from '@/types'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000'

interface UseChatSocketOptions {
  roomType: 'channel' | 'dm'
  roomId: string
  onMessage: (msg: WSMessage) => void
}

export function useChatSocket({ roomType, roomId, onMessage }: UseChatSocketOptions) {
  const ws = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>()

  const connect = useCallback(() => {
    const token = localStorage.getItem('access_token')
    if (!token || !roomId) return

    ws.current = new WebSocket(`${WS_URL}/ws/chat/${roomType}/${roomId}/?token=${token}`)

    ws.current.onmessage = (e) => {
      try {
        onMessage(JSON.parse(e.data))
      } catch {}
    }

    ws.current.onclose = (e) => {
      // Don't reconnect if closed cleanly or no token
      if (e.code === 1000) return
      reconnectTimer.current = setTimeout(connect, 5000)
    }
  }, [roomType, roomId, onMessage])

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(reconnectTimer.current)
      ws.current?.close()
    }
  }, [connect])

  const send = useCallback((data: object) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(data))
    }
  }, [])

  const sendMessage = useCallback((content: string) => send({ type: 'message', content }), [send])
  const sendTyping = useCallback((is_typing: boolean) => send({ type: 'typing', is_typing }), [send])
  const sendRead = useCallback((message_id: string) => send({ type: 'read', message_id }), [send])

  return { sendMessage, sendTyping, sendRead }
}
