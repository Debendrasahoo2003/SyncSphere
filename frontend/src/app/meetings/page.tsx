'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Video, Plus, Users, Clock } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { Meeting } from '@/types'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { timeAgo } from '@/lib/utils'

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [title, setTitle] = useState('')
  const router = useRouter()

  useEffect(() => {
    api.get('/meetings/').then(({ data }) => setMeetings(data.results ?? data))
  }, [])

  const createMeeting = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { data } = await api.post('/meetings/', { title })
      setMeetings((prev) => [data, ...prev])
      setTitle('')
      setShowCreate(false)
      toast.success('Meeting created!')
    } catch {
      toast.error('Failed to create meeting')
    }
  }

  const joinMeeting = async (roomId: string) => {
    try {
      await api.post(`/meetings/${roomId}/join/`)
      router.push(`/meetings/${roomId}`)
    } catch {
      toast.error('Failed to join meeting')
    }
  }

  const statusColor = { scheduled: 'bg-yellow-100 text-yellow-700', active: 'bg-green-100 text-green-700', ended: 'bg-slate-100 text-slate-500' }

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-2xl font-bold">Meetings</h1>
            <Button onClick={() => setShowCreate(true)}><Plus size={18} /> New Meeting</Button>
          </div>

          {showCreate && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
                <h2 className="text-xl font-bold mb-4">Create Meeting</h2>
                <form onSubmit={createMeeting} className="space-y-4">
                  <input
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Meeting title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                  <div className="flex gap-3">
                    <Button type="submit" className="flex-1">Create</Button>
                    <Button type="button" variant="secondary" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {meetings.map((meeting) => (
              <div key={meeting.id} className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Video size={24} className="text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{meeting.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor[meeting.status]}`}>
                      {meeting.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-500 mt-1">
                    <span className="flex items-center gap-1"><Users size={14} /> {meeting.participants.length} participants</span>
                    <span className="flex items-center gap-1"><Clock size={14} /> {timeAgo(meeting.created_at)}</span>
                  </div>
                </div>
                {meeting.status !== 'ended' && (
                  <Button size="sm" onClick={() => joinMeeting(meeting.room_id)}>
                    {meeting.status === 'active' ? 'Join' : 'Start'}
                  </Button>
                )}
              </div>
            ))}

            {meetings.length === 0 && (
              <div className="text-center py-16 text-slate-400">
                <Video size={48} className="mx-auto mb-4 opacity-30" />
                <p>No meetings yet. Create one to get started!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
