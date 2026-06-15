"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const routes_1 = __importDefault(require("./routes"));
const db_service_1 = require("./services/db.service");
// Load Environment Variables
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
// Global Middleware
app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: false // Allow loading resource links in frontend
}));
app.use((0, cors_1.default)({
    origin: '*', // Allow connections from Vite frontend locally
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use((0, morgan_1.default)('dev'));
app.use(express_1.default.json({ limit: '10mb' })); // support larger payload sizes for page content imports
// Healthcheck
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        database: db_service_1.dbService.isMongo() ? 'MongoDB' : 'JSON File Fallback (db.json)',
        time: new Date()
    });
});
// Mount routes
app.use('/api', routes_1.default);
// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error occurred.' });
});
// Initialize DB and Start Server
const startServer = async () => {
    const mongoUri = process.env.MONGO_URI;
    await db_service_1.dbService.connect(mongoUri);
    app.listen(PORT, () => {
        console.log(`🚀 2nd-Mind Backend Server running on port ${PORT}`);
        console.log(`📂 DB Mode: ${db_service_1.dbService.isMongo() ? 'MongoDB Atlas / Local' : 'Local JSON file (db.json)'}`);
    });
};
startServer().catch(err => {
    console.error('Critical server startup failure:', err);
    process.exit(1);
});
