# Email OTP Login (React + Tailwind + Node + MongoDB)

Zaroorat: Node 20.19+ aur MongoDB (local ya Atlas).

## 1. Backend
    cd server
    npm install
    copy .env.example .env
    npm run dev

`.env` mein `MONGO_URI`, `JWT_SECRET`, aur `CLIENT_URL` set karo.
`CLIENT_URL` frontend ka origin hai aur backend CORS isi origin ko allow karta hai.

Brevo se OTP bhejne ke liye `BREVO_API_KEY` aur Brevo mein verified sender ka
`SENDER_EMAIL` set karo. Local development mein API key blank ho to OTP server
terminal mein print hoga; production mein API key required hai.

## 2. Frontend (naye terminal me)
    cd client
    npm install
    npm run dev

`client/.env` mein backend URL `VITE_BACKEND_URL` ke naam se set karo
(default: `http://localhost:5000`). Render par isse backend service ke URL par
set karo. Frontend deploy/build karne se pehle URL set karke rebuild karo.

Browser: http://localhost:5173

## Production se pehle
- Render backend environment mein `NODE_ENV=production`,
  `BREVO_API_KEY`, `SENDER_EMAIL`, `CLIENT_URL`, `MONGO_URI`, aur `JWT_SECRET`
  set karo. Frontend environment mein `VITE_BACKEND_URL` ko Render backend URL
  par set karo. API key sirf backend mein rakho.
- Per-IP rate limit lagao (express-rate-limit)
- Token localStorage ki jagah httpOnly cookie me rakho
