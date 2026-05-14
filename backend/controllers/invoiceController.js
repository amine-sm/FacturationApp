const db = require("../database/db");

function generateInvoiceNumber() {
  const year = new Date().getFullYear();

  const lastInvoice = db
    .prepare(
      `
      SELECT invoice_number
      FROM invoices
      WHERE invoice_number LIKE ?
      ORDER BY id DESC
      LIMIT 1
      `
    )
    .get(`FAC-${year}-%`);

  let nextNumber = 1;

  if (lastInvoice && lastInvoice.invoice_number) {
    const lastNumber = Number(lastInvoice.invoice_number.split("-")[2]);
    nextNumber = lastNumber + 1;
  }

  return `FAC-${year}-${String(nextNumber).padStart(4, "0")}`;
}

function calculateInvoiceTotals(items, discount = 0) {
  let subtotal = 0;
  let tvaTotal = 0;

  const calculatedItems = items.map((item) => {
    const quantity = Number(item.quantity || 1);
    const unitPrice = Number(item.unit_price || 0);
    const tva = Number(item.tva || 0);

    const lineHT = quantity * unitPrice;
    const lineTVA = lineHT * (tva / 100);
    const lineTotal = lineHT + lineTVA;

    subtotal += lineHT;
    tvaTotal += lineTVA;

    return {
      product_id: item.product_id || null,
      description: item.description || "",
      quantity,
      unit_price: unitPrice,
      tva,
      total: lineTotal,
    };
  });

  const discountValue = Number(discount || 0);
  const total = subtotal + tvaTotal - discountValue;

  return {
    subtotal,
    tva_total: tvaTotal,
    discount: discountValue,
    total,
    items: calculatedItems,
  };
}

