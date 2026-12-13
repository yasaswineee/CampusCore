const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const User = require("../models/User");
const Subject = require("../models/Subject");
const Department = require("../models/Department");
const { logAudit } = require("../utils/auditLogger");

// Single Student Attendance Marking
const markAttendance = async (req, res, next) => {
  try {
    const { student, subject, date, status, remarks } = req.body;

    if (!student || !subject || !date || !status) {
      return res.status(400).json({
        success: false,
        message: "Student, subject, date, and status are required",
      });
    }

    const studentUser = await User.findById(student);
    if (!studentUser || studentUser.role !== "student") {
      return res.status(404).json({
        success: false,
        message: "Student not found or invalid user role",
      });
    }

    const subjectData = await Subject.findById(subject);
    if (!subjectData) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    const facultyUser = await User.findById(req.user.id);
    if (!facultyUser || facultyUser.role !== "faculty") {
      return res.status(403).json({
        success: false,
        message: "Only faculty can mark attendance",
      });
    }

    if (!subjectData.faculty || subjectData.faculty.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only mark attendance for subjects assigned to you",
      });
    }

    const studentInSubjectDept =
      studentUser.department &&
      subjectData.departments.some(
        (deptId) => deptId.toString() === studentUser.department.toString()
      );

    if (!studentInSubjectDept) {
      return res.status(403).json({
        success: false,
        message: "Student does not belong to this subject's departments",
      });
    }

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    const attendance = await Attendance.findOneAndUpdate(
      { student, subject, date: attendanceDate },
      {
        student,
        subject,
        faculty: req.user.id,
        department: studentUser.department,
        date: attendanceDate,
        status,
        remarks: remarks || "",
      },
      { upsert: true, new: true, runValidators: true }
    );

    await logAudit({
      req,
      action: "MARK_ATTENDANCE",
      resource: "Attendance",
      details: { student, subject, date: attendanceDate, status },
    });

    res.status(200).json({
      success: true,
      message: "Attendance marked successfully",
      attendance,
    });
  } catch (error) {
    next(error);
  }
};

