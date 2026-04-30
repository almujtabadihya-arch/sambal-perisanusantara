import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { createServer } from 'http';
import { Server } from 'socket.io';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST", "PUT", "DELETE"] }
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('🚀 Connected to MongoDB Cloud!'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// Schemas
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});
const User = mongoose.models.User || mongoose.model('User', userSchema);

const orderSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  date: { type: String, required: true },
  status: { type: String, required: true },
  customer: { name: String, phone: String, address: String, postalCode: String },
  items: Array,
  totalAmount: Number,
  adminNotes: String,
  history: [{ status: String, date: String, notes: String }]
});
const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);

app.use(cors());
app.use(express.json());

// Routes
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'admin123') {
    res.json({ token: 'mock-admin-token-123' });
  } else {
    res.status(401).json({ error: 'Username atau password salah!' });
  }
});

app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'Email sudah terdaftar!' });
    const newUser = new User({ name, email, password });
    await newUser.save();
    res.status(201).json({ message: 'Registrasi berhasil', user: { name: newUser.name, email: newUser.email } });
  } catch (err) { res.status(500).json({ error: 'Internal Server Error' }); }
});

app.post('/api/userlogin', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: 'Email tidak terdaftar!' });
    if (user.password !== password) return res.status(401).json({ error: 'Password salah!' });
    res.json({ message: 'Login berhasil', user: { name: user.name, email: user.email } });
  } catch (err) { res.status(500).json({ error: 'Internal Server Error' }); }
});

app.post('/api/orders', async (req, res) => {
  try {
    const newOrder = new Order({
      id: 'ORD-' + Date.now(),
      date: new Date().toISOString(),
      status: 'Menunggu Pembayaran',
      history: [{ status: 'Menunggu Pembayaran', date: new Date().toISOString(), notes: 'Pesanan berhasil dibuat.' }],
      ...req.body
    });
    await newOrder.save();
    res.status(201).json({ message: 'Order berhasil dibuat', orderId: newOrder.id, ...newOrder.toObject() });
  } catch (err) { res.status(500).json({ error: 'Gagal membuat order' }); }
});

app.get('/api/orders', async (req, res) => {
  try {
    const orders = await Order.find().sort({ _id: -1 });
    res.json(orders);
  } catch (err) { res.status(500).json({ error: 'Gagal mengambil data orders' }); }
});

app.get('/api/orders/:id', async (req, res) => {
  try {
    const order = await Order.findOne({ id: req.params.id });
    if (order) res.json(order);
    else res.status(404).json({ error: 'Order tidak ditemukan' });
  } catch (err) { res.status(500).json({ error: 'Internal Server Error' }); }
});

app.put('/api/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;
    const order = await Order.findOne({ id });
    if (!order) return res.status(404).json({ error: 'Order tidak ditemukan' });
    if (status) order.status = status;
    if (adminNotes !== undefined) order.adminNotes = adminNotes;
    order.history.unshift({ status: status || order.status, date: new Date().toISOString(), notes: adminNotes || '' });
    await order.save();
    res.json({ message: 'Status order berhasil diperbarui' });
  } catch (err) { res.status(500).json({ error: 'Gagal update status' }); }
});

app.delete('/api/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Order.deleteOne({ id });
    res.json({ message: 'Pesanan berhasil dihapus' });
  } catch (err) { res.status(500).json({ error: 'Gagal menghapus order' }); }
});

export default app;
