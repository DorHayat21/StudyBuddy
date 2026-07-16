// Load environment variables from .env before any other configuration is used
require('dotenv').config();

// Core framework and networking dependencies
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

// Database connection and API route modules
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const groupRoutes = require('./routes/groupRoutes');
const postRoutes = require('./routes/postRoutes');
const userRoutes = require('./routes/userRoutes');

// Initialize Express and wrap it in an HTTP server so Socket.IO can share the same port
const app = express();
const server = http.createServer(app);

// Real-time chat: Socket.IO attached to the HTTP server with CORS matching the REST API
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST'],
  },
});

// In-memory chat history — store only the latest 200 messages per group (not persisted to MongoDB)
const groupChatHistory = new Map();
const MAX_MESSAGES_PER_GROUP = 200;

const getGroupRoom = (groupId) => `group:${groupId}`;

// Append a message to a group's history and drop the oldest when the cap is exceeded
const appendChatMessage = (groupId, message) => {
  const key = groupId.toString();
  if (!groupChatHistory.has(key)) {
    groupChatHistory.set(key, []);
  }
  const history = groupChatHistory.get(key);
  history.push(message);
  if (history.length > MAX_MESSAGES_PER_GROUP) {
    history.shift();
  }
  return message;
};

// Connect to MongoDB before accepting requests
connectDB();

// Register application middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
    credentials: true,
  })
);
// Allow larger JSON payloads so base64 profile pictures / attachments can be uploaded
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check — used by clients and monitoring to verify the API is reachable
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'StudyBuddy API is running',
    timestamp: new Date().toISOString(),
  });
});

// Mount REST API routes under /api
app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/users', userRoutes);

// ─── Socket.IO group chat ───────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);
  socket.data.joinedGroupId = null;

  // Join a group room, send recent chat history, and notify other members
  socket.on('join_group', ({ groupId, user }) => {
    try {
      if (!groupId || !user?.id || !user?.name) {
        socket.emit('chat_error', { message: 'נתוני הצטרפות לצ\'אט חסרים' });
        return;
      }

      // Leave any previously joined room so a socket belongs to at most one group chat
      if (socket.data.joinedGroupId) {
        socket.leave(getGroupRoom(socket.data.joinedGroupId));
      }

      const room = getGroupRoom(groupId);
      socket.join(room);
      socket.data.joinedGroupId = groupId.toString();
      socket.data.user = user;

      const history = groupChatHistory.get(groupId.toString()) || [];
      socket.emit('chat_history', { messages: history });

      socket.to(room).emit('user_joined', {
        userName: user.name,
        message: `${user.name} הצטרף/ה לצ'אט`,
        createdAt: new Date().toISOString(),
      });

      console.log(`${user.name} joined room ${room}`);
    } catch (error) {
      console.error('join_group error:', error);
      socket.emit('chat_error', { message: 'שגיאה בהצטרפות לצ\'אט' });
    }
  });

  // Validate, persist in memory, and broadcast a new chat message to the room
  socket.on('send_message', ({ groupId, text, user }) => {
    try {
      if (!groupId || !user?.id || !user?.name) {
        socket.emit('chat_error', { message: 'נתוני הודעה חסרים' });
        return;
      }

      const trimmed = text?.trim();
      if (!trimmed) {
        socket.emit('chat_error', { message: 'לא ניתן לשלוח הודעה ריקה' });
        return;
      }

      if (trimmed.length > 1000) {
        socket.emit('chat_error', { message: 'ההודעה ארוכה מדי (מקסימום 1000 תווים)' });
        return;
      }

      const message = {
        id: `${Date.now()}-${socket.id}`,
        groupId: groupId.toString(),
        text: trimmed,
        user: { id: user.id, name: user.name },
        createdAt: new Date().toISOString(),
      };

      appendChatMessage(groupId, message);
      io.to(getGroupRoom(groupId)).emit('new_message', message);
    } catch (error) {
      console.error('send_message error:', error);
      socket.emit('chat_error', { message: 'שגיאה בשליחת הודעה' });
    }
  });

  // Explicit leave — notify remaining members in the room
  socket.on('leave_group', ({ groupId }) => {
    try {
      const id = groupId?.toString() || socket.data.joinedGroupId;
      if (!id) return;

      const room = getGroupRoom(id);
      const userName = socket.data.user?.name;
      socket.leave(room);
      socket.data.joinedGroupId = null;

      if (userName) {
        socket.to(room).emit('user_left', {
          userName,
          message: `${userName} יצא/ה מהצ'אט`,
          createdAt: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('leave_group error:', error);
    }
  });

  // Relay typing indicators to other members without storing them
  socket.on('typing', ({ groupId, userName, isTyping }) => {
    if (!groupId || !userName) return;
    socket.to(getGroupRoom(groupId)).emit('user_typing', { userName, isTyping: !!isTyping });
  });

  // On disconnect, announce leave if the socket was still in a group room
  socket.on('disconnect', () => {
    const groupId = socket.data.joinedGroupId;
    const userName = socket.data.user?.name;

    if (groupId && userName) {
      socket.to(getGroupRoom(groupId)).emit('user_left', {
        userName,
        message: `${userName} יצא/ה מהצ'אט`,
        createdAt: new Date().toISOString(),
      });
    }

    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Catch unmatched routes and return a consistent 404 JSON response
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'הנתיב המבוקש לא נמצא',
  });
});

// Global error handler — prevents unhandled errors from crashing the process
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'שגיאת שרת פנימית',
  });
});

const PORT = process.env.PORT || 5000;

// Start listening for HTTP and WebSocket connections
server.listen(PORT, () => {
  console.log(`StudyBuddy server running on port ${PORT}`);
});

module.exports = { app, io };
