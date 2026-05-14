const db = require("../database/db");

function ensureCompanySettingsColumns() {
  const columns = db.prepare("PRAGMA table_info(company_settings)").all();
  const columnNames = columns.map((column) => column.name);

  const addColumnIfMissing = (name, sqlTypeWithDefault) => {
    if (!columnNames.includes(name)) {
      db.prepare(
        `ALTER TABLE company_settings ADD COLUMN ${name} ${sqlTypeWithDefault}`
      ).run();

      console.log(`✅ Colonne ajoutée company_settings.${name}`);
    }
  };

  addColumnIfMissing("company_name", "TEXT DEFAULT ''");
  addColumnIfMissing("slogan", "TEXT DEFAULT ''");
  addColumnIfMissing("address", "TEXT DEFAULT ''");
  addColumnIfMissing("city", "TEXT DEFAULT ''");
  addColumnIfMissing("country", "TEXT DEFAULT ''");
  addColumnIfMissing("phone", "TEXT DEFAULT ''");
  addColumnIfMissing("email", "TEXT DEFAULT ''");
  addColumnIfMissing("website", "TEXT DEFAULT ''");

  addColumnIfMissing("rc", "TEXT DEFAULT ''");
  addColumnIfMissing("nif", "TEXT DEFAULT ''");
  addColumnIfMissing("nis", "TEXT DEFAULT ''");
  addColumnIfMissing("ai", "TEXT DEFAULT ''");

  addColumnIfMissing("bank_name", "TEXT DEFAULT ''");
  addColumnIfMissing("rib", "TEXT DEFAULT ''");
  addColumnIfMissing("iban", "TEXT DEFAULT ''");
  addColumnIfMissing("bic", "TEXT DEFAULT ''");

  addColumnIfMissing("payment_mode", "TEXT DEFAULT 'Virement'");
  addColumnIfMissing("footer_text", "TEXT DEFAULT ''");
  addColumnIfMissing("logo_url", "TEXT DEFAULT ''");

  addColumnIfMissing("invoice_prefix", "TEXT DEFAULT 'FAC'");
  addColumnIfMissing("invoice_color", "TEXT DEFAULT '#333333'");
  addColumnIfMissing("invoice_accent_color", "TEXT DEFAULT '#FFC01E'");

  addColumnIfMissing("site_primary_color", "TEXT DEFAULT '#1B4F59'");
  addColumnIfMissing("site_accent_color", "TEXT DEFAULT '#FE5737'");
  addColumnIfMissing("site_background_color", "TEXT DEFAULT '#F6F8FB'");

  addColumnIfMissing("updated_at", "TEXT DEFAULT CURRENT_TIMESTAMP");
}

function ensureDefaultCompanySettings() {
  db.prepare(
    `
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
      site_background_color TEXT DEFAULT '#F6F8FB',

      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
    `
  ).run();

  ensureCompanySettingsColumns();

  const existing = db
    .prepare("SELECT id FROM company_settings WHERE id = 1")
    .get();

  if (!existing) {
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
      "#F6F8FB"
    );
  }
}

function getCompanySettings(req, res) {
  try {
    ensureDefaultCompanySettings();

    const settings = db
      .prepare("SELECT * FROM company_settings WHERE id = 1")
      .get();

    return res.json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error("Erreur getCompanySettings:", error);

    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function updateCompanySettings(req, res) {
  try {
    ensureDefaultCompanySettings();

    const {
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
      site_background_color,
    } = req.body;

    db.prepare(
      `
      UPDATE company_settings
      SET
        company_name = ?,
        slogan = ?,
        address = ?,
        city = ?,
        country = ?,
        phone = ?,
        email = ?,
        website = ?,

        rc = ?,
        nif = ?,
        nis = ?,
        ai = ?,

        bank_name = ?,
        rib = ?,
        iban = ?,
        bic = ?,

        payment_mode = ?,
        footer_text = ?,
        logo_url = ?,

        invoice_prefix = ?,
        invoice_color = ?,
        invoice_accent_color = ?,

        site_primary_color = ?,
        site_accent_color = ?,
        site_background_color = ?,

        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
      `
    ).run(
      company_name || "",
      slogan || "",
      address || "",
      city || "",
      country || "",
      phone || "",
      email || "",
      website || "",

      rc || "",
      nif || "",
      nis || "",
      ai || "",

      bank_name || "",
      rib || "",
      iban || "",
      bic || "",

      payment_mode || "Virement",
      footer_text || "",
      logo_url || "",

      invoice_prefix || "FAC",
      invoice_color || "#333333",
      invoice_accent_color || "#FFC01E",

      site_primary_color || "#1B4F59",
      site_accent_color || "#FE5737",
      site_background_color || "#F6F8FB"
    );

    const settings = db
      .prepare("SELECT * FROM company_settings WHERE id = 1")
      .get();

    return res.json({
      success: true,
      message: "Paramètres entreprise modifiés avec succès",
      settings,
    });
  } catch (error) {
    console.error("Erreur updateCompanySettings:", error);

    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

module.exports = {
  getCompanySettings,
  updateCompanySettings,
};