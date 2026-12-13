const Department = require("../models/Department");
const User = require("../models/User");
const Subject = require("../models/Subject");
const { logAudit } = require("../utils/auditLogger");
const { escapeRegex } = require("../utils/regexHelper");

const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, hod } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        message: "Department name and code are required",
      });
    }

    const existingCode = await Department.findOne({ code: code.toUpperCase() });
    if (existingCode) {
      return res.status(400).json({
        success: false,
        message: "Department code already exists",
      });
    }

    const newDepartment = await Department.create({
      name,
      code: code.toUpperCase(),
      description: description || "",
      hod: hod || null,
    });

    if (hod) {
      await User.findByIdAndUpdate(hod, { department: newDepartment._id, role: "hod" });
    }

    await logAudit({
      req,
      action: "CREATE_DEPARTMENT",
      resource: "Department",
      details: { name: newDepartment.name, code: newDepartment.code, id: newDepartment._id },
    });

    res.status(201).json({
      success: true,
      message: "Department created successfully",
      department: newDepartment,
    });
  } catch (error) {
    next(error);
  }
};

const getDepartments = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";

    const skip = (page - 1) * limit;

    const safeSearch = search ? escapeRegex(search) : "";
    const filter = safeSearch
      ? {
          $or: [
            { name: { $regex: safeSearch, $options: "i" } },
            { code: { $regex: safeSearch, $options: "i" } },
          ],
        }
      : {};

    const total = await Department.countDocuments(filter);

    const departments = await Department.find(filter)
      .populate("hod", "name email")
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      message: "Departments retrieved successfully",
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit) || 1,
        totalItems: total,
        limit,
      },
      departments,
    });
  } catch (error) {
    next(error);
  }
};

const getDepartmentById = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id).populate("hod", "name email");

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }

    res.status(200).json({
      success: true,
      department,
    });
  } catch (error) {
    next(error);
  }
};

const updateDepartment = async (req, res, next) => {
  try {
    const { name, code, hod, description, isActive } = req.body;

    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }

    if (name) department.name = name;
    if (code) department.code = code.toUpperCase();
    if (description !== undefined) department.description = description;
    if (isActive !== undefined) department.isActive = isActive;

    if (hod !== undefined) {
      department.hod = hod || null;
      if (hod) {
        await User.findByIdAndUpdate(hod, { department: department._id, role: "hod" });
      }
    }

    await department.save();

    await logAudit({
      req,
      action: "UPDATE_DEPARTMENT",
      resource: "Department",
      details: { name: department.name, code: department.code, id: department._id },
    });

    const updated = await Department.findById(department._id).populate("hod", "name email");

    res.status(200).json({
      success: true,
      message: "Department updated successfully",
      department: updated,
    });
  } catch (error) {
    next(error);
  }
};

const deleteDepartment = async (req, res, next) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }

    const [userCount, subjectCount] = await Promise.all([
      User.countDocuments({ department: department._id }),
      Subject.countDocuments({ departments: department._id }),
    ]);

    if (userCount > 0 || subjectCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete department: still referenced by ${userCount} user(s) and ${subjectCount} subject(s)`,
      });
    }

    await department.deleteOne();

    await logAudit({
      req,
      action: "DELETE_DEPARTMENT",
      resource: "Department",
      details: { name: department.name, code: department.code, id: department._id },
    });

    res.status(200).json({
      success: true,
      message: "Department deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
};
