const AuditLog = require("../models/AuditLog");

const getAuditLogs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const action = req.query.action || "";
    const resource = req.query.resource || "";

    const skip = (page - 1) * limit;

    const filter = {};
    if (action) filter.action = action;
    if (resource) filter.resource = resource;

    const total = await AuditLog.countDocuments(filter);
    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      success: true,
      message: "Audit logs retrieved successfully",
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit) || 1,
        totalItems: total,
        limit,
      },
      logs,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAuditLogs };
