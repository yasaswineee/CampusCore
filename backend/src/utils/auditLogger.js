const AuditLog = require("../models/AuditLog");

/**
 * Creates an audit log entry
 * @param {Object} params
 * @param {Object} params.req - Express req object (optional, extracts user & IP)
 * @param {string} params.action - e.g. 'LOGIN', 'MARK_ATTENDANCE', 'CREATE_DEPT'
 * @param {string} params.resource - e.g. 'Attendance', 'Department', 'User'
 * @param {Object|string} params.details - Details of the operation
 */
const logAudit = async ({ req, action, resource, details }) => {
  try {
    let userId = null;
    let userName = "System";
    let userRole = "system";
    let ipAddress = "";

    if (req) {
      if (req.user) {
        userId = req.user.id || req.user._id || null;
        userName = req.user.name || "User";
        userRole = req.user.role || "unknown";
      }
      ipAddress =
        req.headers["x-forwarded-for"] ||
        req.socket?.remoteAddress ||
        req.ip ||
        "";
    }

    await AuditLog.create({
      userId,
      userName,
      userRole,
      action,
      resource,
      details,
      ipAddress,
    });
  } catch (err) {
    // Non-blocking: log errors silently to stdout so audit logging does not fail primary user transaction
    console.error("AuditLog Error:", err.message);
  }
};

module.exports = { logAudit };
