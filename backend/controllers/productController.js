const db = require("../database/db");

function getProducts(req, res) {
  try {
    const search = req.query.search || "";

    const products = db
      .prepare(
        `
        SELECT *
        FROM products
        WHERE name LIKE ?
           OR description LIKE ?
        ORDER BY id DESC
        `
      )
      .all(`%${search}%`, `%${search}%`);

    return res.json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Erreur getProducts:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function getProductById(req, res) {
  try {
    const { id } = req.params;

    const product = db.prepare("SELECT * FROM products WHERE id = ?").get(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Produit introuvable",
      });
    }

    return res.json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Erreur getProductById:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function createProduct(req, res) {
  try {
    const { name, description, price, tva } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Nom du produit obligatoire",
      });
    }

    const result = db
      .prepare(
        `
        INSERT INTO products (name, description, price, tva)
        VALUES (?, ?, ?, ?)
        `
      )
      .run(
        name,
        description || "",
        Number(price || 0),
        Number(tva || 0)
      );

    const product = db
      .prepare("SELECT * FROM products WHERE id = ?")
      .get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      message: "Produit ajouté avec succès",
      product,
    });
  } catch (error) {
    console.error("Erreur createProduct:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function updateProduct(req, res) {
  try {
    const { id } = req.params;
    const { name, description, price, tva } = req.body;

    const exists = db.prepare("SELECT id FROM products WHERE id = ?").get(id);

    if (!exists) {
      return res.status(404).json({
        success: false,
        message: "Produit introuvable",
      });
    }

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Nom du produit obligatoire",
      });
    }

    db.prepare(
      `
      UPDATE products
      SET name = ?,
          description = ?,
          price = ?,
          tva = ?
      WHERE id = ?
      `
    ).run(
      name,
      description || "",
      Number(price || 0),
      Number(tva || 0),
      id
    );

    const product = db.prepare("SELECT * FROM products WHERE id = ?").get(id);

    return res.json({
      success: true,
      message: "Produit modifié avec succès",
      product,
    });
  } catch (error) {
    console.error("Erreur updateProduct:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function deleteProduct(req, res) {
  try {
    const { id } = req.params;

    const exists = db.prepare("SELECT id FROM products WHERE id = ?").get(id);

    if (!exists) {
      return res.status(404).json({
        success: false,
        message: "Produit introuvable",
      });
    }

    db.prepare("DELETE FROM products WHERE id = ?").run(id);

    return res.json({
      success: true,
      message: "Produit supprimé avec succès",
    });
  } catch (error) {
    console.error("Erreur deleteProduct:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};