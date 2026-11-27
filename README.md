# Email OTP Login (React + Tailwind + Node + MongoDB)

Zaroorat: Node 20.19+ aur MongoDB (local ya Atlas).

## 1. Backend
    cd server
    npm install
    cp .env.example .env     # Windows: copy .env.example .env
    npm run dev

`.env` mein `MONGO_URI`, `JWT_SECRET`, aur `CLIENT_URL` set karo.
`CLIENT_URL` frontend ka origin hai aur backend CORS isi origin ko allow karta hai.

Gmail se OTP bhejne ke liye: Google Account me 2-Step Verification on karo,
App Password banao, aur SMTP_USER / SMTP_PASS me daalo.
Testing ke liye SMTP_USER aur SMTP_PASS khali chhod do: OTP server terminal me print hoga.

## 2. Frontend (naye terminal me)
    cd client
    npm install
    npm run dev

`client/.env` mein backend URL `VITE_BACKEND_URL` ke naam se set karo
(default: `http://localhost:5000`). Backend URL badalne ke baad frontend
dev server restart karo. Dono URLs deployed frontend/backend ke actual origins
se match hone chahiye.

Browser: http://localhost:5173

## Production se pehle
- NODE_ENV=production set karo
- Per-IP rate limit lagao (express-rate-limit)
- Token localStorage ki jagah httpOnly cookie me rakho
