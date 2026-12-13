const mongoose = require("mongoose");
const Subject = require("../models/Subject");
const Department = require("../models/Department");
const User = require("../models/User");
const { logAudit } = require("../utils/auditLogger");
const { escapeRegex } = require("../utils/regexHelper");

const validateSubjectFaculty = async (facultyId, actorRole, hodDepartmentId) => {
  if (!facultyId) return null;

  if (!mongoose.Types.ObjectId.isValid(facultyId)) {
    return { status: 400, message: "Invalid faculty user ID" };
  }

  const facultyUser = await User.findById(facultyId).select("role isActive department");
  if (!facultyUser || !facultyUser.isActive || facultyUser.role !== "faculty") {
    return {
      status: 400,
      message: "Assigned faculty must be an active user with role 'faculty'",
    };
  }

  if (actorRole === "hod") {
    if (
      !facultyUser.department ||
      facultyUser.department.toString() !== hodDepartmentId.toString()
    ) {
      return {
        status: 403,
        message: "HOD can only assign faculty from their own department",
      };
    }
  }

  return null;
};

const createSubject = async (req, res, next) => {
  try {
    const { name, code, semester, credits, departments, faculty } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: "Subject name and code are required",
      });
    }

    const existing = await Subject.findOne({ code: code.toUpperCase() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Subject code already exists",
      });
    }

    const facultyError = await validateSubjectFaculty(faculty, req.user?.role, null);
    if (facultyError) {
      return res.status(facultyError.status).json({
        success: false,
        message: facultyError.message,
      });
    }

    const subject = await Subject.create({
      name,
      code: code.toUpperCase(),
      semester: semester || 1,
      credits: credits || 3,
      departments: departments || [],
      faculty: faculty || null,
    });

    await logAudit({
      req,
      action: "CREATE_SUBJECT",
      resource: "Subject",
      details: { name: subject.name, code: subject.code, id: subject._id },
    });

    const populated = await Subject.findById(subject._id)
      .populate("departments", "name code")
      .populate("faculty", "name email");

    res.status(201).json({
      success: true,
      message: "Subject created successfully",
      subject: populated,
    });
  } catch (error) {
    next(error);
  }
};

const getSubjects = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const department = req.query.department || "";

    const skip = (page - 1) * limit;

    const filter = {};

    if (department) {
      filter.departments = department;
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { code: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const total = await Subject.countDocuments(filter);

    const subjects = await Subject.find(filter)
      .populate("departments", "name code")
      .populate("faculty", "name email")
      .sort({ code: 1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      message: "Subjects retrieved successfully",
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit) || 1,
        totalItems: total,
        limit,
      },
      subjects,
    });
  } catch (error) {
    next(error);
  }
};

const getSubjectById = async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id)
      .populate("departments", "name code")
      .populate("faculty", "name email");

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    res.status(200).json({
      success: true,
      subject,
    });
  } catch (error) {
    next(error);
  }
};

const updateSubject = async (req, res, next) => {
  try {
    const { name, code, semester, credits, departments, faculty } = req.body;

    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    let hodDepartment = null;
    if (req.user.role === "hod") {
      hodDepartment =
        req.user.department || (await Department.findOne({ hod: req.user.id }))?._id;

      if (!hodDepartment) {
        return res.status(403).json({
          success: false,
          message: "HOD is not assigned to any department",
        });
      }

      const belongsToHodDept = subject.departments.some(
        (d) => d.toString() === hodDepartment.toString()
      );
      if (!belongsToHodDept) {
        return res.status(403).json({
          success: false,
          message: "You can only update subjects belonging to your department",
        });
      }

      if (departments !== undefined) {
        const isValidUpdate =
          Array.isArray(departments) &&
          departments.length > 0 &&
          departments.every((d) => d.toString() === hodDepartment.toString());

        if (!isValidUpdate) {
          return res.status(403).json({
            success: false,
            message: "HOD cannot move or assign subjects to other departments",
          });
        }
      }
    }

    if (faculty !== undefined && faculty !== null && faculty !== "") {
      const facultyError = await validateSubjectFaculty(
        faculty,
        req.user.role,
        hodDepartment
      );
      if (facultyError) {
        return res.status(facultyError.status).json({
          success: false,
          message: facultyError.message,
        });
      }
    }

    if (name) subject.name = name;
    if (code) subject.code = code.toUpperCase();
    if (semester !== undefined) subject.semester = semester;
    if (credits !== undefined) subject.credits = credits;
    if (departments) subject.departments = departments;
    if (faculty !== undefined) subject.faculty = faculty || null;

    await subject.save();

    await logAudit({
      req,
      action: "UPDATE_SUBJECT",
      resource: "Subject",
      details: { name: subject.name, code: subject.code, id: subject._id },
    });

    const populated = await Subject.findById(subject._id)
      .populate("departments", "name code")
      .populate("faculty", "name email");

    res.status(200).json({
      success: true,
      message: "Subject updated successfully",
      subject: populated,
    });
  } catch (error) {
    next(error);
  }
};

const deleteSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    await logAudit({
      req,
      action: "DELETE_SUBJECT",
      resource: "Subject",
      details: { name: subject.name, code: subject.code, id: subject._id },
    });

    res.status(200).json({
      success: true,
      message: "Subject deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
};
