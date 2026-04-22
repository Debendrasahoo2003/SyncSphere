import { create } from 'zustand'
import { Team, Channel, DirectConversation, Notification } from '@/types'
import api from '@/lib/api'

interface AppState {
  teams: Team[]
  activeTeam: Team | null
  channels: Channel[]
  activeChannel: Channel | null
  conversations: DirectConversation[]
  notifications: Notification[]
  unreadCount: number
  onlineUsers: Set<string>

  fetchTeams: () => Promise<void>
  setActiveTeam: (team: Team) => void
  fetchChannels: (teamId: string) => Promise<void>
  setActiveChannel: (channel: Channel | null) => void
  fetchConversations: () => Promise<void>
  fetchNotifications: () => Promise<void>
  addNotification: (n: Notification) => void
  markAllRead: () => Promise<void>
  updateUserPresence: (userId: string, isOnline: boolean) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  teams: [],
  activeTeam: null,
  channels: [],
  activeChannel: null,
  conversations: [],
  notifications: [],
  unreadCount: 0,
  onlineUsers: new Set(),

  fetchTeams: async () => {
    const { data } = await api.get('/teams/')
    set({ teams: data.results ?? data })
  },

  setActiveTeam: (team) => set({ activeTeam: team, activeChannel: null }),

  fetchChannels: async (teamId) => {
    const { data } = await api.get(`/channels/teams/${teamId}/channels/`)
    set({ channels: data.results ?? data })
  },

  setActiveChannel: (channel) => set({ activeChannel: channel }),

  fetchConversations: async () => {
    const { data } = await api.get('/messaging/dm/')
    set({ conversations: data.results ?? data })
  },

  fetchNotifications: async () => {
    const { data } = await api.get('/notifications/')
    const notifications = data.results ?? data
    set({ notifications, unreadCount: notifications.filter((n: Notification) => !n.is_read).length })
  },

  addNotification: (n) => set((state) => ({
    notifications: [n, ...state.notifications],
    unreadCount: state.unreadCount + 1,
  })),

  markAllRead: async () => {
    await api.post('/notifications/read-all/')
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    }))
  },

  updateUserPresence: (userId, isOnline) => set((state) => {
    const next = new Set(state.onlineUsers)
    isOnline ? next.add(userId) : next.delete(userId)
    return { onlineUsers: next }
  }),
}))
