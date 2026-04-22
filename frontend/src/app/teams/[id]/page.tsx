'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Hash, Plus, Lock, Users, Link, Copy } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { useAppStore } from '@/store/appStore'
import { Channel, TeamMember } from '@/types'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

export default function TeamPage() {
  const { id } = useParams<{ id: string }>()
  const { channels, fetchChannels, setActiveChannel, activeChannel } = useAppStore()
  const [members, setMembers] = useState<TeamMember[]>([])
  const [showCreateChannel, setShowCreateChannel] = useState(false)
  const [channelName, setChannelName] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const router = useRouter()

  const [team, setTeam] = useState<any>(null)

  useEffect(() => {
    fetchChannels(id)
    api.get(`/teams/${id}/`).then(({ data }) => setTeam(data))
    api.get(`/teams/${id}/members/`).then(({ data }) => setMembers(data.results ?? data))
  }, [id, fetchChannels])

  const copyInviteLink = () => {
    if (!team) return
    const link = `${window.location.origin}/join/${team.invite_code}`
    navigator.clipboard.writeText(link)
    toast.success('Invite link copied!')
  }

  const createChannel = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.post(`/channels/teams/${id}/channels/`, { name: channelName, is_private: isPrivate })
      await fetchChannels(id)
      setChannelName('')
      setShowCreateChannel(false)
      toast.success('Channel created!')
    } catch {
      toast.error('Failed to create channel')
    }
  }

  const openChannel = (channel: Channel) => {
    setActiveChannel(channel)
    router.push(`/channels/${channel.id}`)
  }

  return (
    <AppShell>
      <div className="flex h-full">
        {/* Channel List */}
        <div className="w-64 bg-slate-100 dark:bg-slate-800 flex flex-col border-r border-slate-200 dark:border-slate-700">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <h2 className="font-bold text-slate-900 dark:text-white truncate">Channels</h2>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {channels.map((ch) => (
              <button
                key={ch.id}
                onClick={() => openChannel(ch)}
                className={cn(
                  'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors text-left',
                  activeChannel?.id === ch.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                )}
              >
                {ch.is_private ? <Lock size={14} /> : <Hash size={14} />}
                <span className="truncate">{ch.name}</span>
              </button>
            ))}
          </div>

          <div className="p-3 border-t border-slate-200 dark:border-slate-700">
            <Button variant="ghost" size="sm" className="w-full" onClick={() => setShowCreateChannel(true)}>
              <Plus size={16} /> Add Channel
            </Button>
          </div>
        </div>

        {/* Members Panel */}
        <div className="flex-1 p-6 overflow-y-auto">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Users size={20} /> Team Members ({members.length})
          </h2>
          <button onClick={copyInviteLink}
            className="flex items-center gap-2 mb-4 px-4 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-sm text-slate-500 hover:border-blue-500 hover:text-blue-500 transition-colors">
            <Link size={14} /> Copy Invite Link
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {members.map((m) => (
              <div key={m.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <Avatar src={m.user.avatar} name={m.user.full_name} online={m.user.is_online} />
                <div>
                  <p className="font-medium text-sm">{m.user.full_name}</p>
                  <p className="text-xs text-slate-500 capitalize">{m.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create Channel Modal */}
      {showCreateChannel && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold mb-4">Create Channel</h2>
            <form onSubmit={createChannel} className="space-y-4">
              <input
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="channel-name"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                required
              />
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="rounded" />
                Private channel
              </label>
              <div className="flex gap-3">
                <Button type="submit" className="flex-1">Create</Button>
                <Button type="button" variant="secondary" onClick={() => setShowCreateChannel(false)} className="flex-1">Cancel</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  )
}
