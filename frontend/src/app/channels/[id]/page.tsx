'use client'
import { useParams } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { ChatWindow } from '@/components/chat/ChatWindow'
import { useAppStore } from '@/store/appStore'
import { Hash } from 'lucide-react'

export default function ChannelPage() {
  const { id } = useParams<{ id: string }>()
  const { activeChannel } = useAppStore()

  return (
    <AppShell>
      <ChatWindow
        roomType="channel"
        roomId={id}
        title={activeChannel ? `#${activeChannel.name}` : 'Channel'}
      />
    </AppShell>
  )
}
