'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { MessageSquare, Search, Users } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/Avatar'
import { useAuthStore } from '@/store/authStore'
import { useAppStore } from '@/store/appStore'
import { DirectConversation, User } from '@/types'
import api from '@/lib/api'
import { timeAgo } from '@/lib/utils'

export default function DMPage() {
  const { user } = useAuthStore()
  const { conversations, fetchConversations, onlineUsers: onlineUserIds } = useAppStore()
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [allUsers, setAllUsers] = useState<User[]>([])
  const router = useRouter()

  useEffect(() => {
    fetchConversations()
    api.get('/auth/users/search/?q=').then(({ data }) => {
      const users = (data.results ?? data) as User[]
      setAllUsers(users.filter(u => u.id !== user?.id))
    }).catch(() => {})
  }, []) // eslint-disable-line

  // Merge real-time presence into user list
  const onlineUsers = allUsers.map(u => ({ ...u, is_online: onlineUserIds.has(u.id) }))

  useEffect(() => {
    if (!search.trim()) { setSearchResults([]); return }
    const timer = setTimeout(async () => {
      const { data } = await api.get(`/auth/users/search/?q=${search}`)
      setSearchResults((data.results ?? data).filter((u: User) => u.id !== user?.id))
    }, 300)
    return () => clearTimeout(timer)
  }, [search, user?.id])

  const openDM = async (userId: string) => {
    const { data } = await api.post('/messaging/dm/get-or-create/', { user_id: userId })
    setSearch('')
    setSearchResults([])
    router.push(`/dm/${data.id}`)
  }

  const getOtherParticipant = (conv: DirectConversation) =>
    conv.participants.find(p => p.id !== user?.id)

  const onlineCount = onlineUsers.filter(u => u.is_online).length

  return (
    <AppShell>
      <div className="flex h-full">
        {/* Left panel */}
        <div className="w-72 border-r border-slate-200 dark:border-slate-700 flex flex-col bg-white dark:bg-slate-900">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <h2 className="font-bold text-lg mb-3">Messages</h2>

            {/* Online users count */}
            <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-900/20 text-sm">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-green-700 dark:text-green-400 font-medium">
                {onlineCount} online
              </span>
              <span className="text-slate-400">· {onlineUsers.length} members</span>
            </div>

            {/* Search */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Find or start a conversation"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {/* Search results dropdown */}
            {searchResults.length > 0 && (
              <div className="mt-2 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                {searchResults.map(u => (
                  <button key={u.id} onClick={() => openDM(u.id)}
                    className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-left">
                    <Avatar src={u.avatar} name={u.full_name} size="sm" online={u.is_online} />
                    <div>
                      <p className="text-sm font-medium">{u.full_name}</p>
                      <p className="text-xs text-slate-400">{u.is_online ? 'Online' : 'Offline'}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Conversations list */}
          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 && (
              <div className="text-center py-8 text-slate-400 text-sm px-4">
                Search for someone above to start a conversation
              </div>
            )}
            {conversations.map(conv => {
              const other = getOtherParticipant(conv)
              if (!other) return null
              return (
                <button key={conv.id} onClick={() => router.push(`/dm/${conv.id}`)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left border-b border-slate-100 dark:border-slate-800">
                  <Avatar src={other.avatar} name={other.full_name} online={other.is_online} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{other.full_name}</p>
                    {conv.last_message ? (
                      <p className="text-xs text-slate-400 truncate">{conv.last_message.content || '📎 File'}</p>
                    ) : (
                      <p className="text-xs text-slate-400">No messages yet</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    {conv.last_message && (
                      <span className="text-xs text-slate-400">{timeAgo(conv.last_message.created_at)}</span>
                    )}
                    {other.is_online && <span className="w-2 h-2 rounded-full bg-green-500" />}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Online users quick list */}
          {onlineUsers.filter(u => u.is_online).length > 0 && (
            <div className="p-3 border-t border-slate-200 dark:border-slate-700">
              <p className="text-xs font-medium text-slate-500 mb-2 flex items-center gap-1">
                <Users size={12} /> Online now
              </p>
              <div className="flex flex-wrap gap-2">
                {onlineUsers.filter(u => u.is_online).slice(0, 8).map(u => (
                  <button key={u.id} onClick={() => openDM(u.id)} title={u.full_name}>
                    <Avatar src={u.avatar} name={u.full_name} size="sm" online={true} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Empty state */}
        <div className="flex-1 flex items-center justify-center text-slate-400">
          <div className="text-center">
            <MessageSquare size={48} className="mx-auto mb-4 opacity-30" />
            <p className="font-medium">Select a conversation</p>
            <p className="text-sm mt-1">or search for someone to message</p>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
