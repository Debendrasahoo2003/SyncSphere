'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Users, Hash } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { useAppStore } from '@/store/appStore'
import { Team } from '@/types'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { timeAgo } from '@/lib/utils'

export default function DashboardPage() {
  const { user } = useAuthStore()
  const { teams, fetchTeams, setActiveTeam } = useAppStore()
  const [showCreate, setShowCreate] = useState(false)
  const [teamName, setTeamName] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  useEffect(() => { fetchTeams() }, []) // eslint-disable-line

  const createTeam = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/teams/', { name: teamName })
      await fetchTeams()
      setTeamName('')
      setShowCreate(false)
      toast.success('Team created!')
    } catch {
      toast.error('Failed to create team')
    } finally {
      setLoading(false)
    }
  }

  const openTeam = (team: Team) => {
    setActiveTeam(team)
    router.push(`/teams/${team.id}`)
  }

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Good day, {user?.first_name || user?.username}!
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1">
                You're in <strong>{teams.length}</strong> team{teams.length !== 1 ? 's' : ''} with{' '}
                <strong>{teams.reduce((sum, t) => sum + t.member_count, 0)}</strong> total members.
              </p>
            </div>
            <Button onClick={() => setShowCreate(true)}>
              <Plus size={18} /> New Team
            </Button>
          </div>

          {/* Create Team Modal */}
          {showCreate && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
                <h2 className="text-xl font-bold mb-4">Create a Team</h2>
                <form onSubmit={createTeam} className="space-y-4">
                  <input
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Team name"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    required
                  />
                  <div className="flex gap-3">
                    <Button type="submit" loading={loading} className="flex-1">Create</Button>
                    <Button type="button" variant="secondary" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Teams Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team) => (
              <button
                key={team.id}
                onClick={() => openTeam(team)}
                className="text-left p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-500 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3 mb-3">
                  <Avatar src={team.avatar} name={team.name} size="md" />
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600">{team.name}</h3>
                    <span className="text-xs text-slate-500 capitalize">{team.my_role}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm text-slate-500">
                  <span className="flex items-center gap-1"><Users size={14} /> {team.member_count}</span>
                  <span className="text-xs">{timeAgo(team.created_at)}</span>
                </div>
              </button>
            ))}

            {teams.length === 0 && (
              <div className="col-span-3 text-center py-16 text-slate-400">
                <Users size={48} className="mx-auto mb-4 opacity-30" />
                <p className="text-lg">No teams yet. Create your first team!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
