# Manager HR

Internal HR and performance management tool for an E-commerce/POD business.

## Stack

- Frontend: React, Vite, Tailwind CSS, Recharts
- Backend: Node.js, Express, JWT auth, Mongoose
- Database: MongoDB

## Features

- Attendance check-in/check-out with IP, late minutes, early leave, working minutes
- Leave requests with admin approve/reject workflow
- Role-specific task input for video editors, ads specialists, and POD sellers
- KPI target assignment, progress calculation, team analytics, and leaderboard
- Employee profile management
- Payroll preview based on prorated salary plus achieved KPI bonuses

## Run Locally

1. Install dependencies:

```bash
npm run install:all
```

2. Create backend env:

```bash
copy backend\.env.example backend\.env
```

3. Start MongoDB locally or with Docker:

```bash
docker compose up -d mongo
```

4. Seed demo data:

```bash
npm run seed
```

5. Run both apps:

```bash
npm run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:5000/api`

## Production Deploy

This repo includes `render.yaml` for Render Blueprint deploy:

- Backend service: `manager-hr-api`
- Frontend static site: `manager-hr-web`
- Persistent database: MongoDB Atlas or another managed MongoDB server via `MONGO_URI`

Required backend environment variables:

```bash
MONGO_URI=mongodb+srv://...
JWT_SECRET=<long-random-secret>
CORS_ORIGINS=https://manager-hr-web.onrender.com
USE_MEMORY_DB=false
AUTO_SEED=false
WORKDAY_START=09:00
WORKDAY_END=17:00
STANDARD_WORKING_DAYS=22
```

Required frontend environment variable:

```bash
VITE_API_URL=https://manager-hr-api.onrender.com/api
```

Do not use `USE_MEMORY_DB=true` in production because in-memory data is deleted when the service restarts.

## Demo Accounts

- Admin: `admin@managerhr.local` / `Admin123!`
- Employee: `editor@managerhr.local` / `Employee123!`
- Employee: `marketer@managerhr.local` / `Employee123!`
- Employee: `seller@managerhr.local` / `Employee123!`

## API Summary

- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET|POST /api/employees`
- `PATCH|DELETE /api/employees/:id`
- `POST /api/attendance/check-in`
- `POST /api/attendance/check-out`
- `GET /api/attendance/me`
- `GET /api/attendance/team`
- `GET|POST /api/leaves`
- `PATCH /api/leaves/:id/review`
- `GET|POST /api/tasks`
- `PATCH|DELETE /api/tasks/:id`
- `GET|POST /api/kpis`
- `PATCH|DELETE /api/kpis/:id`
- `GET /api/dashboard/employee`
- `GET /api/dashboard/manager`
- `GET /api/payroll/preview`
