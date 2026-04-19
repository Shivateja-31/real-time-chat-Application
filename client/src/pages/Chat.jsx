import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card } from '../components/Card';
import { 
  Send, 
  LogOut, 
  Users, 
  MoreVertical, 
  Search,
  Circle,
  Check,
  CheckCheck
} from 'lucide-react';

let socket;

export const Chat = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [conversations, setConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [typingUsers, setTypingUsers] = useState({});
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    // Initialize socket
    socket = io('http://localhost:5000');

    socket.emit('user:join', user.id);

    // Fetch users
    fetchUsers();
    fetchConversations();

    // Socket event listeners
    socket.on('message:receive', (message) => {
      if (selectedUser && (
        message.sender._id === selectedUser._id || 
        message.receiver._id === selectedUser._id
      )) {
        setMessages(prev => [...prev, message]);
      }
      fetchConversations();
    });

    socket.on('message:sent', (message) => {
      if (selectedUser && (
        message.sender._id === selectedUser._id || 
        message.receiver._id === selectedUser._id
      )) {
        setMessages(prev => [...prev, message]);
      }
      fetchConversations();
    });

    socket.on('messages:read', ({ receiver }) => {
      if (selectedUser && selectedUser._id === receiver) {
        setMessages(prev => prev.map(msg => 
          msg.sender._id === user.id ? { ...msg, isRead: true } : msg
        ));
      }
    });

    socket.on('typing:start', ({ sender }) => {
      setTypingUsers(prev => ({ ...prev, [sender]: true }));
    });

    socket.on('typing:stop', ({ sender }) => {
      setTypingUsers(prev => ({ ...prev, [sender]: false }));
    });

    socket.on('user:online', (userId) => {
      setUsers(prev => prev.map(u => 
        u._id === userId ? { ...u, isOnline: true } : u
      ));
      setConversations(prev => prev.map(c => 
        c.user._id === userId ? { ...c, user: { ...c.user, isOnline: true } } : c
      ));
    });

    socket.on('user:offline', (userId) => {
      setUsers(prev => prev.map(u => 
        u._id === userId ? { ...u, isOnline: false } : u
      ));
      setConversations(prev => prev.map(c => 
        c.user._id === userId ? { ...c, user: { ...c.user, isOnline: false } } : c
      ));
    });

    return () => {
      socket.disconnect();
    };
  }, [token, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/auth/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchConversations = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/messages', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setConversations(data);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  };

  const fetchMessages = async (userId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/messages/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setMessages(data);
      
      // Mark messages as read
      await fetch(`http://localhost:5000/api/messages/${userId}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      
      socket.emit('messages:read', { sender: user.id, receiver: userId });
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleUserSelect = (selectedUser) => {
    setSelectedUser(selectedUser);
    fetchMessages(selectedUser._id);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    socket.emit('message:send', {
      sender: user.id,
      receiver: selectedUser._id,
      content: newMessage
    });

    setNewMessage('');
    setIsTyping(false);
  };

  const handleTyping = () => {
    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing:start', {
        sender: user.id,
        receiver: selectedUser._id
      });
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit('typing:stop', {
        sender: user.id,
        receiver: selectedUser._id
      });
    }, 1000);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTime = (date) => {
    const d = new Date(date);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-gray-900">Messages</h1>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto">
          {conversations.length > 0 && (
            <div className="p-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase px-3 py-2">
                Recent Chats
              </h3>
              {conversations.map((conv) => (
                <button
                  key={conv.user._id}
                  onClick={() => handleUserSelect(conv.user)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors ${
                    selectedUser?._id === conv.user._id ? 'bg-primary-50' : ''
                  }`}
                >
                  <div className="relative">
                    <div className="w-12 h-12 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-semibold">
                      {conv.user.username.charAt(0).toUpperCase()}
                    </div>
                    {conv.user.isOnline && (
                      <Circle className="w-3 h-3 text-green-500 absolute bottom-0 right-0 fill-current" />
                    )}
                  </div>
                  <div className="flex-1 text-left">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-900">{conv.user.username}</span>
                      <span className="text-xs text-gray-500">{formatTime(conv.lastMessageTime)}</span>
                    </div>
                    <p className="text-sm text-gray-500 truncate">{conv.lastMessage}</p>
                  </div>
                  {conv.unreadCount > 0 && (
                    <div className="w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center">
                      <span className="text-xs text-white font-medium">{conv.unreadCount}</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* All Users */}
          <div className="p-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase px-3 py-2">
              All Users
            </h3>
            {filteredUsers.map((u) => (
              <button
                key={u._id}
                onClick={() => handleUserSelect(u)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors ${
                  selectedUser?._id === u._id ? 'bg-primary-50' : ''
                }`}
              >
                <div className="relative">
                  <div className="w-12 h-12 bg-gradient-to-br from-gray-400 to-gray-600 rounded-full flex items-center justify-center text-white font-semibold">
                    {u.username.charAt(0).toUpperCase()}
                  </div>
                  {u.isOnline && (
                    <Circle className="w-3 h-3 text-green-500 absolute bottom-0 right-0 fill-current" />
                  )}
                </div>
                <div className="flex-1 text-left">
                  <span className="font-medium text-gray-900">{u.username}</span>
                  <p className="text-sm text-gray-500">{u.email}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedUser ? (
          <>
            {/* Chat Header */}
            <div className="bg-white border-b border-gray-200 p-4 flex items-center gap-4">
              <div className="relative">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-semibold">
                  {selectedUser.username.charAt(0).toUpperCase()}
                </div>
                {selectedUser.isOnline && (
                  <Circle className="w-3 h-3 text-green-500 absolute bottom-0 right-0 fill-current" />
                )}
              </div>
              <div className="flex-1">
                <h2 className="font-semibold text-gray-900">{selectedUser.username}</h2>
                <p className="text-sm text-gray-500">
                  {selectedUser.isOnline ? 'Online' : 'Offline'}
                </p>
              </div>
              <Button variant="ghost" size="sm">
                <MoreVertical className="w-5 h-5" />
              </Button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.map((msg) => {
                const isOwn = msg.sender._id === user.id;
                return (
                  <div
                    key={msg._id}
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-2 rounded-2xl ${
                        isOwn
                          ? 'bg-primary-600 text-white rounded-br-md'
                          : 'bg-white text-gray-900 rounded-bl-md shadow'
                      }`}
                    >
                      <p>{msg.content}</p>
                      <div className="flex items-center justify-end gap-1 mt-1">
                        <span className="text-xs opacity-70">{formatTime(msg.createdAt)}</span>
                        {isOwn && (
                          <>
                            {msg.isRead ? (
                              <CheckCheck className="w-4 h-4 text-primary-200" />
                            ) : (
                              <Check className="w-4 h-4 text-primary-200" />
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {typingUsers[selectedUser._id] && (
                <div className="flex justify-start">
                  <div className="bg-white px-4 py-2 rounded-2xl rounded-bl-md shadow">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="bg-white border-t border-gray-200 p-4">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => {
                    setNewMessage(e.target.value);
                    handleTyping();
                  }}
                  className="flex-1"
                />
                <Button type="submit" disabled={!newMessage.trim()}>
                  <Send className="w-5 h-5" />
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <Card className="text-center max-w-md">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Select a conversation
              </h2>
              <p className="text-gray-600">
                Choose a user from the sidebar to start chatting
              </p>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};
