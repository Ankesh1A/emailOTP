import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

const { PORT = 5000, MONGO_URI, JWT_SECRET, SMTP_USER, SMTP_PASS, CLIENT_URL = 'http://localhost:5173' } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('MONGO_URI and JWT_SECRET are required in .env');

const User = mongoose.model('User', new mongoose.Schema(
  { email: { type: String, unique: true, required: true } }, { timestamps: true }));

// MongoDB TTL index deletes the document after 5 minutes
const Otp = mongoose.model('Otp', new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  hash: String,
  attempts: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, expires: 300 },
}));

const mailer = SMTP_USER && SMTP_PASS
  ? nodemailer.createTransport({ service: 'gmail', auth: { user: SMTP_USER, pass: SMTP_PASS } })
  : null;

const app = express();
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

const cleanEmail = (v) => {
  const e = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
};

app.post('/api/auth/send-otp', async (req, res) => {
  const email = cleanEmail(req.body?.email);
  if (!email) return res.status(400).json({ message: 'Valid email daalo' });

  const old = await Otp.findOne({ email });
  if (old && Date.now() - old.createdAt < 60_000)
    return res.status(429).json({ message: '1 minute baad dobara try karo' });

  const otp = String(crypto.randomInt(100000, 1000000));
  await Otp.findOneAndUpdate(
    { email },
    { hash: await bcrypt.hash(otp, 10), attempts: 0, createdAt: new Date() },
    { upsert: true });

  try {
    if (mailer) {
      await mailer.sendMail({
        from: SMTP_USER, to: email, subject: 'Your login OTP',
        text: `Your OTP is ${otp}. It expires in 5 minutes.`,
      });
    } else if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV] OTP for ${email}: ${otp}`);
    } else {
      throw new Error('SMTP not configured');
    }
  } catch (err) {
    console.error(err.message);
    await Otp.deleteOne({ email });
    return res.status(500).json({ message: 'OTP bhej nahi paye' });
  }
  res.json({ message: 'OTP bhej diya gaya' });
});

app.post('/api/auth/verify-otp', async (req, res) => {
  const email = cleanEmail(req.body?.email);
  const otp = String(req.body?.otp ?? '');
  if (!email || !/^\d{6}$/.test(otp)) return res.status(400).json({ message: 'Email aur 6 digit OTP chahiye' });

  // count the attempt atomically so parallel guesses can't skip the limit
  const record = await Otp.findOneAndUpdate({ email }, { $inc: { attempts: 1 } }, { new: true });
  if (!record || Date.now() - record.createdAt > 300_000)
    return res.status(400).json({ message: 'OTP expire ho gaya, naya mangao' });
  if (record.attempts > 5) return res.status(429).json({ message: 'Bahut zyada attempts, naya OTP mangao' });
  if (!(await bcrypt.compare(otp, record.hash))) return res.status(400).json({ message: 'Galat OTP' });

  const used = await Otp.deleteOne({ _id: record._id, hash: record.hash });
  if (!used.deletedCount) return res.status(400).json({ message: 'OTP already use ho gaya' });

  const user = await User.findOneAndUpdate({ email }, { email }, { upsert: true, new: true });
  const token = jwt.sign({ id: user._id, email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { email } });
});

app.get('/api/auth/me', (req, res) => {
  try {
    const { email } = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET);
    res.json({ user: { email } });
  } catch {
    res.status(401).json({ message: 'Unauthorized' });
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
