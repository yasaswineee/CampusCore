const express = require("express");
const router = express.Router();
const { register, login , getMe} = require("../controllers/authController");
const { protect, authorize } = require("../middlewares/authMiddleware");
const { loginRateLimiter } = require("../middlewares/rateLimitMiddleware");


router.post("/register", protect, authorize("admin"), register);
router.post("/login", loginRateLimiter, login);
router.get("/me",protect,getMe);

module.exports = router;