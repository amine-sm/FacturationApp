const fs = require("fs");
const path = require("path");
const AdmZip = require("adm-zip");

const db = require("../database/db");
const { initializeDatabase } = require("../database/schema");

function getCurrentDatabase(req, res) {
  try {
    const dbPath = db.getDatabasePath();

    return res.json({
      success: true,
      database: {
        path: dbPath,
        name: path.basename(dbPath),
      },
    });
  } catch (error) {
    console.error("Erreur getCurrentDatabase:", error);

    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
      error: error.message,
    });
  }
}

function getMetadataValue(key, defaultValue = "") {
  try {
    const row = db
      .prepare("SELECT value FROM app_metadata WHERE key = ?")
      .get(key);

    return row?.value || defaultValue;
  } catch (error) {
    return defaultValue;
  }
}

function getTablesInfo() {
  try {
    const tables = db
      .prepare(
        `
        SELECT name
        FROM sqlite_master
        WHERE type = 'table'
          AND name NOT LIKE 'sqlite_%'
        ORDER BY name
        `
      )
      .all();

    return tables.map((table) => {
      const safeTableName = table.name.replace(/"/g, '""');

      const countRow = db
        .prepare(`SELECT COUNT(*) AS total FROM "${safeTableName}"`)
        .get();

      return {
        table: table.name,
        rows: Number(countRow?.total || 0),
      };
    });
  } catch (error) {
    console.error("Erreur getTablesInfo:", error);
    return [];
  }
}

function getTablesDebug(req, res) {
  try {
    return res.json({
      success: true,
      database: {
        path: db.getDatabasePath(),
        name: path.basename(db.getDatabasePath()),
      },
      tables: getTablesInfo(),
    });
  } catch (error) {
    console.error("Erreur getTablesDebug:", error);

    return res.status(500).json({
      success: false,
      message: "Erreur lecture tables",
      error: error.message,
    });
  }
}

async function downloadBackup(req, res) {
  try {
    initializeDatabase(db);

    const backupsDir = path.join(__dirname, "..", "backups");

    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }

    const date = new Date()
      .toISOString()
      .replace(/:/g, "-")
      .replace(/\..+/, "");

    const backupSqliteName = `database-${date}.sqlite`;
    const manifestName = `manifest-${date}.json`;
    const zipName = `backup-facturation-${date}.zip`;

    const backupSqlitePath = path.join(backupsDir, backupSqliteName);
    const manifestPath = path.join(backupsDir, manifestName);
    const zipPath = path.join(backupsDir, zipName);

    console.log("📦 Création backup complet...");
    console.log("📍 Base active:", db.getDatabasePath());

    await db.backupDatabase(backupSqlitePath);

    if (!fs.existsSync(backupSqlitePath)) {
      throw new Error("Le fichier SQLite backup n'a pas été créé");
    }

    const manifest = {
      app: {
        name: "Facturation Pro",
        version: getMetadataValue("app_version", "1.0.0"),
      },
      database: {
        version: getMetadataValue("database_version", "1"),
        engine: "SQLite",
        original_path: db.getDatabasePath(),
        backup_file: "database.sqlite",
      },
      backup: {
        created_at: new Date().toISOString(),
        file_name: zipName,
        type: "full",
        includes_schema: true,
        includes_data: true,
        includes_all_tables: true,
      },
      tables: getTablesInfo(),
    };

    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

    if (!fs.existsSync(manifestPath)) {
      throw new Error("Le fichier manifest.json n'a pas été créé");
    }

    const zip = new AdmZip();

    zip.addLocalFile(backupSqlitePath, "", "database.sqlite");
    zip.addLocalFile(manifestPath, "", "manifest.json");

    zip.writeZip(zipPath);

    if (!fs.existsSync(zipPath)) {
      throw new Error("Le fichier ZIP n'a pas été créé");
    }

    console.log("✅ Backup ZIP créé:", zipPath);

    return res.download(zipPath, zipName, (error) => {
      if (error) {
        console.error("Erreur téléchargement backup:", error);
      }

      try {
        if (fs.existsSync(backupSqlitePath)) {
          fs.unlinkSync(backupSqlitePath);
        }

        if (fs.existsSync(manifestPath)) {
          fs.unlinkSync(manifestPath);
        }
      } catch (cleanupError) {
        console.warn("Erreur nettoyage fichiers temporaires:", cleanupError);
      }
    });
  } catch (error) {
    console.error("❌ Erreur downloadBackup:", error);

    return res.status(500).json({
      success: false,
      message: "Erreur création backup complet",
      error: error.message,
    });
  }
}

function selectDatabaseByUpload(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Aucun fichier SQLite sélectionné",
      });
    }

    const uploadedPath = req.file.path;

    db.setDatabasePath(uploadedPath);
    initializeDatabase(db);

    return res.json({
      success: true,
      message: "Base de données sélectionnée avec succès",
      database: {
        path: db.getDatabasePath(),
        name: path.basename(db.getDatabasePath()),
      },
      tables: getTablesInfo(),
    });
  } catch (error) {
    console.error("Erreur selectDatabaseByUpload:", error);

    return res.status(500).json({
      success: false,
      message: "Impossible de sélectionner cette base de données",
      error: error.message,
    });
  }
}

function selectDatabaseByPath(req, res) {
  try {
    const { dbPath } = req.body;

    if (!dbPath) {
      return res.status(400).json({
        success: false,
        message: "Chemin de base obligatoire",
      });
    }

    if (!fs.existsSync(dbPath)) {
      return res.status(404).json({
        success: false,
        message: "Fichier SQLite introuvable",
      });
    }

    db.setDatabasePath(dbPath);
    initializeDatabase(db);

    return res.json({
      success: true,
      message: "Base de données sélectionnée avec succès",
      database: {
        path: db.getDatabasePath(),
        name: path.basename(db.getDatabasePath()),
      },
      tables: getTablesInfo(),
    });
  } catch (error) {
    console.error("Erreur selectDatabaseByPath:", error);

    return res.status(500).json({
      success: false,
      message: "Impossible de sélectionner cette base de données",
      error: error.message,
    });
  }
}

module.exports = {
  getCurrentDatabase,
  getTablesDebug,
  downloadBackup,
  selectDatabaseByUpload,
  selectDatabaseByPath,
};