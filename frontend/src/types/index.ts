export interface User {
  id: string
  email: string
  username: string
  first_name: string
  last_name: string
  full_name: string
  avatar: string | null
  bio: string
  is_online: boolean
  last_seen: string | null
}

export interface Team {
  id: string
  name: string
  description: string
  avatar: string | null
  invite_code: string
  member_count: number
  my_role: 'owner' | 'admin' | 'member' | null
  created_at: string
}

export interface TeamMember {
  id: number
  user: User
  role: 'owner' | 'admin' | 'member'
  joined_at: string
}

export interface Channel {
  id: string
  team: string
  name: string
  description: string
  is_private: boolean
  created_at: string
}

export interface MessageFile {
  id: string
  file: string
  filename: string
  file_size: number
  content_type: string
  uploaded_at: string
}

export interface MessageReaction {
  id: number
  user: User
  emoji: string
}

export interface Message {
  id: string
  sender: User
  content: string
  files: MessageFile[]
  reactions: MessageReaction[]
  read_by: string[]
  is_edited: boolean
  is_pinned: boolean
  reply_count?: number
  parent_id?: string | null
  created_at: string
  updated_at: string
}

export interface DirectConversation {
  id: string
  participants: User[]
  last_message: Message | null
  created_at: string
}

export interface Meeting {
  id: string
  title: string
  team: string | null
  host: User
  room_id: string
  status: 'scheduled' | 'active' | 'ended'
  scheduled_at: string | null
  started_at: string | null
  ended_at: string | null
  participants: MeetingParticipant[]
  created_at: string
}

export interface MeetingParticipant {
  id: number
  user: User
  joined_at: string
  left_at: string | null
  is_muted: boolean
  video_enabled: boolean
}

export interface Notification {
  id: string
  notification_type: 'message' | 'mention' | 'team_invite' | 'meeting'
  title: string
  body: string
  data: Record<string, unknown>
  is_read: boolean
  created_at: string
}

export interface AuthTokens {
  access: string
  refresh: string
}

export interface LoginResponse extends AuthTokens {
  user: User
}

// WebSocket message types
export type WSMessage =
  | { type: 'message'; message: Message }
  | { type: 'typing'; user_id: string; username: string; is_typing: boolean }
  | { type: 'read'; message_id: string; user_id: string }
  | { type: 'notification'; notification: Notification }
