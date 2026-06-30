require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors    = require('cors');

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

app.use('/api/shifts', require('./routes/shifts'));
app.get('/api/health', (_, res) => res.json({ ok: true }));

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/shift_scheduler')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(e  => console.log('⚠️  MongoDB:', e.message));

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`🚀 Backend on http://localhost:${PORT}`));
