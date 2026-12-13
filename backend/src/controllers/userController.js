const User = require("../models/User");
const Department = require("../models/Department");
const { logAudit } = require("../utils/auditLogger");
const { escapeRegex } = require("../utils/regexHelper");

// Get all users with search, role filter, department filter, and pagination
const getUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const role = req.query.role || "";
    const department = req.query.department || "";

    const skip = (page - 1) * limit;

    const filter = {};

    if (role) {
      filter.role = role;
    }

    if (department) {
      filter.department = department;
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { email: { $regex: safeSearch, $options: "i" } },
        { regNo: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select("-password")
      .populate("department", "name code")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit) || 1,
        totalItems: total,
        limit,
      },
      users,
    });
  } catch (error) {
    next(error);
  }
};

// Create a new user (Admin workflow)
const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, department, regNo, phone, semester } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, and role are required",
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "User with this email already exists",
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      department: department || null,
      regNo: regNo || "",
      phone: phone || "",
      semester: semester || 1,
    });

    await logAudit({
      req,
      action: "CREATE_USER",
      resource: "User",
      details: { email: user.email, role: user.role, id: user._id },
    });

    const populatedUser = await User.findById(user._id)
      .select("-password")
      .populate("department", "name code");

    res.status(201).json({
      success: true,
      message: "User created successfully",
      user: populatedUser,
    });
  } catch (error) {
    next(error);
  }
};

// Get single user by ID
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password")
      .populate("department", "name code");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// Update user details
const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, department, regNo, phone, semester, isActive, password } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (name) user.name = name;
    if (email) user.email = email;
    if (role) user.role = role;
    if (department !== undefined) user.department = department || null;
    if (regNo !== undefined) user.regNo = regNo;
    if (phone !== undefined) user.phone = phone;
    if (semester !== undefined) user.semester = semester;
    if (isActive !== undefined) user.isActive = isActive;
    if (password) user.password = password; // Trigger pre-save hashing

    await user.save();

    await logAudit({
      req,
      action: "UPDATE_USER",
      resource: "User",
      details: { email: user.email, id: user._id },
    });

    const updated = await User.findById(user._id)
      .select("-password")
      .populate("department", "name code");

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      user: updated,
    });
  } catch (error) {
    next(error);
  }
};

// Delete user
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await logAudit({
      req,
      action: "DELETE_USER",
      resource: "User",
      details: { email: user.email, role: user.role, id: user._id },
    });

    res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// Assign Department to user
const assignDepartment = async (req, res, next) => {
  try {
    const { department } = req.body;

    if (!department) {
      return res.status(400).json({
        success: false,
        message: "Department id is required",
      });
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const existingDepartment = await Department.findById(department);
    if (!existingDepartment) {
      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }

    targetUser.department = department;
    await targetUser.save();

    await logAudit({
      req,
      action: "ASSIGN_DEPARTMENT",
      resource: "User",
      details: { userId: targetUser._id, departmentId: department },
    });

    const updatedUser = await User.findById(targetUser._id)
      .select("-password")
      .populate("department", "name code");

    res.status(200).json({
      success: true,
      message: "Department assigned successfully",
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

// Get current logged-in user profile
const getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password")
      .populate("department", "name code");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// Get students of department (For HOD & Faculty when marking attendance or reviewing)
const getDepartmentStudents = async (req, res, next) => {
  try {
    const departmentId = req.params.departmentId || req.user.department;
    if (!departmentId) {
      return res.status(400).json({
        success: false,
        message: "Department ID is required",
      });
    }

    if (req.user.role !== "admin") {
      if (!req.user.department || req.user.department.toString() !== departmentId.toString()) {
        return res.status(403).json({
          success: false,
          message: "You can only list students for your own department",
        });
      }
    }

    const students = await User.find({
      role: "student",
      department: departmentId,
      isActive: true,
    })
      .select("_id name email regNo semester")
      .sort({ regNo: 1, name: 1 });

    res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    next(error);
  }
};

// Get faculty of department (For HOD & Faculty)
const getDepartmentFaculty = async (req, res, next) => {
  try {
    const departmentId = req.params.departmentId || req.user.department;
    if (!departmentId) {
      return res.status(400).json({
        success: false,
        message: "Department ID is required",
      });
    }

    if (req.user.role !== "admin") {
      if (!req.user.department || req.user.department.toString() !== departmentId.toString()) {
        return res.status(403).json({
          success: false,
          message: "You can only list faculty for your own department",
        });
      }
    }

    const faculty = await User.find({
      role: "faculty",
      department: departmentId,
      isActive: true,
    })
      .select("_id name email phone")
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: faculty.length,
      faculty,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  createUser,
  getUserById,
  updateUser,
  deleteUser,
  assignDepartment,
  getMyProfile,
  getDepartmentStudents,
  getDepartmentFaculty,
};
