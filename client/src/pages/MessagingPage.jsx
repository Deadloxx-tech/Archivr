import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { channelService } from '../services/services';
import { HiOutlinePaperAirplane, HiOutlinePlus, HiOutlineX } from 'react-icons/hi';
import toast from 'react-hot-toast';
import './MessagingPage.css';

export default function MessagingPage() {
  const { currentWorkspace } = useAuth();
  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const loadChannels = async () => {
      try {
        const res = await channelService.getAll({ workspaceId: currentWorkspace?._id });
        const ch = res.data.data.channels;
        setChannels(ch);
        if (ch.length > 0) {
          setActiveChannel((prev) => prev || ch[0]);
          const msgRes = await channelService.getMessages(ch[0]._id);
          setMessages(msgRes.data.data.messages);
        }
      } catch { /* ignore */ }
    };
    loadChannels();
  }, [currentWorkspace, reloadKey]);

  const loadMessages = async (channelId) => {
    try {
      const res = await channelService.getMessages(channelId);
      setMessages(res.data.data.messages);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch { /* ignore */ }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChannel) return;
    try {
      const res = await channelService.sendMessage(activeChannel._id, { content: newMessage });
      setMessages((prev) => [...prev, res.data.data.message]);
      setNewMessage('');
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch { toast.error('Failed to send'); }
  };

  const handleCreateChannel = async (e) => {
    e.preventDefault();
    try {
      await channelService.create({ workspaceId: currentWorkspace?._id, name: channelName, type: 'public' });
      setShowCreateChannel(false);
      setChannelName('');
      setReloadKey((k) => k + 1);
      toast.success('Channel created!');
    } catch (err) { toast.error(err.response?.data?.error?.message || 'Failed'); }
  };

  const selectChannel = (ch) => {
    setActiveChannel(ch);
    loadMessages(ch._id);
  };

  return (
    <div className="messaging-page fade-in">
      {/* Channel List */}
      <div className="channel-panel">
        <div className="channel-panel-header">
          <h2>Messages</h2>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowCreateChannel(true)}><HiOutlinePlus /></button>
        </div>
        <div className="channel-list">
          {channels.map((ch) => (
            <div key={ch._id} className={`channel-item ${activeChannel?._id === ch._id ? 'active' : ''}`} onClick={() => selectChannel(ch)}>
              <span className="channel-hash">#</span>
              <div className="channel-info">
                <span className="channel-name">{ch.name}</span>
                {ch.lastMessage && <span className="channel-preview">{ch.lastMessage.content?.slice(0, 40)}</span>}
              </div>
            </div>
          ))}
        </div>

        {showCreateChannel && (
          <div className="modal-overlay" onClick={() => setShowCreateChannel(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2>Create Channel</h2><button className="btn btn-ghost btn-icon" onClick={() => setShowCreateChannel(false)}><HiOutlineX /></button></div>
              <form onSubmit={handleCreateChannel} className="task-form">
                <div className="form-group"><label>Channel Name</label><input placeholder="general" value={channelName} onChange={(e) => setChannelName(e.target.value)} required /></div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Create Channel</button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Chat Area */}
      <div className="chat-panel">
        {activeChannel ? (
          <>
            <div className="chat-header">
              <span className="channel-hash">#</span>
              <h3>{activeChannel.name}</h3>
              <span className="member-count">{activeChannel.memberIds?.length || 0} members</span>
            </div>
            <div className="chat-messages">
              {messages.map((msg) => (
                <div key={msg._id} className={`message ${msg.type === 'system' ? 'system' : ''}`}>
                  {msg.type !== 'system' && (
                    <div className="avatar avatar-sm">{msg.senderId?.name?.[0] || 'U'}</div>
                  )}
                  <div className="message-body">
                    {msg.type !== 'system' && (
                      <div className="message-meta">
                        <strong>{msg.senderId?.name || 'Unknown'}</strong>
                        <span className="message-time">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    )}
                    <p className={msg.type === 'system' ? 'system-text' : ''}>{msg.content}</p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <form className="chat-input" onSubmit={handleSend}>
              <input placeholder="Type a message..." value={newMessage} onChange={(e) => setNewMessage(e.target.value)} />
              <button type="submit" className="btn btn-primary btn-icon"><HiOutlinePaperAirplane /></button>
            </form>
          </>
        ) : (
          <div className="no-channel"><p>Select a channel to start chatting</p></div>
        )}
      </div>
    </div>
  );
}
