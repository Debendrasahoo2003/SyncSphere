'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Phone, Video } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { ChatWindow } from '@/components/chat/ChatWindow'
import { Avatar } from '@/components/ui/Avatar'
import { DirectConversation, User } from '@/types'
import { useAuthStore } from '@/store/authStore'
import api from '@/lib/api'
import toast from 'react-hot-toast'

export default function DMConversationPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuthStore()
  const [conv, setConv] = useState<DirectConversation | null>(null)
  const [calling, setCalling] = useState<'voice' | 'video' | null>(null)

  useEffect(() => {
    api.get('/messaging/dm/').then(({ data }) => {
      const list = data.results ?? data
      setConv(list.find((c: DirectConversation) => c.id === id) || null)
    })
  }, [id])

  const otherUser = conv?.participants.find(p => p.id !== user?.id)

  const startCall = (type: 'voice' | 'video') => {
    setCalling(type)
    toast(`Starting ${type} call with ${otherUser?.full_name}...`, { icon: type === 'video' ? '📹' : '📞' })
    // In production: integrate WebRTC or Daily.co/Agora here
    setTimeout(() => setCalling(null), 3000)
  }

  return (
    <AppShell>
      <div className="flex flex-col h-full">
        {/* DM Header with call buttons */}
        {otherUser && (
          <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <Avatar src={otherUser.avatar} name={otherUser.full_name} online={otherUser.is_online} />
              <div>
                <p className="font-semibold text-sm">{otherUser.full_name}</p>
                <p className="text-xs text-slate-400">{otherUser.is_online ? '🟢 Online' : '⚫ Offline'}</p>
              </div>
            </div>

            {/* Voice & Video call buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => startCall('voice')}
                disabled={calling !== null}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 text-green-600 dark:text-green-400 text-sm font-medium transition-colors disabled:opacity-50"
              >
                <Phone size={16} />
                <span className="hidden sm:inline">Voice</span>
              </button>
              <button
                onClick={() => startCall('video')}
                disabled={calling !== null}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-sm font-medium transition-colors disabled:opacity-50"
              >
                <Video size={16} />
                <span className="hidden sm:inline">Video</span>
              </button>
            </div>
          </div>
        )}

        {/* Chat — messages are fetched from DB so previous chats always show */}
        <div className="flex-1 min-h-0">
          <ChatWindow
            roomType="dm"
            roomId={id}
            title={otherUser?.full_name || 'Direct Message'}
            hideHeader={true}
          />
        </div>
      </div>
    </AppShell>
  )
}
