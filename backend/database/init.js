const db = require("./db");
const { initializeDatabase } = require("./schema");

initializeDatabase(db);

module.exports = db;