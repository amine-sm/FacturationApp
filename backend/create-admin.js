const bcrypt = require("bcryptjs");
const path = require("path");
const db = require("./database/db");

const admin = {
  name: "Admin",
  email: "admin@gmail.com",
  password: "123456",
};

try {
  const exists = db
    .prepare("SELECT id, email FROM admins WHERE email = ?")
    .get(admin.email);

  if (exists) {
    console.log("⚠️ Admin existe déjà :", admin.email);
    process.exit(0);
  }

  const hashedPassword = bcrypt.hashSync(admin.password, 10);

  const result = db
    .prepare(
      `
      INSERT INTO admins (name, email, password)
      VALUES (?, ?, ?)
      `
    )
    .run(admin.name, admin.email, hashedPassword);

  console.log("✅ Admin créé avec succès");
  console.log("ID :", result.lastInsertRowid);
  console.log("Email :", admin.email);
  console.log("Mot de passe :", admin.password);

  process.exit(0);
} catch (error) {
  console.error("❌ Erreur création admin :", error.message);
  process.exit(1);
}