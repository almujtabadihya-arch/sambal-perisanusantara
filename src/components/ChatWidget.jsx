import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import io from 'socket.io-client';

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [userId] = useState(() => {
    // Generate a random ID and keep it in session or state
    let uid = localStorage.getItem('chatUserId');
    if (!uid) {
      uid = 'USER-' + Math.floor(Math.random() * 1000000);
      localStorage.setItem('chatUserId', uid);
    }
    return uid;
  });

  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    // Connect to backend
    socketRef.current = io('');
    
    socketRef.current.on('connect', () => {
      socketRef.current.emit('join_chat', userId);
    });

    socketRef.current.on('chat_history', (history) => {
      if(history.length === 0) {
        setMessages([{ id: 1, sender: 'admin', text: 'Halo! Ada yang bisa kami bantu seputar Sambal Perisa Nusantara?' }]);
      } else {
        setMessages(history);
      }
    });

    socketRef.current.on('receive_message', (msg) => {
      setMessages(prev => [...prev, msg]);
      if (!isOpenRef.current) {
        setUnreadCount(c => c + 1);
      }
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, [userId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    socketRef.current.emit('send_message', {
      userId,
      text: input.trim(),
      sender: 'user'
    });
    
    setInput('');
  };

  return (
    <div className="chat-widget">
      <div className={`chat-window ${isOpen ? 'open' : ''}`}>
        <div className="chat-header">
          <MessageCircle size={24} />
          <div style={{flex: 1}}>
            <h4 style={{margin: 0, fontSize: '1.1rem'}}>Admin Sambal</h4>
            <span style={{fontSize: '0.8rem', opacity: 0.8}}>Online</span>
          </div>
          <button style={{background:'none', border:'none', color:'white', cursor:'pointer'}} onClick={() => setIsOpen(false)}>
            <X size={20} />
          </button>
        </div>
        
        <div className="chat-body">
          <div style={{display: 'flex', flexDirection: 'column'}}>
            {messages.map(msg => (
              <div key={msg.id} className={`chat-message ${msg.sender === 'admin' ? 'msg-seller' : 'msg-user'}`}>
                {msg.text}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <form className="chat-input-area" onSubmit={handleSend}>
          <input 
            type="text" 
            placeholder="Ketik pesan..." 
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" disabled={!input.trim()}>
            <Send size={18} />
          </button>
        </form>
      </div>

      {!isOpen && (
        <button className="chat-btn" onClick={() => { setIsOpen(true); setUnreadCount(0); }} style={{ position: 'relative' }}>
          <MessageCircle size={30} />
          {unreadCount > 0 && (
            <span style={{ 
              position: 'absolute', top: '-5px', right: '-5px', 
              background: '#fff', color: 'var(--primary-red)', borderRadius: '50%', 
              padding: '2px 7px', fontSize: '0.8rem', fontWeight: 'bold', border: '2px solid var(--primary-red)'
            }}>
              {unreadCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
