import express from 'express';
import cookieParser from 'cookie-parser';
import { loadConfig } from './config';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import { initializeDatabase } from './database/init';

const app = express();
const config = loadConfig();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/config/database', (req, res) => {
  const config = loadConfig();
  res.json({
    host: config.database.host,
    user: config.database.user,
    password: config.database.password,
    database: config.database.database
  });
});

// Initialize database and start server
async function startServer() {
  try {
    await initializeDatabase();
    app.listen(config.server.port, () => {
      console.log(`Auth server running on port ${config.server.port}`);
    });
  } catch (error: any) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();

