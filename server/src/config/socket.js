import { Server } from 'socket.io';
import env from './env.js';

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join user-specific room for notifications
    socket.on('user:join', (userId) => {
      socket.join(`user:${userId}`);
      console.log(`👤 User ${userId} joined their room`);
    });

    // Join workspace room
    socket.on('workspace:join', (workspaceId) => {
      socket.join(`workspace:${workspaceId}`);
    });

    // Join channel room for messaging
    socket.on('channel:join', (channelId) => {
      socket.join(`channel:${channelId}`);
    });

    socket.on('channel:leave', (channelId) => {
      socket.leave(`channel:${channelId}`);
    });

    // Chat message
    socket.on('message:send', async (data) => {
      io.to(`channel:${data.channelId}`).emit('message:new', data);
    });

    // Typing indicator
    socket.on('channel:typing', (data) => {
      socket.to(`channel:${data.channelId}`).emit('channel:typing', {
        channelId: data.channelId,
        userId: data.userId,
        name: data.name,
      });
    });

    // Presence
    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};
