'use client'
import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Mic, MicOff, Video, VideoOff, PhoneOff, Users, Monitor, MonitorOff } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Avatar } from '@/components/ui/Avatar'
import { Meeting } from '@/types'
import { useAuthStore } from '@/store/authStore'
import api from '@/lib/api'
import toast from 'react-hot-toast'

export default function MeetingRoomPage() {
  const { roomId } = useParams<{ roomId: string }>()
  const { user } = useAuthStore()
  const router = useRouter()
  const [meeting, setMeeting] = useState<Meeting | null>(null)
  const [isMuted, setIsMuted] = useState(false)
  const [videoEnabled, setVideoEnabled] = useState(true)
  const [isSharing, setIsSharing] = useState(false)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const screenVideoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const screenStreamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    api.get(`/meetings/${roomId}/`).then(({ data }) => setMeeting(data))
    startLocalMedia()
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      screenStreamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [roomId])

  const startLocalMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      streamRef.current = stream
      if (localVideoRef.current) localVideoRef.current.srcObject = stream
    } catch {
      toast.error('Could not access camera/microphone')
    }
  }

  const toggleMute = async () => {
    const newMuted = !isMuted
    streamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !newMuted })
    setIsMuted(newMuted)
    await api.patch(`/meetings/${roomId}/media/`, { is_muted: newMuted })
  }

  const toggleVideo = async () => {
    const newEnabled = !videoEnabled
    streamRef.current?.getVideoTracks().forEach((t) => { t.enabled = newEnabled })
    setVideoEnabled(newEnabled)
    await api.patch(`/meetings/${roomId}/media/`, { video_enabled: newEnabled })
  }

  const toggleScreenShare = async () => {
    if (isSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop())
      screenStreamRef.current = null
      if (screenVideoRef.current) screenVideoRef.current.srcObject = null
      setIsSharing(false)
      return
    }
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
      screenStreamRef.current = screen
      if (screenVideoRef.current) screenVideoRef.current.srcObject = screen
      setIsSharing(true)
      // Auto-stop when user clicks browser's "Stop sharing"
      screen.getVideoTracks()[0].onended = () => {
        setIsSharing(false)
        if (screenVideoRef.current) screenVideoRef.current.srcObject = null
      }
    } catch {
      toast.error('Screen sharing cancelled or not supported')
    }
  }

  const leaveMeeting = async () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    screenStreamRef.current?.getTracks().forEach((t) => t.stop())
    await api.post(`/meetings/${roomId}/leave/`)
    router.push('/meetings')
  }

  return (
    <AppShell>
      <div className="flex flex-col h-full bg-slate-950">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900">
          <h2 className="text-white font-semibold">{meeting?.title || 'Meeting'}</h2>
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <Users size={16} />
            <span>{meeting?.participants.length || 0} participants</span>
          </div>
        </div>

        {/* Video Grid */}
        <div className="flex-1 p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto">
          {/* Screen share — full width when active */}
          {isSharing && (
            <div className="col-span-full relative rounded-2xl overflow-hidden bg-slate-800 aspect-video">
              <video ref={screenVideoRef} autoPlay playsInline className="w-full h-full object-contain bg-black" />
              <div className="absolute top-3 left-3 text-white text-xs font-medium bg-blue-600 px-2 py-1 rounded-lg">
                You are sharing your screen
              </div>
            </div>
          )}

          {/* Local camera */}
          <div className={`relative rounded-2xl overflow-hidden bg-slate-800 aspect-video ${isSharing ? 'col-span-1' : ''}`}>
            <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
            {!videoEnabled && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Avatar src={user?.avatar} name={user?.full_name || 'You'} size="lg" />
              </div>
            )}
            <div className="absolute bottom-3 left-3 text-white text-sm font-medium bg-black/50 px-2 py-1 rounded-lg">
              You {isMuted && '(muted)'}
            </div>
          </div>

          {/* Remote participants */}
          {meeting?.participants
            .filter((p) => p.user.id !== user?.id && !p.left_at)
            .map((p) => (
              <div key={p.id} className="relative rounded-2xl overflow-hidden bg-slate-800 aspect-video flex items-center justify-center">
                <Avatar src={p.user.avatar} name={p.user.full_name} size="lg" />
                <div className="absolute bottom-3 left-3 text-white text-sm font-medium bg-black/50 px-2 py-1 rounded-lg">
                  {p.user.full_name} {p.is_muted && '(muted)'}
                </div>
              </div>
            ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4 py-6 bg-slate-900">
          <button onClick={toggleMute}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${isMuted ? 'bg-red-600 text-white' : 'bg-slate-700 text-white hover:bg-slate-600'}`}>
            {isMuted ? <MicOff size={22} /> : <Mic size={22} />}
          </button>
          <button onClick={toggleVideo}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${!videoEnabled ? 'bg-red-600 text-white' : 'bg-slate-700 text-white hover:bg-slate-600'}`}>
            {videoEnabled ? <Video size={22} /> : <VideoOff size={22} />}
          </button>
          <button onClick={toggleScreenShare}
            title={isSharing ? 'Stop sharing' : 'Share screen'}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${isSharing ? 'bg-blue-600 text-white' : 'bg-slate-700 text-white hover:bg-slate-600'}`}>
            {isSharing ? <MonitorOff size={22} /> : <Monitor size={22} />}
          </button>
          <button onClick={leaveMeeting}
            className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-colors">
            <PhoneOff size={22} />
          </button>
        </div>
      </div>
    </AppShell>
  )
}