function getInvoices(req, res) {
  try {
    const status = req.query.status || "";
    const search = req.query.search || "";

    let sql = `
      SELECT 
        invoices.*,
        clients.name AS client_name,
        clients.email AS client_email,
        clients.phone AS client_phone
      FROM invoices
      LEFT JOIN clients ON clients.id = invoices.client_id
      WHERE 1 = 1
    `;

    const params = [];

    if (status) {
      sql += ` AND invoices.status = ? `;
      params.push(status);
    }

    if (search) {
      sql += `
        AND (
          invoices.invoice_number LIKE ?
          OR clients.name LIKE ?
          OR clients.phone LIKE ?
          OR clients.email LIKE ?
        )
      `;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ` ORDER BY invoices.id DESC `;

    const invoices = db.prepare(sql).all(...params);

    return res.json({
      success: true,
      invoices,
    });
  } catch (error) {
    console.error("Erreur getInvoices:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function getInvoiceById(req, res) {
  try {
    const { id } = req.params;

    const invoice = db
      .prepare(
        `
        SELECT 
          invoices.*,
          clients.name AS client_name,
          clients.email AS client_email,
          clients.phone AS client_phone,
          clients.address AS client_address,
          clients.nif AS client_nif,
          clients.nis AS client_nis,
          clients.rc AS client_rc,
          clients.ai AS client_ai
        FROM invoices
        LEFT JOIN clients ON clients.id = invoices.client_id
        WHERE invoices.id = ?
        `
      )
      .get(id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Facture introuvable",
      });
    }

    const items = db
      .prepare(
        `
        SELECT *
        FROM invoice_items
        WHERE invoice_id = ?
        ORDER BY id ASC
        `
      )
      .all(id);

    const payments = db
      .prepare(
        `
        SELECT *
        FROM payments
        WHERE invoice_id = ?
        ORDER BY id DESC
        `
      )
      .all(id);

    const paidAmountRow = db
      .prepare(
        `
        SELECT COALESCE(SUM(amount), 0) AS paid_amount
        FROM payments
        WHERE invoice_id = ?
        `
      )
      .get(id);

    return res.json({
      success: true,
      invoice: {
        ...invoice,
        items,
        payments,
        paid_amount: paidAmountRow.paid_amount,
        remaining_amount: invoice.total - paidAmountRow.paid_amount,
      },
    });
  } catch (error) {
    console.error("Erreur getInvoiceById:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function createInvoice(req, res) {
  const transaction = db.transaction((data) => {
    const {
      client_id,
      items,
      discount,
      issue_date,
      due_date,
      notes,
      status,
    } = data;

    if (!client_id) {
      throw new Error("Client obligatoire");
    }

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("La facture doit contenir au moins une ligne");
    }

    const client = db.prepare("SELECT id FROM clients WHERE id = ?").get(client_id);

    if (!client) {
      throw new Error("Client introuvable");
    }

    const totals = calculateInvoiceTotals(items, discount);
    const invoiceNumber = generateInvoiceNumber();

    const result = db
      .prepare(
        `
        INSERT INTO invoices (
          invoice_number,
          client_id,
          status,
          subtotal,
          tva_total,
          discount,
          total,
          issue_date,
          due_date,
          notes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        invoiceNumber,
        client_id,
        status || "draft",
        totals.subtotal,
        totals.tva_total,
        totals.discount,
        totals.total,
        issue_date || new Date().toISOString().slice(0, 10),
        due_date || "",
        notes || ""
      );

    const invoiceId = result.lastInsertRowid;

    const insertItem = db.prepare(
      `
      INSERT INTO invoice_items (
        invoice_id,
        product_id,
        description,
        quantity,
        unit_price,
        tva,
        total
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `
    );

    for (const item of totals.items) {
      insertItem.run(
        invoiceId,
        item.product_id,
        item.description,
        item.quantity,
        item.unit_price,
        item.tva,
        item.total
      );
    }

    return invoiceId;
  });

  try {
    const invoiceId = transaction(req.body);

    const invoice = db
      .prepare("SELECT * FROM invoices WHERE id = ?")
      .get(invoiceId);

    return res.status(201).json({
      success: true,
      message: "Facture créée avec succès",
      invoice,
    });
  } catch (error) {
    console.error("Erreur createInvoice:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Erreur lors de la création de la facture",
    });
  }
}

function updateInvoiceStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatus = ["draft", "sent", "paid", "cancelled"];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Statut invalide",
      });
    }

    const invoice = db.prepare("SELECT id FROM invoices WHERE id = ?").get(id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Facture introuvable",
      });
    }

    db.prepare("UPDATE invoices SET status = ? WHERE id = ?").run(status, id);

    const updatedInvoice = db.prepare("SELECT * FROM invoices WHERE id = ?").get(id);

    return res.json({
      success: true,
      message: "Statut modifié avec succès",
      invoice: updatedInvoice,
    });
  } catch (error) {
    console.error("Erreur updateInvoiceStatus:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function deleteInvoice(req, res) {
  try {
    const { id } = req.params;

    const invoice = db.prepare("SELECT id FROM invoices WHERE id = ?").get(id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Facture introuvable",
      });
    }

    db.prepare("DELETE FROM invoices WHERE id = ?").run(id);

    return res.json({
      success: true,
      message: "Facture supprimée avec succès",
    });
  } catch (error) {
    console.error("Erreur deleteInvoice:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}
function updateInvoice(req, res) {
  const transaction = db.transaction((id, data) => {
    const {
      client_id,
      items,
      discount,
      issue_date,
      due_date,
      notes,
      status,
    } = data;

    const invoice = db.prepare("SELECT * FROM invoices WHERE id = ?").get(id);

    if (!invoice) {
      throw new Error("Facture introuvable");
    }

    if (!client_id) {
      throw new Error("Client obligatoire");
    }

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("La facture doit contenir au moins une ligne");
    }

    const client = db.prepare("SELECT id FROM clients WHERE id = ?").get(client_id);

    if (!client) {
      throw new Error("Client introuvable");
    }

    const totals = calculateInvoiceTotals(items, discount);

    db.prepare(
      `
      UPDATE invoices
      SET client_id = ?,
          status = ?,
          subtotal = ?,
          tva_total = ?,
          discount = ?,
          total = ?,
          issue_date = ?,
          due_date = ?,
          notes = ?
      WHERE id = ?
      `
    ).run(
      client_id,
      status || invoice.status || "draft",
      totals.subtotal,
      totals.tva_total,
      totals.discount,
      totals.total,
      issue_date || invoice.issue_date,
      due_date || "",
      notes || "",
      id
    );

    db.prepare("DELETE FROM invoice_items WHERE invoice_id = ?").run(id);

    const insertItem = db.prepare(
      `
      INSERT INTO invoice_items (
        invoice_id,
        product_id,
        description,
        quantity,
        unit_price,
        tva,
        total
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `
    );

    for (const item of totals.items) {
      insertItem.run(
        id,
        item.product_id,
        item.description,
        item.quantity,
        item.unit_price,
        item.tva,
        item.total
      );
    }

    return id;
  });

  try {
    const { id } = req.params;

    const invoiceId = transaction(id, req.body);

    const invoice = db
      .prepare("SELECT * FROM invoices WHERE id = ?")
      .get(invoiceId);

    return res.json({
      success: true,
      message: "Facture modifiée avec succès",
      invoice,
    });
  } catch (error) {
    console.error("Erreur updateInvoice:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Erreur lors de la modification de la facture",
    });
  }
}
module.exports = {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoiceStatus,
  deleteInvoice,updateInvoice,
};