const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const subjectRoutes = require("./routes/subjectRoutes");
const userRoutes = require("./routes/userRoutes");
const facultyRoutes = require("./routes/facultyRoutes");
const studentRoutes = require("./routes/studentRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const auditRoutes = require("./routes/auditRoutes");
const { notFound, errorHandler } = require("./middlewares/errorMiddleware");

const app = express();

if (process.env.TRUST_PROXY === "1" || process.env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

// Middlewares
const allowedOrigins = (
  process.env.CORS_ORIGIN || "http://localhost:4200,http://localhost"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors((req, callback) => {
    const origin = req.header("Origin");
    const host = req.get("host");
    const sameOrigin = host ? `${req.protocol}://${host}` : null;

    if (!origin || origin === sameOrigin || allowedOrigins.includes(origin)) {
      return callback(null, {
        origin: true,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        allowedHeaders: ["Content-Type", "Authorization"],
      });
    }

    const corsError = new Error(`CORS policy: Origin ${origin} is not allowed`);
    corsError.statusCode = 403;
    return callback(corsError);
  })
);
app.use(express.json());

// Base Health Check
app.get("/", (req, res) => {
  res.status(200).json({
    status: "online",
    message: "CampusCore REST API is running",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/users", userRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/audit-logs", auditRoutes);

// Centralized Error Handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;
