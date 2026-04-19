const express = require('express');
const Message = require('../models/Message');
const auth = require('../middleware/auth');

const router = express.Router();

// Get conversation between two users
router.get('/:userId', auth, async (req, res) => {
  try {
    const currentUserId = req.user.userId;
    const otherUserId = req.params.userId;

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: otherUserId },
        { sender: otherUserId, receiver: currentUserId }
      ]
    })
    .sort({ createdAt: 1 })
    .populate('sender', 'username avatar')
    .populate('receiver', 'username avatar');

    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all conversations for current user
router.get('/', auth, async (req, res) => {
  try {
    const currentUserId = req.user.userId;

    // Get all messages where user is sender or receiver
    const messages = await Message.find({
      $or: [
        { sender: currentUserId },
        { receiver: currentUserId }
      ]
    })
    .sort({ createdAt: -1 })
    .populate('sender', 'username avatar isOnline')
    .populate('receiver', 'username avatar isOnline');

    // Group by conversation partner
    const conversations = {};
    messages.forEach(msg => {
      const partnerId = msg.sender._id.toString() === currentUserId 
        ? msg.receiver._id.toString() 
        : msg.sender._id.toString();
      
      const partner = msg.sender._id.toString() === currentUserId 
        ? msg.receiver 
        : msg.sender;

      if (!conversations[partnerId]) {
        conversations[partnerId] = {
          user: partner,
          lastMessage: msg.content,
          lastMessageTime: msg.createdAt,
          unreadCount: 0
        };
      }

      // Count unread messages
      if (msg.receiver._id.toString() === currentUserId && !msg.isRead) {
        conversations[partnerId].unreadCount++;
      }
    });

    const conversationsArray = Object.values(conversations);
    res.json(conversationsArray);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Mark messages as read
router.put('/:userId/read', auth, async (req, res) => {
  try {
    const currentUserId = req.user.userId;
    const otherUserId = req.params.userId;

    await Message.updateMany(
      {
        sender: otherUserId,
        receiver: currentUserId,
        isRead: false
      },
      {
        isRead: true,
        readAt: new Date()
      }
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
