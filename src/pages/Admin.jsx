import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';

export default function Admin() {
  const [token, setToken] = useState(localStorage.getItem('adminToken'));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [orders, setOrders] = useState([]);
  
  // -- Chat States --
  const [activeChats, setActiveChats] = useState({});
  const [selectedUser, setSelectedUser] = useState(null);
  const [chatInput, setChatInput] = useState('');

  const socketRef = useRef(null);
  const chatEndRef = useRef(null);

  // -- Initialization --
  useEffect(() => {
    if (token) {
      fetchOrders();

      // Connect Socket
      socketRef.current = io('');
      
      socketRef.current.on('connect', () => {
        socketRef.current.emit('admin_join');
      });

      socketRef.current.on('active_chats_update', (chats) => {
        setActiveChats(chats);
      });

      socketRef.current.on('receive_message', (msgData) => {
        setActiveChats(prev => {
          const newChats = { ...prev };
          if (!newChats[msgData.userId]) newChats[msgData.userId] = [];
          
          // Verify if it's already there to avoid dupes purely in UI update
          const exists = newChats[msgData.userId].find(m => m.id === msgData.id);
          if(!exists) {
              newChats[msgData.userId].push(msgData);
          }
          return newChats;
        });
      });

      return () => {
        socketRef.current.disconnect();
      };
    }
  }, [token]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChats, selectedUser]);


  // -- API Calls --
  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      setOrders(data);
    } catch (err) {
      console.error(err);
    }
  };

  const updateStatus = async (id, newStatus) => {
    try {
      await fetch(`/api/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetchOrders(); 
    } catch (err) {
      alert('Gagal mengubah status');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        localStorage.setItem('adminToken', data.token);
      } else alert(data.error);
    } catch (err) {
      alert('Gagal terhubung ke Server.');
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !selectedUser) return;

    socketRef.current.emit('send_message', {
      userId: selectedUser,
      text: chatInput.trim(),
      sender: 'admin'
    });
    setChatInput('');
  };

  // -- Render Login --
  if (!token) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5' }}>
        <form onSubmit={handleLogin} style={{ background: '#fff', padding: '2rem', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', width: '100%', maxWidth: '400px' }}>
          <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: '#ff5722' }}>Akses Admin Terpadu</h2>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input type="text" className="form-input" required value={username} onChange={e => setUsername(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" className="form-input" required value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Masuk Platform</button>
        </form>
      </div>
    );
  }

  // -- Render Dashboard --
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f9f9f9', padding: '1rem', gap: '1rem' }}>
      
      {/* 1. Manajemen Pesanan */}
      <div style={{ flex: 2, background: '#fff', borderRadius: '8px', padding: '1.5rem', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>Manajemen Pesanan</h2>
          <button onClick={() => { setToken(null); localStorage.removeItem('adminToken'); }} className="btn" style={{ background: '#eee', color: '#333' }}>Log Out</button>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#ff5722', color: '#fff' }}>
              <th style={{ padding: '0.8rem' }}>Order ID</th>
              <th style={{ padding: '0.8rem' }}>Pembeli</th>
              <th style={{ padding: '0.8rem' }}>Total</th>
              <th style={{ padding: '0.8rem' }}>Status</th>
              <th style={{ padding: '0.8rem' }}>Ubah Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && <tr><td colSpan="5" style={{ padding: '1rem', textAlign: 'center' }}>Kosong</td></tr>}
            {orders.map(o => (
              <tr key={o.id} style={{ borderBottom: '1px solid #ddd' }}>
                 <td style={{ padding: '0.8rem' }}><strong>{o.id}</strong></td>
                 <td style={{ padding: '0.8rem' }}>{o.customer.name}</td>
                 <td style={{ padding: '0.8rem' }}>Rp {o.totalAmount.toLocaleString('id-ID')}</td>
                 <td style={{ padding: '0.8rem' }}>
                   <span style={{ padding: '0.2rem 0.5rem', borderRadius: '4px', background: '#fff3cd', fontSize: '0.8rem' }}>{o.status}</span>
                 </td>
                 <td style={{ padding: '0.8rem' }}>
                    <select value={o.status} onChange={(e) => updateStatus(o.id, e.target.value)}>
                      <option value="Menunggu Pembayaran">Menunggu</option>
                      <option value="Sedang Diproses">Diproses</option>
                      <option value="Sedang Dikemas">Dikemas</option>
                      <option value="Sedang Kurir / Dikirim">Dikirim</option>
                      <option value="Selesai">Selesai</option>
                    </select>
                 </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 2. Live Chat Panel */}
      <div style={{ flex: 1, background: '#fff', borderRadius: '8px', padding: '1rem', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ marginBottom: '1rem', color: '#ff5722' }}>Live Chat (Pelanggan)</h2>
        
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
          {Object.keys(activeChats).length === 0 && <span style={{fontSize: '0.9rem', color: '#888'}}>Belum ada obrolan</span>}
          {Object.keys(activeChats).map(uid => (
             <button 
                key={uid} 
                onClick={() => setSelectedUser(uid)}
                style={{
                  padding: '0.5rem',
                  background: selectedUser === uid ? '#ff5722' : '#eee',
                  color: selectedUser === uid ? '#fff' : '#333',
                  border: 'none', borderRadius: '4px', cursor: 'pointer', whiteSpace: 'nowrap'
                }}
             >
               {uid.substring(0, 10)}...
             </button>
          ))}
        </div>

        <div style={{ flex: 1, background: '#f5f5f5', borderRadius: '8px', padding: '1rem', overflowY: 'auto', marginBottom: '1rem', maxHeight: '400px' }}>
          {!selectedUser ? (
            <div style={{ textAlign: 'center', color: '#888', marginTop: '50%' }}>Pilih pelanggan di atas untuk membalas pesan.</div>
          ) : (
             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
               {activeChats[selectedUser]?.map(msg => (
                  <div key={msg.id} style={{ 
                    alignSelf: msg.sender === 'admin' ? 'flex-end' : 'flex-start',
                    background: msg.sender === 'admin' ? '#ff5722' : '#e0e0e0',
                    color: msg.sender === 'admin' ? '#fff' : '#333',
                    padding: '0.5rem 1rem', borderRadius: '15px', maxWidth: '80%'
                  }}>
                    {msg.text}
                  </div>
               ))}
               <div ref={chatEndRef} />
             </div>
          )}
        </div>

        <form onSubmit={handleSendChat} style={{ display: 'flex', gap: '0.5rem' }}>
          <input 
            type="text" 
            placeholder={selectedUser ? "Balas pesan..." : "Pilih pelanggan dulu"} 
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            disabled={!selectedUser}
            className="form-input"
            style={{ flex: 1, padding: '0.6rem' }}
          />
          <button type="submit" className="btn btn-primary" disabled={!selectedUser || !chatInput.trim()}>
            Kirim
          </button>
        </form>

      </div>
    </div>
  );
}
