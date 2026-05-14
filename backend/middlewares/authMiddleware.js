const jwt = require("jsonwebtoken");
const db = require("../database/db");

function verifyAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Token manquant",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const admin = db
      .prepare("SELECT id, name, email FROM admins WHERE id = ?")
      .get(decoded.id);

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Admin introuvable",
      });
    }

    req.admin = admin;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token invalide ou expiré",
    });
  }
}

module.exports = {
  verifyAdmin,
};