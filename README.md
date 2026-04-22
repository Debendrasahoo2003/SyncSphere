# SyncSphere

A production-ready real-time team collaboration platform inspired by Microsoft Teams.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (TypeScript) + Tailwind CSS |
| Backend | Django 4.2 + Django REST Framework |
| Database | PostgreSQL 15 |
| Realtime | Django Channels + Redis |
| Auth | JWT (SimpleJWT) |
| Storage | AWS S3 / Local fallback |
| Deployment | Docker + Docker Compose |

## Project Structure

```
SyncSphere/
├── backend/
│   ├── apps/
│   │   ├── users/          # Auth, profiles
│   │   ├── teams/          # Teams, members, roles
│   │   ├── channels/       # Channels (public/private)
│   │   ├── messaging/      # Messages, DMs, files
│   │   ├── meetings/       # Meeting rooms
│   │   └── notifications/  # Real-time notifications
│   ├── core/               # Middleware, routing, permissions
│   ├── syncsphere/         # Django settings, URLs, ASGI
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── app/            # Next.js App Router pages
│       ├── components/     # UI, layout, chat, meetings
│       ├── hooks/          # WebSocket hooks
│       ├── lib/            # API client, utilities
│       ├── store/          # Zustand state management
│       └── types/          # TypeScript types
└── docker-compose.yml
```

---

## Quick Start (Docker)

```bash
# 1. Clone and enter project
cd SyncSphere

# 2. Set up backend environment
cp backend/.env.example backend/.env
# Edit backend/.env with your settings

# 3. Set up frontend environment
cp frontend/.env.local.example frontend/.env.local

# 4. Start all services
docker compose up --build

# 5. Create superuser (in another terminal)
docker compose exec backend python manage.py createsuperuser
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/api
- API Docs: http://localhost:8000/api/docs/
- Django Admin: http://localhost:8000/admin/

---

## Local Development (Without Docker)

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment
cp .env.example .env
# Edit .env: set DEBUG=True, update DB credentials

# Start PostgreSQL and Redis locally, then:
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver

# In a separate terminal, start Celery:
celery -A syncsphere worker -l info
```

### Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

---

## API Reference

### Authentication

```
POST /api/auth/register/
Body: { email, username, first_name, last_name, password }
Response: { email, username, ... }

POST /api/auth/login/
Body: { email, password }
Response: { access, refresh, user: {...} }

POST /api/auth/token/refresh/
Body: { refresh }
Response: { access }

POST /api/auth/logout/
Body: { refresh }

GET/PATCH /api/auth/profile/
GET /api/auth/users/search/?q=<query>
```

### Teams

```
GET    /api/teams/                          # List my teams
POST   /api/teams/                          # Create team
GET    /api/teams/<id>/                     # Team detail
PATCH  /api/teams/<id>/                     # Update team
GET    /api/teams/<id>/members/             # List members
POST   /api/teams/<id>/invite/              # Invite by email
PATCH  /api/teams/<id>/members/<uid>/role/  # Update role
POST   /api/teams/join/<invite_code>/       # Join via invite link
```

### Channels

```
GET  /api/channels/teams/<team_id>/channels/  # List channels
POST /api/channels/teams/<team_id>/channels/  # Create channel
GET  /api/channels/<id>/                      # Channel detail
POST /api/channels/<id>/join/                 # Join public channel
```

### Messaging

```
GET  /api/messaging/channels/<channel_id>/messages/  # Channel messages
POST /api/messaging/channels/<channel_id>/messages/  # Send message (supports file upload)
GET  /api/messaging/dm/                              # List DM conversations
POST /api/messaging/dm/get-or-create/                # Get or create DM
GET  /api/messaging/dm/<conv_id>/messages/           # DM messages
POST /api/messaging/messages/<id>/read/              # Mark as read
```

### Meetings

```
GET  /api/meetings/                    # List meetings
POST /api/meetings/                    # Create meeting
GET  /api/meetings/<room_id>/          # Meeting detail
POST /api/meetings/<room_id>/join/     # Join meeting
POST /api/meetings/<room_id>/leave/    # Leave meeting
PATCH /api/meetings/<room_id>/media/   # Toggle mute/video
```

### Notifications

```
GET  /api/notifications/           # List notifications
POST /api/notifications/read-all/  # Mark all as read
```

---

## WebSocket API

Connect with JWT token as query param:

```
ws://localhost:8000/ws/chat/channel/<channel_id>/?token=<access_token>
ws://localhost:8000/ws/chat/dm/<conversation_id>/?token=<access_token>
ws://localhost:8000/ws/notifications/?token=<access_token>
```

### Chat Events

**Send:**
```json
{ "type": "message", "content": "Hello!" }
{ "type": "typing", "is_typing": true }
{ "type": "read", "message_id": "<uuid>" }
```

**Receive:**
```json
{ "type": "message", "message": { "id": "...", "sender": {...}, "content": "Hello!", ... } }
{ "type": "typing", "user_id": "...", "username": "john", "is_typing": true }
{ "type": "read", "message_id": "...", "user_id": "..." }
```

### Notification Events

**Receive:**
```json
{
  "type": "notification",
  "notification": {
    "id": "...",
    "notification_type": "message",
    "title": "New message from John",
    "body": "Hey there!",
    "data": {},
    "created_at": "2026-04-21T10:00:00Z"
  }
}
```

---

## Sample API Requests

### Register & Login

```bash
# Register
curl -X POST http://localhost:8000/api/auth/register/ \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","username":"johndoe","first_name":"John","last_name":"Doe","password":"securepass123"}'

# Login
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"securepass123"}'
# Returns: { "access": "...", "refresh": "...", "user": {...} }
```

### Create Team & Channel

```bash
TOKEN="your_access_token"

# Create team
curl -X POST http://localhost:8000/api/teams/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Engineering","description":"Engineering team"}'

# Create channel
curl -X POST http://localhost:8000/api/channels/teams/<team_id>/channels/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"general","is_private":false}'
```

### Send Message with File

```bash
curl -X POST http://localhost:8000/api/messaging/channels/<channel_id>/messages/ \
  -H "Authorization: Bearer $TOKEN" \
  -F "content=Check this file" \
  -F "files=@/path/to/file.pdf"
```

---

## Environment Variables

### Backend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| SECRET_KEY | Django secret key | required |
| DEBUG | Debug mode | False |
| DB_NAME/USER/PASSWORD/HOST/PORT | PostgreSQL config | required |
| REDIS_URL | Redis connection URL | redis://redis:6379/0 |
| USE_S3 | Enable S3 storage | False |
| AWS_* | AWS credentials (if USE_S3=True) | - |
| JWT_ACCESS_TOKEN_LIFETIME | Minutes | 60 |
| JWT_REFRESH_TOKEN_LIFETIME | Days | 7 |

### Frontend (.env.local)

| Variable | Description |
|----------|-------------|
| NEXT_PUBLIC_API_URL | Backend API URL |
| NEXT_PUBLIC_WS_URL | WebSocket base URL |

---

## Features

- **Auth**: JWT register/login, token refresh, blacklist on logout
- **Teams**: Create, invite by email or link, role management (Owner/Admin/Member)
- **Channels**: Public/private channels per team
- **Chat**: Real-time messaging via WebSockets, typing indicators, read receipts, file uploads
- **DMs**: 1:1 direct messaging with user search
- **Meetings**: Create/join meeting rooms with camera/mic controls
- **Notifications**: Real-time push via WebSocket, unread badge
- **Dark Mode**: System-aware with manual toggle
- **Responsive**: Mobile-friendly layout
