'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { Message, WSMessage } from '@/types'
import { MessageBubble } from './MessageBubble'
import { ChatInput } from './ChatInput'
import { useChatSocket } from '@/hooks/useChatSocket'
import { useAuthStore } from '@/store/authStore'
import { Pin, Search, X, Reply } from 'lucide-react'
import api from '@/lib/api'
import toast from 'react-hot-toast'

interface ChatWindowProps {
  roomType: 'channel' | 'dm'
  roomId: string
  title: string
  hideHeader?: boolean
}

export function ChatWindow({ roomType, roomId, title, hideHeader = false }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [pinnedMsgs, setPinnedMsgs] = useState<Message[]>([])
  const [showPinned, setShowPinned] = useState(false)
  const [replyingTo, setReplyingTo] = useState<Message | null>(null)
  const [threadMsg, setThreadMsg] = useState<Message | null>(null)
  const [threadReplies, setThreadReplies] = useState<Message[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)
  const { user } = useAuthStore()

  const endpoint = roomType === 'channel'
    ? `/messaging/channels/${roomId}/messages/`
    : `/messaging/dm/${roomId}/messages/`

  const fetchMessages = useCallback(async (q = '') => {
    setLoading(true)
    const url = q ? `${endpoint}?q=${encodeURIComponent(q)}` : endpoint
    const { data } = await api.get(url)
    setMessages(data.results ?? data)
    setLoading(false)
    if (roomType === 'channel') api.post(`/messaging/channels/${roomId}/read/`)
  }, [endpoint, roomId, roomType])

  useEffect(() => { fetchMessages() }, [fetchMessages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadPinned = async () => {
    if (roomType !== 'channel') return
    const { data } = await api.get(`/messaging/channels/${roomId}/pinned/`)
    setPinnedMsgs(data)
    setShowPinned(true)
  }

  const openThread = async (msg: Message) => {
    setThreadMsg(msg)
    const { data } = await api.get(`/messaging/messages/${msg.id}/replies/`)
    setThreadReplies(data)
  }

  const handleWSMessage = useCallback((msg: WSMessage) => {
    if (msg.type === 'message') {
      setMessages(prev => [...prev, msg.message])
    } else if (msg.type === 'typing') {
      setTypingUsers(prev => {
        if (msg.is_typing) return { ...prev, [msg.user_id]: msg.username }
        const next = { ...prev }; delete next[msg.user_id]; return next
      })
    } else if (msg.type === 'read') {
      setMessages(prev => prev.map(m =>
        m.id === msg.message_id && !m.read_by.includes(msg.user_id)
          ? { ...m, read_by: [...m.read_by, msg.user_id] } : m
      ))
    }
  }, [])

  const { sendMessage, sendTyping, sendRead } = useChatSocket({ roomType, roomId, onMessage: handleWSMessage })

  const handleSend = (content: string) => {
    sendMessage(content)
    setReplyingTo(null)
  }

  const handleSendReply = async (content: string) => {
    if (!threadMsg) return
    try {
      const { data } = await api.post(`/messaging/messages/${threadMsg.id}/reply/`, { content })
      setThreadReplies(prev => [...prev, data])
    } catch { toast.error('Reply failed') }
  }

  const typingList = Object.values(typingUsers).filter(u => u !== user?.username)

  return (
    <div className="flex h-full">
      {/* Main chat */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        {!hideHeader && (
        <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-between">
          <h2 className="font-semibold">{title}</h2>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowSearch(s => !s)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors">
              <Search size={18} />
            </button>
            {roomType === 'channel' && (
              <button onClick={loadPinned}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors">
                <Pin size={18} />
              </button>
            )}
          </div>
        </div>
        )}

        {/* Search bar */}
        {showSearch && (
          <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-700 flex gap-2">
            <input
              className="flex-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Search messages..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && fetchMessages(searchQuery)}
            />
            <button onClick={() => { setSearchQuery(''); fetchMessages(); setShowSearch(false) }}
              className="text-slate-400 hover:text-slate-600">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-1 scrollbar-thin">
          {loading ? (
            <div className="flex items-center justify-center h-full text-slate-400">Loading...</div>
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-slate-400">
              {searchQuery ? 'No messages found.' : 'No messages yet. Say hello!'}
            </div>
          ) : (
            messages.map((msg, i) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isOwn={msg.sender?.id === user?.id}
                showAvatar={i === 0 || messages[i - 1]?.sender?.id !== msg.sender?.id}
                onVisible={() => sendRead(msg.id)}
                onReply={openThread}
                onDeleted={id => setMessages(prev => prev.filter(m => m.id !== id))}
                onEdited={updated => setMessages(prev => prev.map(m => m.id === updated.id ? updated : m))}
                onPinToggled={updated => setMessages(prev => prev.map(m => m.id === updated.id ? updated : m))}
              />
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {typingList.length > 0 && (
          <div className="px-6 py-1 text-xs text-slate-500 italic">
            {typingList.join(', ')} {typingList.length === 1 ? 'is' : 'are'} typing...
          </div>
        )}

        {replyingTo && (
          <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-sm">
            <span className="text-slate-500">Replying to <strong>{replyingTo.sender?.full_name}</strong>: {replyingTo.content.slice(0, 60)}</span>
            <button onClick={() => setReplyingTo(null)}><X size={14} /></button>
          </div>
        )}

        <ChatInput onSend={handleSend} onTyping={sendTyping} placeholder={`Message ${title}`} />
      </div>

      {/* Pinned messages panel */}
      {showPinned && (
        <div className="w-72 border-l border-slate-200 dark:border-slate-700 flex flex-col bg-white dark:bg-slate-900">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-2"><Pin size={14} /> Pinned Messages</h3>
            <button onClick={() => setShowPinned(false)}><X size={16} /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {pinnedMsgs.length === 0 ? (
              <p className="text-sm text-slate-400 text-center mt-8">No pinned messages</p>
            ) : pinnedMsgs.map(msg => (
              <div key={msg.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-sm">
                <p className="font-medium text-xs text-slate-500 mb-1">{msg.sender?.full_name}</p>
                <p className="text-slate-800 dark:text-slate-200">{msg.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Thread panel */}
      {threadMsg && (
        <div className="w-80 border-l border-slate-200 dark:border-slate-700 flex flex-col bg-white dark:bg-slate-900">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <h3 className="font-semibold text-sm">Thread</h3>
            <button onClick={() => setThreadMsg(null)}><X size={16} /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-sm mb-3">
              <p className="font-medium text-xs text-slate-500 mb-1">{threadMsg.sender?.full_name}</p>
              <p>{threadMsg.content}</p>
            </div>
            {threadReplies.map((reply, i) => (
              <MessageBubble
                key={reply.id}
                message={reply}
                isOwn={reply.sender?.id === user?.id}
                showAvatar={i === 0 || threadReplies[i - 1]?.sender?.id !== reply.sender?.id}
              />
            ))}
          </div>
          <ChatInput onSend={handleSendReply} onTyping={() => {}} placeholder="Reply in thread..." />
        </div>
      )}
    </div>
  )
}