// Batch Attendance Marking for whole class session (Faculty Workflow)
const markBatchAttendance = async (req, res, next) => {
  try {
    const { subject, date, records } = req.body;

    if (!subject || !date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Subject, date, and an array of student records are required",
      });
    }

    const subjectData = await Subject.findById(subject);
    if (!subjectData) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    if (!subjectData.faculty || subjectData.faculty.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only mark attendance for subjects assigned to you",
      });
    }

    const requestedStudentIds = records.map((rec) => rec.student);
    const studentUsers = await User.find({
      _id: { $in: requestedStudentIds },
      role: "student",
    }).select("_id department");

    const studentMap = new Map(studentUsers.map((s) => [s._id.toString(), s]));
    const allowedDepts = new Set(subjectData.departments.map((d) => d.toString()));

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    const docsToValidate = [];
    const operations = [];

    for (const rec of records) {
      const studentUser = rec.student ? studentMap.get(rec.student.toString()) : null;
      if (!studentUser) {
        return res.status(404).json({
          success: false,
          message: "One or more students were not found or do not have student role",
        });
      }

      if (!studentUser.department || !allowedDepts.has(studentUser.department.toString())) {
        return res.status(403).json({
          success: false,
          message: "All students must belong to this subject's departments",
        });
      }

      const docData = {
        student: studentUser._id,
        subject,
        faculty: req.user.id,
        department: studentUser.department,
        date: attendanceDate,
        status: rec.status ?? "present",
        remarks: rec.remarks || "",
      };

      docsToValidate.push(new Attendance(docData).validate());
      operations.push({
        updateOne: {
          filter: {
            student: studentUser._id,
            subject,
            date: attendanceDate,
          },
          update: {
            $set: docData,
          },
          upsert: true,
        },
      });
    }

    await Promise.all(docsToValidate);
    const result = await Attendance.bulkWrite(operations);

    await logAudit({
      req,
      action: "MARK_BATCH_ATTENDANCE",
      resource: "Attendance",
      details: {
        subject,
        date: attendanceDate,
        totalSubmitted: records.length,
        upsertedCount: result.upsertedCount,
        modifiedCount: result.modifiedCount,
      },
    });

    res.status(200).json({
      success: true,
      message: `Batch attendance processed for ${records.length} students`,
      result: {
        total: records.length,
        upserted: result.upsertedCount,
        modified: result.modifiedCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Student personal attendance history with filtering & pagination
const getMyAttendance = async (req, res, next) => {
  try {
    const { subject, status, date } = req.query;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { student: req.user.id };

    if (subject) filter.subject = subject;
    if (status) filter.status = status;
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      filter.date = d;
    }

    const attendance = await Attendance.find(filter)
      .populate("subject", "name code")
      .populate("faculty", "name email")
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Attendance.countDocuments(filter);

    res.status(200).json({
      success: true,
      message: "Attendance retrieved successfully",
      currentPage: page,
      totalPages: Math.ceil(total / limit) || 1,
      totalItems: total,
      limit,
      attendance,
    });
  } catch (error) {
    next(error);
  }
};

// Faculty marked attendance log
const getFacultyAttendance = async (req, res, next) => {
  try {
    const { subject, student, status, date } = req.query;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { faculty: req.user.id };

    if (subject) filter.subject = subject;
    if (student) filter.student = student;
    if (status) filter.status = status;
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      filter.date = d;
    }

    const attendance = await Attendance.find(filter)
      .populate("student", "name email regNo")
      .populate("subject", "name code")
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Attendance.countDocuments(filter);

    res.status(200).json({
      success: true,
      message: "Faculty attendance retrieved successfully",
      currentPage: page,
      totalPages: Math.ceil(total / limit) || 1,
      totalItems: total,
      limit,
      attendance,
    });
  } catch (error) {
    next(error);
  }
};

// HOD department attendance log
const getHodAttendance = async (req, res, next) => {
  try {
    const { subject, student, status, date } = req.query;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const hod = await User.findById(req.user.id);
    if (!hod || !hod.department) {
      return res.status(400).json({
        success: false,
        message: "HOD does not have a department assigned",
      });
    }

    const students = await User.find({
      role: "student",
      department: hod.department,
    }).select("_id");

    const studentIds = students.map((s) => s._id);

    const filter = {
      student: { $in: studentIds },
    };

    if (subject) filter.subject = subject;
    if (student) {
      if (!mongoose.Types.ObjectId.isValid(student)) {
        return res.status(400).json({
          success: false,
          message: "Invalid student ID",
        });
      }
      const belongsToDept = studentIds.some((id) => id.toString() === student.toString());
      if (!belongsToDept) {
        return res.status(403).json({
          success: false,
          message: "Student does not belong to your department",
        });
      }
      filter.student = student;
    }
    if (status) filter.status = status;
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      filter.date = d;
    }

    const attendance = await Attendance.find(filter)
      .populate("student", "name email regNo")
      .populate("faculty", "name email")
      .populate("subject", "name code")
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Attendance.countDocuments(filter);

    res.status(200).json({
      success: true,
      message: "HOD attendance retrieved successfully",
      currentPage: page,
      totalPages: Math.ceil(total / limit) || 1,
      totalItems: total,
      limit,
      attendance,
    });
  } catch (error) {
    next(error);
  }
};

// Admin institution-wide attendance records
const getAdminAttendance = async (req, res, next) => {
  try {
    const { student, faculty, subject, status, date } = req.query;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = {};

    if (student) filter.student = student;
    if (faculty) filter.faculty = faculty;
    if (subject) filter.subject = subject;
    if (status) filter.status = status;
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      filter.date = d;
    }

    const attendance = await Attendance.find(filter)
      .populate("student", "name email regNo")
      .populate("faculty", "name email")
      .populate("subject", "name code")
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Attendance.countDocuments(filter);

    res.status(200).json({
      success: true,
      message: "Admin attendance retrieved successfully",
      currentPage: page,
      totalPages: Math.ceil(total / limit) || 1,
      totalItems: total,
      limit,
      attendance,
    });
  } catch (error) {
    next(error);
  }
};

