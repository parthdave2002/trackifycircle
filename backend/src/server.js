require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const initSockets = require('./sockets');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
app.set('io', io);

app.get('/health', (_, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/location', require('./routes/location'));
app.use('/api/places', require('./routes/places'));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });

initSockets(io);
const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => server.listen(PORT, '0.0.0.0', () => console.log(`API running on port ${PORT}`)))
  .catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });
