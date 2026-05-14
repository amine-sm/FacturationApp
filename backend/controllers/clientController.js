const db = require("../database/db");

function getClients(req, res) {
  try {
    const search = req.query.search || "";

    const clients = db
      .prepare(
        `
        SELECT *
        FROM clients
        WHERE name LIKE ?
           OR email LIKE ?
           OR phone LIKE ?
           OR nif LIKE ?
           OR rc LIKE ?
        ORDER BY id DESC
        `
      )
      .all(
        `%${search}%`,
        `%${search}%`,
        `%${search}%`,
        `%${search}%`,
        `%${search}%`
      );

    return res.json({
      success: true,
      clients,
    });
  } catch (error) {
    console.error("Erreur getClients:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function getClientById(req, res) {
  try {
    const { id } = req.params;

    const client = db.prepare("SELECT * FROM clients WHERE id = ?").get(id);

    if (!client) {
      return res.status(404).json({
        success: false,
        message: "Client introuvable",
      });
    }

    return res.json({
      success: true,
      client,
    });
  } catch (error) {
    console.error("Erreur getClientById:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function createClient(req, res) {
  try {
    const { name, email, phone, address, nif, nis, rc, ai } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Nom du client obligatoire",
      });
    }

    const result = db
      .prepare(
        `
        INSERT INTO clients (name, email, phone, address, nif, nis, rc, ai)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        name,
        email || "",
        phone || "",
        address || "",
        nif || "",
        nis || "",
        rc || "",
        ai || ""
      );

    const client = db
      .prepare("SELECT * FROM clients WHERE id = ?")
      .get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: "Client ajouté avec succès",
      client,
    });
  } catch (error) {
    console.error("Erreur createClient:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function updateClient(req, res) {
  try {
    const { id } = req.params;
    const { name, email, phone, address, nif, nis, rc, ai } = req.body;

    const exists = db.prepare("SELECT id FROM clients WHERE id = ?").get(id);

    if (!exists) {
      return res.status(404).json({
        success: false,
        message: "Client introuvable",
      });
    }

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Nom du client obligatoire",
      });
    }

    db.prepare(
      `
      UPDATE clients
      SET name = ?,
          email = ?,
          phone = ?,
          address = ?,
          nif = ?,
          nis = ?,
          rc = ?,
          ai = ?
      WHERE id = ?
      `
    ).run(
      name,
      email || "",
      phone || "",
      address || "",
      nif || "",
      nis || "",
      rc || "",
      ai || "",
      id
    );

    const client = db.prepare("SELECT * FROM clients WHERE id = ?").get(id);

    return res.json({
      success: true,
      message: "Client modifié avec succès",
      client,
    });
  } catch (error) {
    console.error("Erreur updateClient:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function deleteClient(req, res) {
  try {
    const { id } = req.params;

    const exists = db.prepare("SELECT id FROM clients WHERE id = ?").get(id);

    if (!exists) {
      return res.status(404).json({
        success: false,
        message: "Client introuvable",
      });
    }

    const invoice = db
      .prepare("SELECT id FROM invoices WHERE client_id = ? LIMIT 1")
      .get(id);

    if (invoice) {
      return res.status(400).json({
        success: false,
        message: "Impossible de supprimer ce client car il a des factures",
      });
    }

    db.prepare("DELETE FROM clients WHERE id = ?").run(id);

    return res.json({
      success: true,
      message: "Client supprimé avec succès",
    });
  } catch (error) {
    console.error("Erreur deleteClient:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

module.exports = {
  getClients,
  getClientById,
  createClient,
  updateClient,
  deleteClient,
};