require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const connectDB = require("./config/db");
const User = require("./models/User");
const Department = require("./models/Department");
const Subject = require("./models/Subject");
const Attendance = require("./models/Attendance");
const AuditLog = require("./models/AuditLog");

const seedDatabase = async () => {
  try {
    await connectDB();
    console.log("Connected to MongoDB for Seeding...");

    // Clear existing collections
    await User.deleteMany({});
    await Department.deleteMany({});
    await Subject.deleteMany({});
    await Attendance.deleteMany({});
    await AuditLog.deleteMany({});
    console.log("Cleared existing data.");

    // Default password hash
    const adminPass = await bcrypt.hash("Admin@123", 10);
    const hodPass = await bcrypt.hash("Hod@123", 10);
    const facultyPass = await bcrypt.hash("Faculty@123", 10);
    const studentPass = await bcrypt.hash("Student@123", 10);

    // 1. Create Admin
    const admin = await User.create({
      name: "Campus Administrator",
      email: "admin@campuscore.edu",
      password: adminPass,
      role: "admin",
      regNo: "ADM-001",
    });

    // 2. Create Departments
    const deptCSE = await Department.create({
      name: "Computer Science & Engineering",
      code: "CSE",
      description: "Department of Computer Science & Software Engineering",
    });

    const deptECE = await Department.create({
      name: "Electronics & Communication Engineering",
      code: "ECE",
      description: "Department of Electronics, VLSI and Embedded Systems",
    });

    // 3. Create HODs
    const hodCSE = await User.create({
      name: "Dr. Arvind Rao (HOD CSE)",
      email: "hod.cse@campuscore.edu",
      password: hodPass,
      role: "hod",
      department: deptCSE._id,
      regNo: "HOD-CSE-01",
    });
    deptCSE.hod = hodCSE._id;
    await deptCSE.save();

    const hodECE = await User.create({
      name: "Dr. Meera Nambiar (HOD ECE)",
      email: "hod.ece@campuscore.edu",
      password: hodPass,
      role: "hod",
      department: deptECE._id,
      regNo: "HOD-ECE-01",
    });
    deptECE.hod = hodECE._id;
    await deptECE.save();

    // 4. Create Faculty
    const facSharma = await User.create({
      name: "Prof. Rajesh Sharma",
      email: "prof.sharma@campuscore.edu",
      password: facultyPass,
      role: "faculty",
      department: deptCSE._id,
      regNo: "FAC-CSE-01",
      phone: "+91 9876543210",
    });

    const facPatel = await User.create({
      name: "Dr. Ananya Patel",
      email: "dr.patel@campuscore.edu",
      password: facultyPass,
      role: "faculty",
      department: deptCSE._id,
      regNo: "FAC-CSE-02",
      phone: "+91 9876543211",
    });

    const facReddy = await User.create({
      name: "Prof. Suresh Reddy",
      email: "prof.reddy@campuscore.edu",
      password: facultyPass,
      role: "faculty",
      department: deptECE._id,
      regNo: "FAC-ECE-01",
      phone: "+91 9876543212",
    });

    // 5. Create Subjects
    const subDSA = await Subject.create({
      name: "Data Structures & Algorithms",
      code: "CS201",
      semester: 3,
      credits: 4,
      departments: [deptCSE._id],
      faculty: facSharma._id,
    });

    const subDBMS = await Subject.create({
      name: "Database Management Systems",
      code: "CS301",
      semester: 4,
      credits: 4,
      departments: [deptCSE._id],
      faculty: facSharma._id,
    });

    const subOS = await Subject.create({
      name: "Operating Systems",
      code: "CS302",
      semester: 4,
      credits: 3,
      departments: [deptCSE._id],
      faculty: facPatel._id,
    });

    const subCN = await Subject.create({
      name: "Computer Networks",
      code: "CS401",
      semester: 5,
      credits: 3,
      departments: [deptCSE._id],
      faculty: facPatel._id,
    });

    const subDE = await Subject.create({
      name: "Digital Electronics",
      code: "EC201",
      semester: 3,
      credits: 4,
      departments: [deptECE._id],
      faculty: facReddy._id,
    });

    // 6. Create Students
    const studentAlice = await User.create({
      name: "Alice Johnson",
      email: "alice.cse@campuscore.edu",
      password: studentPass,
      role: "student",
      department: deptCSE._id,
      regNo: "21CS001",
      semester: 4,
    });

    const studentBob = await User.create({
      name: "Bob Williams (Low Attendance)",
      email: "bob.cse@campuscore.edu",
      password: studentPass,
      role: "student",
      department: deptCSE._id,
      regNo: "21CS002",
      semester: 4,
    });

    const studentCharlie = await User.create({
      name: "Charlie Brown",
      email: "charlie.cse@campuscore.edu",
      password: studentPass,
      role: "student",
      department: deptCSE._id,
      regNo: "21CS003",
      semester: 4,
    });

    const studentDavid = await User.create({
      name: "David Miller (Critical)",
      email: "david.cse@campuscore.edu",
      password: studentPass,
      role: "student",
      department: deptCSE._id,
      regNo: "21CS004",
      semester: 4,
    });

    const studentEva = await User.create({
      name: "Eva Martinez",
      email: "eva.ece@campuscore.edu",
      password: studentPass,
      role: "student",
      department: deptECE._id,
      regNo: "21EC001",
      semester: 3,
    });

    // 7. Generate Real Attendance Records (Past 10 academic days)
    const attendanceRecords = [];
    const today = new Date();

    for (let dayOffset = 1; dayOffset <= 10; dayOffset++) {
      const attDate = new Date(today);
      attDate.setDate(today.getDate() - dayOffset);
      attDate.setHours(0, 0, 0, 0);

      // Skip Sundays
      if (attDate.getDay() === 0) continue;

      // Alice: 90% attendance
      attendanceRecords.push({
        student: studentAlice._id,
        faculty: facSharma._id,
        subject: subDSA._id,
        department: deptCSE._id,
        date: attDate,
        status: dayOffset === 4 ? "absent" : "present",
      });

      attendanceRecords.push({
        student: studentAlice._id,
        faculty: facPatel._id,
        subject: subDBMS._id,
        department: deptCSE._id,
        date: attDate,
        status: "present",
      });

      // Bob: 55% attendance (Triggers Low Attendance Warning!)
      attendanceRecords.push({
        student: studentBob._id,
        faculty: facSharma._id,
        subject: subDSA._id,
        department: deptCSE._id,
        date: attDate,
        status: dayOffset % 2 === 0 ? "present" : "absent",
      });

      attendanceRecords.push({
        student: studentBob._id,
        faculty: facPatel._id,
        subject: subDBMS._id,
        department: deptCSE._id,
        date: attDate,
        status: dayOffset % 3 === 0 ? "present" : "absent",
      });

      // Charlie: 80% attendance
      attendanceRecords.push({
        student: studentCharlie._id,
        faculty: facSharma._id,
        subject: subDSA._id,
        department: deptCSE._id,
        date: attDate,
        status: dayOffset === 2 || dayOffset === 7 ? "absent" : "present",
      });

      // David: 40% attendance (Triggers Critical Low Attendance Alert!)
      attendanceRecords.push({
        student: studentDavid._id,
        faculty: facSharma._id,
        subject: subDSA._id,
        department: deptCSE._id,
        date: attDate,
        status: dayOffset <= 3 ? "present" : "absent",
      });

      // Eva (ECE): 90% attendance
      attendanceRecords.push({
        student: studentEva._id,
        faculty: facReddy._id,
        subject: subDE._id,
        department: deptECE._id,
        date: attDate,
        status: dayOffset === 5 ? "absent" : "present",
      });
    }

    await Attendance.insertMany(attendanceRecords);

    // 8. Create sample audit logs
    await AuditLog.create([
      {
        userId: admin._id,
        userName: admin.name,
        userRole: admin.role,
        action: "SYSTEM_INITIALIZE",
        resource: "System",
        details: { message: "Seed database completed with 4-tier roles" },
      },
      {
        userId: facSharma._id,
        userName: facSharma.name,
        userRole: facSharma.role,
        action: "MARK_BATCH_ATTENDANCE",
        resource: "Attendance",
        details: { subject: subDSA.code, totalRecords: 10 },
      },
    ]);

    console.log("Seeding completed successfully!");
    console.log("==========================================");
    console.log("DEMO ACCOUNTS FOR INTERVIEW:");
    console.log("Admin:    admin@campuscore.edu    / Admin@123");
    console.log("HOD CSE:  hod.cse@campuscore.edu  / Hod@123");
    console.log("Faculty:  prof.sharma@campuscore.edu / Faculty@123");
    console.log("Student:  alice.cse@campuscore.edu  / Student@123 (High Attendance)");
    console.log("Student:  bob.cse@campuscore.edu    / Student@123 (Low Attendance Alert <75%)");
    console.log("==========================================");
    process.exit(0);
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  }
};

seedDatabase();
