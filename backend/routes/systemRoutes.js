const express = require("express");
const path = require("path");
const multer = require("multer");

const {
  getCurrentDatabase,
  getTablesDebug,
  downloadBackup,
  selectDatabaseByUpload,
  selectDatabaseByPath,
} = require("../controllers/systemController");

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "..", "database"));
  },
  filename: function (req, file, cb) {
    cb(null, "selected.sqlite");
  },
});

const upload = multer({
  storage,
  fileFilter: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();

    if (![".sqlite", ".db", ".sqlite3"].includes(ext)) {
      return cb(new Error("Format invalide. Utilisez .sqlite, .db ou .sqlite3"));
    }

    cb(null, true);
  },
});

router.get("/database", getCurrentDatabase);
router.get("/tables", getTablesDebug);
router.get("/backup", downloadBackup);

router.post("/select-upload", upload.single("database"), selectDatabaseByUpload);
router.post("/select-path", selectDatabaseByPath);

module.exports = router;