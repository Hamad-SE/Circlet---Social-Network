# Circlet — MERN Social Network (Task 4)

A full-fledged social networking platform built with MongoDB, Express, React, and Node.js, featuring real-time updates via Socket.IO.

## Features (Task 4 Requirements)
- **User profiles** — name, username, bio, avatar, cover photo
- **Posts** — text + image/video URLs, with public/friends visibility
- **Comments & Likes** — like/unlike posts, comment threads
- **Friend requests** — send, accept, decline, remove friends (auto-accepts mutual requests)
- **Real-time updates** — new posts, likes, and comments broadcast live via WebSockets (Socket.IO)
- **Notifications** — like, comment, friend request, and friend accept notifications, delivered live
- **Privacy settings** — profile visibility (public / friends / private), optional email visibility
- **Multimedia sharing** — image and video URLs in posts and profile cover/avatar

## Stack
- **MongoDB** + Mongoose — users, posts (with embedded comments), notifications
- **Express** + JWT auth + bcrypt password hashing
- **Socket.IO** — real-time post updates and notifications, authenticated via JWT
- **React (Vite)** + React Router + Axios

## Project Structure
```
social-app-mern/
├── server/
│   ├── models/        User.js, Post.js, Notification.js
│   ├── routes/         auth.js, users.js, posts.js, notifications.js
│   ├── middleware/      auth.js (JWT verification)
│   ├── socket/           index.js (Socket.IO auth + rooms)
│   ├── server.js
│   └── .env.example
└── client/
    ├── src/
    │   ├── context/       AuthContext.jsx, SocketContext.jsx
    │   ├── components/    TopNav, PostCard, PostComposer, Avatar, LeftSidebar, RightSidebar
    │   ├── pages/          Login, Register, Home, Profile
    │   ├── App.jsx, api.js, index.css
    └── vite.config.js
```

## Setup

### 1. Backend
```bash
cd server
npm install
cp .env.example .env     # set MONGO_URI and a strong JWT_SECRET
npm run dev
```
Runs on `http://localhost:5000` (REST API + Socket.IO).

### 2. Frontend
```bash
cd client
npm install
npm run dev
```
Runs on `http://localhost:5173`. Proxies `/api` and `/socket.io` to the backend.

## API Overview

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login, returns JWT |
| GET  | /api/auth/me | Current user (requires auth) |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/users/search?q= | Search users by name/username |
| GET | /api/users/:id | View profile (respects privacy) |
| PUT | /api/users/me | Update profile/privacy |
| POST | /api/users/:id/friend-request | Send/auto-accept friend request |
| POST | /api/users/:id/friend-accept | Accept incoming request |
| DELETE | /api/users/:id/friend | Remove friend / cancel / decline request |

### Posts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/posts | Feed (own + friends' + public posts) |
| GET | /api/posts/user/:userId | Posts by a user |
| POST | /api/posts | Create post |
| DELETE | /api/posts/:id | Delete own post |
| PUT | /api/posts/:id/like | Toggle like |
| POST | /api/posts/:id/comment | Add comment |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/notifications | List notifications |
| PUT | /api/notifications/read-all | Mark all as read |
| PUT | /api/notifications/:id/read | Mark one as read |

## Real-Time Events (Socket.IO)
- `newPost` — broadcast when any user creates a post
- `postUpdated` — broadcast when a post is liked/commented
- `notification` — sent privately to the relevant user's room (`user:<id>`) for likes, comments, friend requests, and friend acceptances

## Notes
- All API routes except auth require `Authorization: Bearer <token>`.
- Socket connections authenticate via JWT passed in `socket.handshake.auth.token`.
- Media is shared via URLs; integrate a file upload service (e.g. Cloudinary, S3) for direct uploads if needed.
