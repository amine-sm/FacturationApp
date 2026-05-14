const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const DEFAULT_DB_PATH =
  process.env.SQLITE_PATH || path.join(__dirname, "facturation.sqlite");

let currentDbPath = DEFAULT_DB_PATH;
let currentDb = null;

function ensureDatabaseFolder(dbPath) {
  const folder = path.dirname(dbPath);

  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder, { recursive: true });
  }
}

function openDatabase(dbPath = currentDbPath) {
  const finalPath = path.resolve(dbPath);

  ensureDatabaseFolder(finalPath);

  if (currentDb) {
    try {
      currentDb.close();
    } catch (error) {
      console.warn("⚠️ Ancienne base déjà fermée");
    }
  }

  currentDbPath = finalPath;

  currentDb = new Database(currentDbPath);

  currentDb.pragma("journal_mode = WAL");
  currentDb.pragma("foreign_keys = ON");

  console.log("✅ SQLite connecté :", currentDbPath);

  return currentDb;
}

function getDb() {
  if (!currentDb) {
    openDatabase(currentDbPath);
  }

  return currentDb;
}

function getDatabasePath() {
  return currentDbPath;
}

function setDatabasePath(dbPath) {
  if (!dbPath) {
    throw new Error("Chemin de base de données obligatoire");
  }

  return openDatabase(dbPath);
}

async function backupDatabase(destinationPath) {
  const db = getDb();

  ensureDatabaseFolder(destinationPath);

  await db.backup(destinationPath);

  return destinationPath;
}

/**
 * Proxy important :
 * - db.prepare()
 * - db.exec()
 * - db.transaction()
 * continuent de marcher
 *
 * Et on ajoute :
 * - db.getDatabasePath()
 * - db.setDatabasePath()
 * - db.backupDatabase()
 */
const dbProxy = new Proxy(
  {},
  {
    get(target, prop) {
      if (prop === "getDb") return getDb;
      if (prop === "openDatabase") return openDatabase;
      if (prop === "getDatabasePath") return getDatabasePath;
      if (prop === "setDatabasePath") return setDatabasePath;
      if (prop === "backupDatabase") return backupDatabase;

      const db = getDb();
      const value = db[prop];

      if (typeof value === "function") {
        return value.bind(db);
      }

      return value;
    },
  }
);

module.exports = dbProxy;