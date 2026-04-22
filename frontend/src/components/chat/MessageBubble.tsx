'use client'
import { Message } from '@/types'
import { Avatar } from '@/components/ui/Avatar'
import { cn, timeAgo, formatFileSize } from '@/lib/utils'
import { useEffect, useRef, useState } from 'react'
import { Download, CheckCheck, Pin, Reply, Edit2, Trash2, MessageSquare } from 'lucide-react'
import api from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'

const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥']

/** Highlight @mentions in message content */
function renderContent(content: string, currentUsername?: string) {
  const parts = content.split(/(@\w+)/g)
  return parts.map((part, i) => {
    if (part.startsWith('@')) {
      const isMe = part === `@${currentUsername}`
      return (
        <span key={i} className={cn(
          'font-semibold rounded px-0.5',
          isMe ? 'bg-yellow-200 dark:bg-yellow-700 text-yellow-900 dark:text-yellow-100' : 'text-blue-500'
        )}>
          {part}
        </span>
      )
    }
    return part
  })
}

interface MessageBubbleProps {
  message: Message
  isOwn: boolean
  showAvatar: boolean
  onVisible?: () => void
  onReply?: (msg: Message) => void
  onDeleted?: (id: string) => void
  onEdited?: (msg: Message) => void
  onPinToggled?: (msg: Message) => void
}

