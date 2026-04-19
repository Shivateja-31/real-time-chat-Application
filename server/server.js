require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const User = require('./models/User');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);

// Socket.io connection
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // User joins with their userId
  socket.on('user:join', async (userId) => {
    socket.userId = userId;
    socket.join(userId);
    
    // Update user online status
    await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
    
    // Notify others that user is online
    socket.broadcast.emit('user:online', userId);
  });

  // Send message
  socket.on('message:send', async (data) => {
    const { sender, receiver, content } = data;
    
    // Save message to database
    const Message = require('./models/Message');
    const message = new Message({ sender, receiver, content });
    await message.save();
    
    // Populate sender and receiver info
    await message.populate('sender', 'username avatar');
    await message.populate('receiver', 'username avatar');
    
    // Send to receiver
    io.to(receiver).emit('message:receive', message);
    
    // Send back to sender for confirmation
    io.to(sender).emit('message:sent', message);
  });

  // Mark messages as read
  socket.on('messages:read', async (data) => {
    const { sender, receiver } = data;
    const Message = require('./models/Message');
    
    await Message.updateMany(
      { sender, receiver, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    
    // Notify sender that messages were read
    io.to(sender).emit('messages:read', { receiver });
  });

  // Typing indicator
  socket.on('typing:start', (data) => {
    const { sender, receiver } = data;
    io.to(receiver).emit('typing:start', { sender });
  });

  socket.on('typing:stop', (data) => {
    const { sender, receiver } = data;
    io.to(receiver).emit('typing:stop', { sender });
  });

  // Disconnect
  socket.on('disconnect', async () => {
    console.log('User disconnected:', socket.id);
    
    if (socket.userId) {
      // Update user offline status
      await User.findByIdAndUpdate(socket.userId, { 
        isOnline: false, 
        lastSeen: new Date() 
      });
      
      // Notify others that user is offline
      socket.broadcast.emit('user:offline', socket.userId);
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
