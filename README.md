# CampusCore: College Management & Attendance System

A full-stack Role-Based Access Control (RBAC) college management and attendance tracking application built with **Angular 18**, **Node.js (Express 5)**, **MongoDB (Mongoose)**, **Docker**, and **JWT**.

---

## System Architecture & Workflow Roles

CampusCore implements a 4-tier Role-Based Access Control hierarchy:

1. **Administrator (`admin`)**:
   - Create, search, edit, and delete departments (blocked if referenced by users or subjects) and subjects (including faculty assignment).
   - Manage users, roles, and department assignments.
   - View institution-wide attendance records, department summaries, and audit logs.

2. **Head of Department (`hod`)**:
   - View department-scoped faculty directories, student rosters, and subjects.
   - Monitor department attendance summaries and low-attendance alerts (`<75%` shortage and `<65%` critical status indicators; students with 0 sessions display `No classes`).
   - Update subjects belonging to their own department without moving them to other departments.

3. **Faculty Member (`faculty`)**:
   - View subjects assigned to them via `Subject.faculty`.
   - Mark single or batch daily attendance for students in their assigned subject's departments, with saved attendance loaded when switching subject or date.
   - View their own marked attendance history with filtering and pagination.

4. **Student (`student`)**:
   - View personal attendance summary (overall percentage, attended vs. missed classes).
   - View subject-wise attendance breakdown with a target recovery calculator for reaching `75%` and shortage alerts.
   - View personal attendance history with filtering and pagination.

---

## Key Technical Implementation

- **Attendance Calculations & Low-Attendance Detection**: Server-side calculations over `Attendance` records compute student, subject, and department percentages and flag students or subjects below a configurable threshold (default `75%`).
- **Batch Attendance Processing**: `POST /api/attendance/batch` validates each record with Mongoose schema validation before running `Attendance.bulkWrite` upserts.
- **MongoDB Indexing**: Schema indexes on `User` (`{ role: 1, department: 1 }`, `{ regNo: 1 }`), `Department` (`{ code: 1 }`), `Subject` (`{ code: 1 }`, `{ departments: 1, semester: 1 }`), `Attendance` (`{ student: 1, subject: 1, date: 1 }`, `{ faculty: 1, date: -1 }`, `{ department: 1, date: -1 }`, `{ status: 1 }`), and `AuditLog` (`{ createdAt: -1 }`, `{ userId: 1, createdAt: -1 }`, `{ action: 1 }`).
- **Centralized Error Handling**: Express error middleware (`errorMiddleware.js`) handles `CastError`, duplicate key errors (`11000`), `ValidationError`, JWT errors, and custom HTTP status codes.
- **Security Controls**:
  - `JWT_SECRET` is required at server startup with no hardcoded fallback.
  - `POST /api/auth/register` is restricted to authenticated `admin` users.
  - `POST /api/auth/login` is rate-limited per IP (`loginRateLimiter`).
  - Search inputs are escaped before constructing `$regex` queries (`escapeRegex`).
  - CORS is restricted to origins configured via `CORS_ORIGIN`.
- **Audit Logging**: Auth events (`USER_REGISTER`, `USER_LOGIN`) and CRUD/attendance mutations record entries in the `AuditLog` collection for admin review.
- **Containerization**: Backend Node.js container and multi-stage Angular + Nginx frontend container orchestrated via `docker-compose.yml`, with Nginx proxying `/api/` to `backend:5000`.

---

## Seeded Development Accounts

Run `npm run seed` in `backend/` to populate sample departments, subjects, users, attendance records, and audit log entries:

| Role | Email | Password | Notes |
|---|---|---|---|
| **Admin** | `admin@campuscore.edu` | `Admin@123` | Full system administration |
| **HOD (CSE)** | `hod.cse@campuscore.edu` | `Hod@123` | Department Head - CSE |
| **Faculty** | `prof.sharma@campuscore.edu` | `Faculty@123` | Assigned to CS201 & CS301 |
| **Student** | `alice.cse@campuscore.edu` | `Student@123` | High attendance |
| **Student** | `bob.cse@campuscore.edu` | `Student@123` | Low attendance (`<75%`) |

---

## Quick Start Guide

### Option A: Local Development

#### 1. Backend Setup
Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, `PORT`, and `CORS_ORIGIN`, then run:
```bash
cd backend
npm install
npm run seed     # Populates sample departments, subjects, users, and attendance
npm run dev      # Starts server (default port 5001)
```

#### 2. Frontend Setup
```bash
cd frontend
npm install
npm start        # Serves on http://localhost:4200 and proxies /api via proxy.conf.json
```

### Option B: Docker Compose

Set `JWT_SECRET` in your environment (or a root `.env` file) and start the containers:
```bash
JWT_SECRET=your_strong_secret docker compose up --build
```
- Frontend UI: `http://localhost:80` (or `http://localhost:4200`)
- Backend REST API: `http://localhost:5000`
- MongoDB: `localhost:27017`

---

## Repository Structure

```
CampusCore/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB connection
│   │   ├── controllers/     # Auth, Department, Subject, User, Faculty, Student, Attendance, Audit
│   │   ├── middlewares/     # JWT auth/RBAC, rate limiter, centralized error handler
│   │   ├── models/          # User, Department, Subject, Attendance, AuditLog
│   │   ├── routes/          # Express route definitions
│   │   ├── utils/           # Audit logger & regex escaping helper
│   │   ├── app.js           # Express app setup & middleware pipeline
│   │   ├── server.js        # Startup env validation & server listener
│   │   └── seed.js          # Database seeder
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/        # Services, auth/role guards, HTTP auth/401 interceptor
│   │   │   ├── pages/       # Admin, HOD, Faculty, Student, and Login pages
│   │   │   ├── shared/      # Main shell layout, sidebar, navbar
│   │   │   └── app.routes.ts
│   │   └── styles.scss
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── proxy.conf.json
│   └── package.json
├── postman/
│   └── CampusCore_API_Collection.postman_collection.json
├── docker-compose.yml
└── README.md
```

---

## Postman API Testing

Import `postman/CampusCore_API_Collection.postman_collection.json` into Postman. Update the `baseUrl` collection variable to match your running backend (for example `http://localhost:5001/api` locally or `http://localhost:5000/api` in Docker) and run **Login - Admin** to populate `authToken`.
