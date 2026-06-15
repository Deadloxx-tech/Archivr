import { createServer } from 'http';
import app from './src/app.js';
import connectDB from './src/config/db.js';
import { initSocket } from './src/config/socket.js';
import env from './src/config/env.js';

const startServer = async () => {
  // Connect to MongoDB
  await connectDB();

  // Create HTTP server
  const httpServer = createServer(app);

  // Initialize Socket.io
  initSocket(httpServer);

  // Start listening
  httpServer.listen(env.PORT, () => {
    console.log(`
🚀 Archivr Server is running!
📡 API:    http://localhost:${env.PORT}/api/v1
🔌 Socket: http://localhost:${env.PORT}
🌍 Env:    ${env.NODE_ENV}
    `);
  });
};

startServer().catch((err) => {
  console.error('💀 Failed to start server:', err);
  process.exit(1);
});
