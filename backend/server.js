const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// Cek server hidup
app.get('/', (req, res) => {
  res.json({ status: 'Chat server is running!' });
});

// Ambil riwayat pesan
app.get('/messages', async (req, res) => {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .order('created_at', { ascending: true })
    .limit(50);

  if (error) return res.status(500).json({ error });
  res.json(data);
});

// Socket.io realtime
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Kirim pesan
  socket.on('send_message', async (data) => {
    const { username, message } = data;

    // Simpan ke Supabase
    const { data: saved, error } = await supabase
      .from('messages')
      .insert([{ username, message }])
      .select()
      .single();

    if (!error) {
      // Broadcast ke semua user
      io.emit('receive_message', saved);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});