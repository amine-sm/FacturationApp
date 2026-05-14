const express = require("express");

const {
  registerAdmin,
  loginAdmin,
  getMe,
} = require("../controllers/authController");

const { verifyAdmin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", registerAdmin);
router.post("/login", loginAdmin);
router.get("/me", verifyAdmin, getMe);

module.exports = router;