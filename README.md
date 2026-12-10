# Doctor Tracker — Backend

Node.js + Express + TypeScript + MongoDB (Mongoose) REST API with JWT auth.

```bash
npm install
npm run dev     # http://localhost:5000 (tsx watch)
npm run build   # compile to dist/
npm start       # run compiled server
```

Copy `.env.example` to `.env` to override. With no `MONGODB_URI`, an in-memory MongoDB with seeded demo data starts automatically (local demo only); set a MongoDB Atlas URI for production. Demo admin: `admin@doctortracker.local` / `Admin@123`. See the root README for the full API summary and architecture.
