# CampusCore: College Management & Attendance System

An enterprise-grade, full-stack Role-Based Access Control (RBAC) academic management and attendance intelligence platform built with **Angular 18**, **Node.js (Express)**, **MongoDB**, **Docker**, and **JWT**.

---

## 🏛️ System Architecture & Workflow Roles

CampusCore implements a strict 4-tier Role-Based Access Control hierarchy:

1. **Administrator (`admin`)**:
   - Organization-wide oversight, departmental setup, course curriculum configuration.
   - User lifecycle management (Faculty, HOD, and Student onboarding & role mapping).
   - Institution-wide attendance telemetry and immutable security audit trails.

2. **Head of Department (`hod`)**:
   - Department-level faculty directories and student rosters.
   - Low-attendance detection engine ($<75\%$ automated warning and $<65\%$ critical condonation alerts).
   - Department course allocations and aggregate session logs.

3. **Faculty Member (`faculty`)**:
   - Allocated course rosters and teaching assignments.
   - Batch attendance marking interface for rapid class-wide attendance submission.
   - Session history tracking with date and course filtering.

4. **Student (`student`)**:
   - Personal attendance telemetry (overall attendance percentage, attended vs. missed classes).
   - Subject-wise standing with dynamic recovery target calculator (classes needed to achieve $\ge 75\%$).
   - Real-time shortage warning banners and session logs.

---

## 🚀 Key Technical Highlights (Interview Ready)

- **Attendance Analytics & Anomaly Detection**: Real-time aggregation pipelines computing student and departmental attendance percentages, highlighting students breaching the 75% regulatory requirement.
- **Batch Processing**: Optimized `bulkWrite` operations for class session attendance marking, eliminating repetitive individual API round-trips.
- **MongoDB Compound Indexing**: Optimized queries using compound indexes (`{ student: 1, subject: 1, date: 1 }`, `{ role: 1, department: 1 }`, `{ code: 1 }`) ensuring sub-millisecond lookups.
- **Centralized Error Handling**: Standardized error responses across all REST controllers with custom middleware catching validation, CastError, and duplicate key issues.
- **Security Audit Logging**: Every administrative action, role modification, and attendance submission is tracked in the `AuditLog` collection.
- **Containerization**: Multi-stage Docker containers with Nginx SPA serving and Docker Compose orchestration.
- **CI/CD Automation**: GitHub Actions pipeline automating linting, backend smoke tests, Angular production compilation, and Docker image builds.

---

## 🔑 Pre-Configured Demo Credentials

Run `npm run seed` in the `backend/` directory to instantly populate the database with these interview-ready accounts and realistic past attendance data:

| Role | Email | Password | Details |
|---|---|---|---|
| **Admin** | `admin@campuscore.edu` | `Admin@123` | Full System Administration |
| **HOD (CSE)** | `hod.cse@campuscore.edu` | `Hod@123` | Department Head - Computer Science |
| **Faculty** | `prof.sharma@campuscore.edu` | `Faculty@123` | Professor (Data Structures & DBMS) |
| **Student** | `alice.cse@campuscore.edu` | `Student@123` | High Attendance (>90%, Eligible) |
| **Student** | `bob.cse@campuscore.edu` | `Student@123` | Low Attendance (<60%, Flagged Warning) |

---

## 🛠️ Quick Start Guide

### Option A: Local Development

#### 1. Backend Setup:
```bash
cd backend
npm install
npm run seed     # Populates sample departments, subjects, users, & attendance
npm run dev      # Runs server on http://localhost:5000
```

#### 2. Frontend Setup:
```bash
cd frontend
npm install
npm start        # Serves on http://localhost:4200
```

### Option B: Docker Compose (Full Stack)

Run all containers (MongoDB, Node.js Backend, Nginx Frontend) in one command:
```bash
docker compose up --build
```
- Frontend UI: `http://localhost:80` (or `http://localhost:4200`)
- Backend REST API: `http://localhost:5000`
- MongoDB: `localhost:27017`

---

## 📁 Repository Structure

```
CampusCore/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB database connection
│   │   ├── controllers/     # Auth, Department, Subject, User, Attendance, Audit
│   │   ├── middlewares/     # JWT Auth, RBAC Authorization, Centralized Error Handling
│   │   ├── models/          # User, Department, Subject, Attendance, AuditLog
│   │   ├── routes/          # Express route declarations
│   │   ├── utils/           # Audit logger & helpers
│   │   ├── app.js           # Express app setup & middleware pipeline
│   │   ├── server.js        # Server listener
│   │   └── seed.js          # Realistic database seeder
│   ├── Dockerfile           # Node 20 production container
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/        # Auth, Department, Subject, Attendance, User services & Interceptors
│   │   │   ├── pages/       # Admin, HOD, Faculty, Student, and Auth screens
│   │   │   ├── shared/      # Shell layout, Sidebar, and Topbar
│   │   │   ├── app.routes.ts# Role-guarded routing configuration
│   │   │   └── styles.scss  # Minimalist, clean institutional ERP theme
│   ├── Dockerfile           # Multi-stage Angular build + Nginx
│   ├── nginx.conf           # Reverse proxy & SPA routing config
│   └── package.json
├── postman/
│   └── CampusCore_API_Collection.postman_collection.json # Complete API collection
├── .github/workflows/
│   └── ci.yml               # GitHub Actions CI/CD pipeline
├── docker-compose.yml       # Multi-container orchestration
└── README.md
```

---

## 🧪 Postman API Testing

Import `postman/CampusCore_API_Collection.postman_collection.json` into Postman to immediately execute pre-built requests with automated token extraction for:
- Authentication & Profile verification
- Department CRUD & Search
- Subject Allocation & Department Mapping
- User Management & Role Filtering
- Single & Batch Attendance Submissions
- Attendance Aggregations & Low-Attendance Detection
- Audit Log Inspection
