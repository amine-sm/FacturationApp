const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../database/db");

function generateToken(admin) {
  return jwt.sign(
    {
      id: admin.id,
      email: admin.email,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
}

function registerAdmin(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Nom, email et mot de passe obligatoires",
      });
    }

    const exists = db.prepare("SELECT id FROM admins WHERE email = ?").get(email);

    if (exists) {
      return res.status(400).json({
        success: false,
        message: "Cet email existe déjà",
      });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    const result = db
      .prepare(
        `
        INSERT INTO admins (name, email, password)
        VALUES (?, ?, ?)
        `
      )
      .run(name, email, hashedPassword);

    const admin = {
      id: result.lastInsertRowid,
      name,
      email,
    };

    const token = generateToken(admin);

    return res.status(201).json({
      success: true,
      message: "Admin créé avec succès",
      token,
      admin,
    });
  } catch (error) {
    console.error("Erreur registerAdmin:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function loginAdmin(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email et mot de passe obligatoires",
      });
    }

    const admin = db.prepare("SELECT * FROM admins WHERE email = ?").get(email);

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Email ou mot de passe incorrect",
      });
    }

    const validPassword = bcrypt.compareSync(password, admin.password);

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: "Email ou mot de passe incorrect",
      });
    }

    const cleanAdmin = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
    };

    const token = generateToken(cleanAdmin);

    return res.json({
      success: true,
      message: "Connexion réussie",
      token,
      admin: cleanAdmin,
    });
  } catch (error) {
    console.error("Erreur loginAdmin:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function getMe(req, res) {
  return res.json({
    success: true,
    admin: req.admin,
  });
}

module.exports = {
  registerAdmin,
  loginAdmin,
  getMe,
};