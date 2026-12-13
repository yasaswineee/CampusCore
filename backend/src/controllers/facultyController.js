const User = require("../models/User");
const Subject = require("../models/Subject");

const getMySubjects = async (req, res) => {
    try {
        const faculty = await User.findById(req.user.id);

        if (!faculty) {
            return res.status(404).json({
                message: "Faculty not found"
            });
        }

        if (faculty.role !== "faculty") {
            return res.status(403).json({
                message: "Only faculty can access this resource"
            });
        }

        const subjects = await Subject.find({
            faculty: faculty._id
        }).populate("departments");

        res.status(200).json({
            message: "Faculty subjects retrieved successfully",
            subjects
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = { getMySubjects };