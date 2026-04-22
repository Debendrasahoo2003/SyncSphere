'use client'
import { useState, useRef, useCallback, useEffect } from 'react'
import { Send, Paperclip } from 'lucide-react'
import { cn } from '@/lib/utils'
import { User } from '@/types'
import api from '@/lib/api'
import toast from 'react-hot-toast'

interface ChatInputProps {
  onSend: (content: string) => void
  onTyping: (isTyping: boolean) => void
  placeholder?: string
  channelId?: string
  conversationId?: string
}

export function ChatInput({ onSend, onTyping, placeholder = 'Type a message...', channelId, conversationId }: ChatInputProps) {
  const [content, setContent] = useState('')
  const [uploading, setUploading] = useState(false)
  const [mentionQuery, setMentionQuery] = useState<string | null>(null)
  const [mentionUsers, setMentionUsers] = useState<User[]>([])
  const [mentionIndex, setMentionIndex] = useState(0)
  const typingTimer = useRef<ReturnType<typeof setTimeout>>()
  const fileRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Fetch mention suggestions
  useEffect(() => {
    if (mentionQuery === null) { setMentionUsers([]); return }
    if (!mentionQuery) return
    const t = setTimeout(async () => {
      try {
        const { data } = await api.get(`/auth/users/search/?q=${encodeURIComponent(mentionQuery)}`)
        setMentionUsers((data.results ?? data).slice(0, 5))
      } catch {}
    }, 200)
    return () => clearTimeout(t)
  }, [mentionQuery])

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setContent(val)
    onTyping(true)
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => onTyping(false), 2000)

    // Detect @mention trigger
    const cursor = e.target.selectionStart
    const textBefore = val.slice(0, cursor)
    const match = textBefore.match(/@(\w*)$/)
    if (match) {
      setMentionQuery(match[1])
      setMentionIndex(0)
    } else {
      setMentionQuery(null)
    }
  }

  const insertMention = (user: User) => {
    const cursor = textareaRef.current?.selectionStart ?? content.length
    const textBefore = content.slice(0, cursor)
    const textAfter = content.slice(cursor)
    const replaced = textBefore.replace(/@\w*$/, `@${user.username} `)
    setContent(replaced + textAfter)
    setMentionQuery(null)
    setMentionUsers([])
    textareaRef.current?.focus()
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = content.trim()
    if (!trimmed) return
    onSend(trimmed)
    setContent('')
    onTyping(false)
    clearTimeout(typingTimer.current)
    setMentionQuery(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionUsers.length > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setMentionIndex(i => Math.min(i + 1, mentionUsers.length - 1)); return }
      if (e.key === 'ArrowUp') { e.preventDefault(); setMentionIndex(i => Math.max(i - 1, 0)); return }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); insertMention(mentionUsers[mentionIndex]); return }
      if (e.key === 'Escape') { setMentionQuery(null); return }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e as any)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files?.length) return
    const endpoint = channelId
      ? `/messaging/channels/${channelId}/messages/`
      : `/messaging/dm/${conversationId}/messages/`
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('content', '')
      Array.from(files).forEach((f) => formData.append('files', f))
      await api.post(endpoint, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('File uploaded!')
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 relative">
      {/* Mention dropdown */}
      {mentionUsers.length > 0 && (
        <div className="absolute bottom-full left-4 right-4 mb-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden z-20">
          {mentionUsers.map((u, i) => (
            <button
              key={u.id}
              type="button"
              onClick={() => insertMention(u)}
              className={cn(
                'w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors',
                i === mentionIndex ? 'bg-blue-50 dark:bg-blue-900/30' : 'hover:bg-slate-50 dark:hover:bg-slate-700'
              )}
            >
              <span className="font-medium">@{u.username}</span>
              <span className="text-slate-400 text-xs">{u.full_name}</span>
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="flex items-end gap-2 bg-slate-100 dark:bg-slate-800 rounded-xl px-3 py-2">
          <button type="button" onClick={() => fileRef.current?.click()}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 flex-shrink-0">
            <Paperclip size={20} />
          </button>
          <input ref={fileRef} type="file" multiple className="hidden" onChange={handleFileUpload} />

          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={1}
            className="flex-1 bg-transparent resize-none focus:outline-none text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 max-h-32 scrollbar-thin"
          />

          <button
            type="submit"
            disabled={!content.trim() || uploading}
            className={cn(
              'p-1.5 rounded-lg transition-colors flex-shrink-0',
              content.trim() ? 'text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30' : 'text-slate-300 cursor-not-allowed'
            )}
          >
            <Send size={20} />
          </button>
        </div>
      </form>
    </div>
  )
}
