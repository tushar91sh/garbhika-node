# Garbhika API

Express + MongoDB backend. Copy `.env.example` to `.env`, fill it in, then:

```
npm install
npm start          # or npm run dev
npm test           # unit tests (no database needed except via mongodb-memory-server)
npm run test:integration
```

Setup notes for local MongoDB, Brevo email and the demo payment skip are in `GARBHIKA_SETUP.md`.
Admin sign-in is available only through the frontend page `/admin-login` (not linked anywhere on the site).