// Student Attendance Summary (Overall %, Total, Present, Absent)
const getAttendanceSummary = async (req, res, next) => {
  try {
    const attendance = await Attendance.find({ student: req.user.id });

    const totalClasses = attendance.length;
    const present = attendance.filter((r) => r.status === "present").length;
    const absent = attendance.filter((r) => r.status === "absent").length;
    const percentage =
      totalClasses === 0 ? 0 : Number(((present / totalClasses) * 100).toFixed(2));

    res.status(200).json({
      success: true,
      message: "Attendance summary retrieved successfully",
      overall: {
        totalClasses,
        present,
        absent,
        percentage,
        isLowAttendance: percentage < 75 && totalClasses > 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Student Subject-wise Attendance Breakdown
const getSubjectAttendanceSummary = async (req, res, next) => {
  try {
    const attendance = await Attendance.find({ student: req.user.id }).populate(
      "subject",
      "name code"
    );

    const subjectSummary = {};

    attendance.forEach((record) => {
      if (!record.subject) return;
      const subjectId = record.subject._id.toString();

      if (!subjectSummary[subjectId]) {
        subjectSummary[subjectId] = {
          subject: record.subject,
          totalClasses: 0,
          present: 0,
          absent: 0,
        };
      }
      subjectSummary[subjectId].totalClasses++;

      if (record.status === "present") {
        subjectSummary[subjectId].present++;
      } else if (record.status === "absent") {
        subjectSummary[subjectId].absent++;
      }
    });

    const subjects = Object.values(subjectSummary).map((item) => {
      const percentage =
        item.totalClasses === 0
          ? 0
          : Number(((item.present / item.totalClasses) * 100).toFixed(2));
      return {
        ...item,
        percentage,
        isLowAttendance: percentage < 75,
      };
    });

    res.status(200).json({
      success: true,
      message: "Subject wise attendance retrieved successfully",
      subjects,
    });
  } catch (error) {
    next(error);
  }
};

// Student Low Attendance Subjects (< 75%)
const getLowAttendance = async (req, res, next) => {
  try {
    const minimum = Number(req.query.minimum) || 75;

    const attendance = await Attendance.find({ student: req.user.id }).populate(
      "subject",
      "name code"
    );

    const subjectSummary = {};

    attendance.forEach((record) => {
      if (!record.subject) return;
      const subjectId = record.subject._id.toString();

      if (!subjectSummary[subjectId]) {
        subjectSummary[subjectId] = {
          subject: record.subject,
          totalClasses: 0,
          present: 0,
          absent: 0,
        };
      }

      subjectSummary[subjectId].totalClasses++;

      if (record.status === "present") {
        subjectSummary[subjectId].present++;
      } else if (record.status === "absent") {
        subjectSummary[subjectId].absent++;
      }
    });

    const lowAttendanceSubjects = Object.values(subjectSummary)
      .map((item) => ({
        ...item,
        percentage:
          item.totalClasses === 0
            ? 0
            : Number(((item.present / item.totalClasses) * 100).toFixed(2)),
      }))
      .filter((item) => item.percentage < minimum);

    res.status(200).json({
      success: true,
      message: "Low attendance subjects retrieved successfully",
      minimum,
      count: lowAttendanceSubjects.length,
      lowAttendanceSubjects,
    });
  } catch (error) {
    next(error);
  }
};

// HOD Department Analytics Summary
const getHodAttendanceSummary = async (req, res, next) => {
  try {
    const hod = await User.findById(req.user.id).populate("department", "name code");

    if (!hod || !hod.department) {
      return res.status(400).json({
        success: false,
        message: "HOD does not have a department assigned",
      });
    }

    const totalStudents = await User.countDocuments({
      role: "student",
      department: hod.department._id,
    });

    const totalFaculty = await User.countDocuments({
      role: "faculty",
      department: hod.department._id,
    });

    const students = await User.find({
      role: "student",
      department: hod.department._id,
    }).select("_id");

    const studentIds = students.map((s) => s._id);

    const attendance = await Attendance.find({
      student: { $in: studentIds },
    });

    const totalRecords = attendance.length;
    const present = attendance.filter((r) => r.status === "present").length;
    const absent = attendance.filter((r) => r.status === "absent").length;
    const percentage =
      totalRecords === 0 ? 0 : Number(((present / totalRecords) * 100).toFixed(2));

    res.status(200).json({
      success: true,
      message: "HOD department analytics retrieved successfully",
      department: {
        id: hod.department._id,
        name: hod.department.name,
        code: hod.department.code,
      },
      students: { totalStudents },
      faculty: { totalFaculty },
      attendance: { totalRecords, present, absent, percentage },
    });
  } catch (error) {
    next(error);
  }
};

// HOD Low Attendance Student List (<75%)
const getHodLowAttendanceStudents = async (req, res, next) => {
  try {
    const minimum = Number(req.query.minimum) || 75;
    const includeAll = req.query.all === "true";

    const hod = await User.findById(req.user.id).populate("department", "name code");

    if (!hod || !hod.department) {
      return res.status(400).json({
        success: false,
        message: "HOD does not have a department assigned",
      });
    }

    const students = await User.find({
      role: "student",
      department: hod.department._id,
    }).select("name email regNo");

    const studentIds = students.map((s) => s._id);

    const attendanceRecords = await Attendance.find({
      student: { $in: studentIds },
    });

    const studentSummary = {};

    students.forEach((student) => {
      studentSummary[student._id.toString()] = {
        student: {
          id: student._id,
          name: student.name,
          email: student.email,
          regNo: student.regNo || "",
        },
        totalClasses: 0,
        present: 0,
        absent: 0,
      };
    });

    attendanceRecords.forEach((record) => {
      const studentId = record.student.toString();

      if (studentSummary[studentId]) {
        studentSummary[studentId].totalClasses++;

        if (record.status === "present") {
          studentSummary[studentId].present++;
        } else if (record.status === "absent") {
          studentSummary[studentId].absent++;
        }
      }
    });

    const lowAttendanceStudents = Object.values(studentSummary)
      .map((item) => ({
        ...item,
        percentage:
          item.totalClasses === 0
            ? null
            : Number(((item.present / item.totalClasses) * 100).toFixed(2)),
      }))
      .filter((item) =>
        includeAll ? true : item.totalClasses > 0 && item.percentage < minimum
      );

    res.status(200).json({
      success: true,
      message: "Low attendance students retrieved successfully",
      department: {
        id: hod.department._id,
        name: hod.department.name,
        code: hod.department.code,
      },
      minimum,
      count: lowAttendanceStudents.length,
      students: lowAttendanceStudents,
    });
  } catch (error) {
    next(error);
  }
};

// Admin System-wide Analytics Summary
const getAdminAttendanceSummary = async (req, res, next) => {
  try {
    const totalDepartments = await Department.countDocuments();
    const totalStudents = await User.countDocuments({ role: "student" });
    const totalFaculty = await User.countDocuments({ role: "faculty" });
    const totalHods = await User.countDocuments({ role: "hod" });
    const totalSubjects = await Subject.countDocuments();
    const totalAttendanceRecords = await Attendance.countDocuments();
    const present = await Attendance.countDocuments({ status: "present" });
    const absent = await Attendance.countDocuments({ status: "absent" });

    const percentage =
      totalAttendanceRecords === 0
        ? 0
        : Number(((present / totalAttendanceRecords) * 100).toFixed(2));

    res.status(200).json({
      success: true,
      message: "Admin system analytics retrieved successfully",
      system: {
        department: totalDepartments,
        student: totalStudents,
        faculty: totalFaculty,
        hod: totalHods,
        subject: totalSubjects,
      },
      attendance: {
        totalRecords: totalAttendanceRecords,
        present,
        absent,
        percentage,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Admin Department-wise Analytics Summary
const getAdminDepartmentSummary = async (req, res, next) => {
  try {
    const departments = await Department.find();
    const departmentSummary = [];

    for (const department of departments) {
      const totalStudents = await User.countDocuments({
        role: "student",
        department: department._id,
      });

      const totalFaculty = await User.countDocuments({
        role: "faculty",
        department: department._id,
      });

      const students = await User.find({
        role: "student",
        department: department._id,
      }).select("_id");

      const studentIds = students.map((s) => s._id);
      const attendance = await Attendance.find({
        student: { $in: studentIds },
      });

      const totalRecords = attendance.length;
      const present = attendance.filter((r) => r.status === "present").length;
      const absent = attendance.filter((r) => r.status === "absent").length;
      const percentage =
        totalRecords === 0 ? 0 : Number(((present / totalRecords) * 100).toFixed(2));

      departmentSummary.push({
        department: {
          id: department._id,
          name: department.name,
          code: department.code,
        },
        students: totalStudents,
        faculty: totalFaculty,
        attendance: {
          totalRecords,
          present,
          absent,
          percentage,
        },
      });
    }

    res.status(200).json({
      success: true,
      message: "Department wise analytics retrieved successfully",
      departments: departmentSummary,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  markAttendance,
  markBatchAttendance,
  getMyAttendance,
  getFacultyAttendance,
  getHodAttendance,
  getAdminAttendance,
  getAttendanceSummary,
  getSubjectAttendanceSummary,
  getLowAttendance,
  getHodAttendanceSummary,
  getHodLowAttendanceStudents,
  getAdminAttendanceSummary,
  getAdminDepartmentSummary,
};
