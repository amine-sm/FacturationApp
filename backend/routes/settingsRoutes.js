const express = require("express");

const {
  getCompanySettings,
  updateCompanySettings,
} = require("../controllers/settingsController");

const { verifyAdmin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/company", verifyAdmin, getCompanySettings);
router.put("/company", verifyAdmin, updateCompanySettings);

module.exports = router;