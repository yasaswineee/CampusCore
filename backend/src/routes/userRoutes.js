const express = require("express");
const router = express.Router();

const {
  getUsers,
  createUser,
  getUserById,
  updateUser,
  deleteUser,
  assignDepartment,
  getMyProfile,
  getDepartmentStudents,
  getDepartmentFaculty,
} = require("../controllers/userController");

const { protect, authorize } = require("../middlewares/authMiddleware");

// Current user profile
router.get("/me", protect, getMyProfile);

// Department-scoped lookups for Faculty & HOD
router.get(
  "/department/:departmentId/students",
  protect,
  authorize("admin", "hod", "faculty"),
  getDepartmentStudents
);

router.get(
  "/department/:departmentId/faculty",
  protect,
  authorize("admin", "hod", "faculty"),
  getDepartmentFaculty
);

// Admin-only user management
router.get("/", protect, authorize("admin"), getUsers);
router.post("/", protect, authorize("admin"), createUser);
router.get("/:id", protect, authorize("admin"), getUserById);
router.put("/:id", protect, authorize("admin"), updateUser);
router.delete("/:id", protect, authorize("admin"), deleteUser);
router.put("/:id/department", protect, authorize("admin"), assignDepartment);

module.exports = router;
