import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import router from './routes';
import { dbService } from './services/db.service';

// Load Environment Variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Global Middleware
app.use(helmet({
  crossOriginResourcePolicy: false // Allow loading resource links in frontend
}));
app.use(cors({
  origin: '*', // Allow connections from Vite frontend locally
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' })); // support larger payload sizes for page content imports

// Healthcheck
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    database: dbService.isMongo() ? 'MongoDB' : 'JSON File Fallback (db.json)',
    time: new Date()
  });
});

// Mount routes
app.use('/api', router);

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error occurred.' });
});

// Initialize DB and Start Server
const startServer = async () => {
  const mongoUri = process.env.MONGO_URI;
  await dbService.connect(mongoUri);

  app.listen(PORT, () => {
    console.log(`🚀 2nd-Mind Backend Server running on port ${PORT}`);
    console.log(`📂 DB Mode: ${dbService.isMongo() ? 'MongoDB Atlas / Local' : 'Local JSON file (db.json)'}`);
  });
};

startServer().catch(err => {
  console.error('Critical server startup failure:', err);
  process.exit(1);
});
