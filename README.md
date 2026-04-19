# Real-Time Chat Application

A modern, full-featured real-time chat application built with the MERN stack (MongoDB, Express, React, Node.js) and Socket.io.

## Features

- 🎨 **Beautiful Modern UI** - Clean, responsive design with smooth animations
- 💬 **Real-time Messaging** - Instant message delivery using Socket.io
- 👥 **User Management** - User registration, authentication, and online status
- 🔔 **Typing Indicators** - See when someone is typing
- ✅ **Read Receipts** - Message read status with checkmarks
- 🔍 **Search Users** - Easily find and connect with other users
- 📱 **Responsive Design** - Works seamlessly on desktop and mobile
- 🔒 **Secure Authentication** - JWT-based authentication with bcrypt password hashing

## Tech Stack

### Frontend
- React 18
- Vite
- TailwindCSS
- Socket.io Client
- React Router
- Lucide React (Icons)

### Backend
- Node.js
- Express
- MongoDB
- Socket.io
- JWT (JSON Web Tokens)
- bcryptjs

## Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local instance or MongoDB Atlas)
- npm or yarn

### Backend Setup

1. Navigate to the server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the server directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/chat-app
JWT_SECRET=your_jwt_secret_key_here
CLIENT_URL=http://localhost:5173
```

4. Start the server:
```bash
npm run dev
```

The server will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to the client directory (in a new terminal):
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## Usage

1. Open your browser and navigate to `http://localhost:5173`
2. Register a new account or login with existing credentials
3. Select a user from the sidebar to start chatting
4. Send and receive messages in real-time

## Project Structure

```
mern-chat-app/
├── server/
│   ├── models/
│   │   ├── User.js
│   │   └── Message.js
│   ├── routes/
│   │   ├── auth.js
│   │   └── messages.js
│   ├── middleware/
│   │   └── auth.js
│   ├── .env
│   ├── package.json
│   └── server.js
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Button.jsx
│   │   │   ├── Input.jsx
│   │   │   └── Card.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   └── Chat.jsx
│   │   ├── utils/
│   │   │   └── cn.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `GET /api/auth/users` - Get all users

### Messages
- `GET /api/messages/:userId` - Get conversation with specific user
- `GET /api/messages` - Get all conversations
- `PUT /api/messages/:userId/read` - Mark messages as read

## Socket Events

### Client → Server
- `user:join` - Join socket room with user ID
- `message:send` - Send a new message
- `messages:read` - Mark messages as read
- `typing:start` - Start typing indicator
- `typing:stop` - Stop typing indicator

### Server → Client
- `message:receive` - Receive a new message
- `message:sent` - Confirmation of sent message
- `messages:read` - Messages read notification
- `typing:start` - User started typing
- `typing:stop` - User stopped typing
- `user:online` - User came online
- `user:offline` - User went offline

## Deployment

### Frontend (Vercel)
1. Push code to GitHub
2. Import project in Vercel
3. Configure build settings:
   - Framework: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add environment variables:
   - `VITE_API_URL` (your backend URL)

### Backend (Render/Heroku)
1. Push code to GitHub
2. Create new project on Render/Heroku
3. Connect repository
4. Add environment variables:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `CLIENT_URL`
5. Deploy

## License

This project is open source and available under the MIT License.