export function MessageBubble({ message, isOwn, showAvatar, onVisible, onReply, onDeleted, onEdited, onPinToggled }: MessageBubbleProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { user } = useAuthStore()
  const [showActions, setShowActions] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editContent, setEditContent] = useState(message.content)
  const [msg, setMsg] = useState(message)

  useEffect(() => { setMsg(message) }, [message])

  useEffect(() => {
    if (!onVisible || isOwn) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { onVisible(); observer.disconnect() }
    }, { threshold: 0.5 })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [onVisible, isOwn])

  const handleReact = async (emoji: string) => {
    await api.post(`/messaging/messages/${msg.id}/react/`, { emoji })
    // Optimistic update
    const existing = msg.reactions.find(r => r.user.id === user?.id && r.emoji === emoji)
    setMsg(prev => ({
      ...prev,
      reactions: existing
        ? prev.reactions.filter(r => !(r.user.id === user?.id && r.emoji === emoji))
        : [...prev.reactions, { id: Date.now(), user: user as any, emoji }]
    }))
  }

  const handleEdit = async () => {
    if (!editContent.trim()) return
    try {
      const { data } = await api.patch(`/messaging/messages/${msg.id}/edit/`, { content: editContent })
      setMsg(data)
      onEdited?.(data)
      setEditing(false)
    } catch { toast.error('Edit failed') }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this message?')) return
    try {
      await api.delete(`/messaging/messages/${msg.id}/delete/`)
      onDeleted?.(msg.id)
    } catch { toast.error('Delete failed') }
  }

  const handlePin = async () => {
    try {
      const { data } = await api.post(`/messaging/messages/${msg.id}/pin/`)
      const updated = { ...msg, is_pinned: data.is_pinned }
      setMsg(updated)
      onPinToggled?.(updated)
      toast.success(data.is_pinned ? 'Message pinned' : 'Message unpinned')
    } catch { toast.error('Failed') }
  }

  // Group reactions by emoji
  const groupedReactions = msg.reactions.reduce((acc, r) => {
    acc[r.emoji] = (acc[r.emoji] || [])
    acc[r.emoji].push(r.user.id)
    return acc
  }, {} as Record<string, string[]>)

  const isImage = (ct: string) => ct.startsWith('image/')

  return (
    <div
      ref={ref}
      className={cn('flex gap-3 group relative', isOwn && 'flex-row-reverse')}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {showAvatar ? (
        <Avatar src={msg.sender?.avatar} name={msg.sender?.full_name || 'U'} size="sm" />
      ) : (
        <div className="w-8 flex-shrink-0" />
      )}

      <div className={cn('max-w-[70%]', isOwn && 'items-end flex flex-col')}>
        {showAvatar && (
          <div className={cn('flex items-baseline gap-2 mb-1', isOwn && 'flex-row-reverse')}>
            <span className="text-sm font-semibold">{msg.sender?.full_name}</span>
            <span className="text-xs text-slate-400">{timeAgo(msg.created_at)}</span>
            {msg.is_pinned && <Pin size={12} className="text-yellow-500" />}
          </div>
        )}

        {/* Content */}
        {editing ? (
          <div className="flex gap-2 items-end">
            <textarea
              value={editContent}
              onChange={e => setEditContent(e.target.value)}
              className="px-3 py-2 rounded-lg border border-blue-500 bg-white dark:bg-slate-700 text-sm resize-none focus:outline-none"
              rows={2}
              autoFocus
            />
            <div className="flex flex-col gap-1">
              <button onClick={handleEdit} className="text-xs text-blue-600 hover:underline">Save</button>
              <button onClick={() => setEditing(false)} className="text-xs text-slate-400 hover:underline">Cancel</button>
            </div>
          </div>
        ) : (
          msg.content && (
            <div className={cn(
              'px-4 py-2 rounded-2xl text-sm leading-relaxed',
              isOwn ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 rounded-tl-sm'
            )}>
              {renderContent(msg.content, user?.username)}
              {msg.is_edited && <span className="text-xs opacity-60 ml-2">(edited)</span>}
            </div>
          )
        )}

        {/* Files */}
        {msg.files.map((file) => (
          isImage(file.content_type) ? (
            <img key={file.id} src={file.file} alt={file.filename}
              className="mt-1 max-w-xs rounded-xl border border-slate-200 dark:border-slate-600 cursor-pointer hover:opacity-90"
              onClick={() => window.open(file.file, '_blank')}
            />
          ) : (
            <a key={file.id} href={file.file} download={file.filename}
              className="flex items-center gap-2 mt-1 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-sm transition-colors">
              <Download size={14} />
              <span className="truncate max-w-[200px]">{file.filename}</span>
              <span className="text-xs text-slate-400 flex-shrink-0">{formatFileSize(file.file_size)}</span>
            </a>
          )
        ))}

        {/* Reactions */}
        {Object.keys(groupedReactions).length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.entries(groupedReactions).map(([emoji, users]) => (
              <button key={emoji} onClick={() => handleReact(emoji)}
                className={cn(
                  'flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors',
                  users.includes(user?.id || '')
                    ? 'bg-blue-100 border-blue-400 dark:bg-blue-900/40'
                    : 'bg-slate-100 border-slate-300 dark:bg-slate-700 dark:border-slate-600'
                )}>
                {emoji} {users.length}
              </button>
            ))}
          </div>
        )}

        {/* Read receipts */}
        {isOwn && msg.read_by.length > 0 && (
          <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-400">
            <CheckCheck size={12} className="text-blue-500" />
            <span>Seen by {msg.read_by.length}</span>
          </div>
        )}

        {/* Reply count */}
        {(msg.reply_count ?? 0) > 0 && (
          <button onClick={() => onReply?.(msg)}
            className="flex items-center gap-1 mt-1 text-xs text-blue-500 hover:underline">
            <MessageSquare size={12} /> {msg.reply_count} {msg.reply_count === 1 ? 'reply' : 'replies'}
          </button>
        )}
      </div>

      {/* Hover actions */}
      {showActions && !editing && (
        <div className={cn(
          'absolute top-0 flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg px-2 py-1 z-10',
          isOwn ? 'right-full mr-2' : 'left-full ml-2'
        )}>
          {QUICK_EMOJIS.map(e => (
            <button key={e} onClick={() => handleReact(e)}
              className="hover:scale-125 transition-transform text-base leading-none p-0.5">
              {e}
            </button>
          ))}
          <div className="w-px h-4 bg-slate-200 dark:bg-slate-600 mx-1" />
          {onReply && (
            <button onClick={() => onReply(msg)} title="Reply"
              className="p-1 hover:text-blue-500 text-slate-400 transition-colors">
              <Reply size={14} />
            </button>
          )}
          <button onClick={handlePin} title="Pin"
            className="p-1 hover:text-yellow-500 text-slate-400 transition-colors">
            <Pin size={14} />
          </button>
          {isOwn && (
            <>
              <button onClick={() => setEditing(true)} title="Edit"
                className="p-1 hover:text-blue-500 text-slate-400 transition-colors">
                <Edit2 size={14} />
              </button>
              <button onClick={handleDelete} title="Delete"
                className="p-1 hover:text-red-500 text-slate-400 transition-colors">
                <Trash2 size={14} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
