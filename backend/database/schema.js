const bcrypt = require("bcryptjs");

function initializeDatabase(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      nif TEXT DEFAULT '',
      nis TEXT DEFAULT '',
      rc TEXT DEFAULT '',
      ai TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      price REAL DEFAULT 0,
      tva REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      client_id INTEGER NOT NULL,
      status TEXT DEFAULT 'draft',
      subtotal REAL DEFAULT 0,
      tva_total REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      total REAL DEFAULT 0,
      issue_date TEXT DEFAULT '',
      due_date TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      product_id INTEGER,
      description TEXT NOT NULL,
      quantity REAL DEFAULT 1,
      unit_price REAL DEFAULT 0,
      tva REAL DEFAULT 0,
      total REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      amount REAL DEFAULT 0,
      method TEXT DEFAULT 'cash',
      payment_date TEXT DEFAULT '',
      note TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS company_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,

      company_name TEXT DEFAULT '',
      slogan TEXT DEFAULT '',
      address TEXT DEFAULT '',
      city TEXT DEFAULT '',
      country TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      website TEXT DEFAULT '',

      rc TEXT DEFAULT '',
      nif TEXT DEFAULT '',
      nis TEXT DEFAULT '',
      ai TEXT DEFAULT '',

      bank_name TEXT DEFAULT '',
      rib TEXT DEFAULT '',
      iban TEXT DEFAULT '',
      bic TEXT DEFAULT '',

      payment_mode TEXT DEFAULT 'Virement',
      footer_text TEXT DEFAULT '',
      logo_url TEXT DEFAULT '',

      invoice_prefix TEXT DEFAULT 'FAC',
      invoice_color TEXT DEFAULT '#333333',
      invoice_accent_color TEXT DEFAULT '#FFC01E',

      site_primary_color TEXT DEFAULT '#1B4F59',
      site_accent_color TEXT DEFAULT '#FE5737',
      site_background_color TEXT DEFAULT '#FFFFFF',

      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS app_metadata (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      value TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  ensureCompanySettingsColumns(db);
  ensureDefaultCompanySettings(db);
  ensureAppMetadata(db);
  ensureDefaultAdmin(db);

  console.log("✅ Tables SQLite vérifiées/créées");
}

function ensureColumn(db, tableName, columnName, definition) {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
  const exists = columns.some((column) => column.name === columnName);

  if (!exists) {
    db.prepare(
      `ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`
    ).run();

    console.log(`✅ Colonne ajoutée : ${tableName}.${columnName}`);
  }
}

function ensureCompanySettingsColumns(db) {
  ensureColumn(db, "company_settings", "company_name", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "slogan", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "address", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "city", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "country", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "phone", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "email", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "website", "TEXT DEFAULT ''");

  ensureColumn(db, "company_settings", "rc", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "nif", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "nis", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "ai", "TEXT DEFAULT ''");

  ensureColumn(db, "company_settings", "bank_name", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "rib", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "iban", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "bic", "TEXT DEFAULT ''");

  ensureColumn(
    db,
    "company_settings",
    "payment_mode",
    "TEXT DEFAULT 'Virement'"
  );
  ensureColumn(db, "company_settings", "footer_text", "TEXT DEFAULT ''");
  ensureColumn(db, "company_settings", "logo_url", "TEXT DEFAULT ''");

  ensureColumn(
    db,
    "company_settings",
    "invoice_prefix",
    "TEXT DEFAULT 'FAC'"
  );
  ensureColumn(
    db,
    "company_settings",
    "invoice_color",
    "TEXT DEFAULT '#333333'"
  );
  ensureColumn(
    db,
    "company_settings",
    "invoice_accent_color",
    "TEXT DEFAULT '#FFC01E'"
  );

  ensureColumn(
    db,
    "company_settings",
    "site_primary_color",
    "TEXT DEFAULT '#1B4F59'"
  );
  ensureColumn(
    db,
    "company_settings",
    "site_accent_color",
    "TEXT DEFAULT '#FE5737'"
  );
  ensureColumn(
    db,
    "company_settings",
    "site_background_color",
    "TEXT DEFAULT '#FFFFFF'"
  );

  ensureColumn(
    db,
    "company_settings",
    "updated_at",
    "TEXT DEFAULT CURRENT_TIMESTAMP"
  );
}

function ensureDefaultCompanySettings(db) {
  const existing = db
    .prepare("SELECT id FROM company_settings WHERE id = 1")
    .get();

  if (existing) {
    return;
  }

  db.prepare(
    `
    INSERT INTO company_settings (
      id,
      company_name,
      slogan,
      address,
      city,
      country,
      phone,
      email,
      website,
      rc,
      nif,
      nis,
      ai,
      bank_name,
      rib,
      iban,
      bic,
      payment_mode,
      footer_text,
      logo_url,
      invoice_prefix,
      invoice_color,
      invoice_accent_color,
      site_primary_color,
      site_accent_color,
      site_background_color
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
  ).run(
    1,
    "Votre Entreprise",
    "Solutions professionnelles",
    "Adresse de votre entreprise",
    "Alger",
    "Algérie",
    "0550 00 00 00",
    "contact@entreprise.com",
    "www.entreprise.com",
    "",
    "",
    "",
    "",
    "Banque",
    "RIB",
    "IBAN",
    "BIC",
    "Virement",
    "Merci pour votre confiance.",
    "",
    "FAC",
    "#333333",
    "#FFC01E",
    "#1B4F59",
    "#FE5737",
    "#FFFFFF"
  );

  console.log("✅ Paramètres entreprise par défaut créés");
}

function ensureAppMetadata(db) {
  const appVersion = db
    .prepare("SELECT id FROM app_metadata WHERE key = ?")
    .get("app_version");

  if (!appVersion) {
    db.prepare(
      `
      INSERT INTO app_metadata (key, value)
      VALUES (?, ?)
      `
    ).run("app_version", "1.0.0");
  }

  const databaseVersion = db
    .prepare("SELECT id FROM app_metadata WHERE key = ?")
    .get("database_version");

  if (!databaseVersion) {
    db.prepare(
      `
      INSERT INTO app_metadata (key, value)
      VALUES (?, ?)
      `
    ).run("database_version", "1");
  }

  console.log("✅ Métadonnées application/base vérifiées");
}

function ensureDefaultAdmin(db) {
  const adminCountRow = db
    .prepare("SELECT COUNT(*) AS total FROM admins")
    .get();

  const totalAdmins = Number(adminCountRow?.total || 0);

  if (totalAdmins > 0) {
    console.log("ℹ️ Admin déjà existant, création par défaut ignorée");
    return;
  }

  const defaultAdmin = {
    name: "Admin",
    email: "admin@gmail.com",
    password: "admin123",
  };

  const hashedPassword = bcrypt.hashSync(defaultAdmin.password, 10);

  db.prepare(
    `
    INSERT INTO admins (name, email, password)
    VALUES (?, ?, ?)
    `
  ).run(defaultAdmin.name, defaultAdmin.email, hashedPassword);

  console.log("✅ Admin par défaut créé");
  console.log("📧 Email :", defaultAdmin.email);
  console.log("🔑 Mot de passe :", defaultAdmin.password);
}

module.exports = {
  initializeDatabase,
};