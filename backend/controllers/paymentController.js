const db = require("../database/db");

function refreshInvoiceStatus(invoiceId) {
  const invoice = db
    .prepare("SELECT * FROM invoices WHERE id = ?")
    .get(invoiceId);

  if (!invoice) {
    return;
  }

  const row = db
    .prepare(
      `
      SELECT COALESCE(SUM(amount), 0) AS paid_amount
      FROM payments
      WHERE invoice_id = ?
      `
    )
    .get(invoiceId);

  const paidAmount = Number(row.paid_amount || 0);
  const total = Number(invoice.total || 0);

  if (paidAmount >= total && total > 0) {
    db.prepare("UPDATE invoices SET status = 'paid' WHERE id = ?").run(
      invoiceId
    );
  } else if (invoice.status === "paid" && paidAmount < total) {
    db.prepare("UPDATE invoices SET status = 'sent' WHERE id = ?").run(
      invoiceId
    );
  }
}

function getPaymentsByInvoice(req, res) {
  try {
    const { invoiceId } = req.params;

    const invoice = db
      .prepare("SELECT id FROM invoices WHERE id = ?")
      .get(invoiceId);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Facture introuvable",
      });
    }

    const payments = db
      .prepare(
        `
        SELECT *
        FROM payments
        WHERE invoice_id = ?
        ORDER BY id DESC
        `
      )
      .all(invoiceId);

    return res.json({
      success: true,
      payments,
    });
  } catch (error) {
    console.error("Erreur getPaymentsByInvoice:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function createPayment(req, res) {
  try {
    const { invoice_id, amount, method, payment_date, note } = req.body;

    if (!invoice_id) {
      return res.status(400).json({
        success: false,
        message: "Facture obligatoire",
      });
    }

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Montant invalide",
      });
    }

    const invoice = db
      .prepare("SELECT * FROM invoices WHERE id = ?")
      .get(invoice_id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Facture introuvable",
      });
    }

    const paidRow = db
      .prepare(
        `
        SELECT COALESCE(SUM(amount), 0) AS paid_amount
        FROM payments
        WHERE invoice_id = ?
        `
      )
      .get(invoice_id);

    const paidAmount = Number(paidRow.paid_amount || 0);
    const remainingAmount = Number(invoice.total || 0) - paidAmount;

    if (Number(amount) > remainingAmount && remainingAmount > 0) {
      return res.status(400).json({
        success: false,
        message: `Le montant dépasse le reste à payer (${remainingAmount})`,
      });
    }

    const result = db
      .prepare(
        `
        INSERT INTO payments (
          invoice_id,
          amount,
          method,
          payment_date,
          note
        )
        VALUES (?, ?, ?, ?, ?)
        `
      )
      .run(
        invoice_id,
        Number(amount),
        method || "cash",
        payment_date || new Date().toISOString().slice(0, 10),
        note || ""
      );

    refreshInvoiceStatus(invoice_id);

    const payment = db
      .prepare("SELECT * FROM payments WHERE id = ?")
      .get(result.lastInsertRowid);

    const updatedInvoice = db
      .prepare("SELECT * FROM invoices WHERE id = ?")
      .get(invoice_id);

    return res.status(201).json({
      success: true,
      message: "Paiement ajouté avec succès",
      payment,
      invoice: updatedInvoice,
    });
  } catch (error) {
    console.error("Erreur createPayment:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

function deletePayment(req, res) {
  try {
    const { id } = req.params;

    const payment = db.prepare("SELECT * FROM payments WHERE id = ?").get(id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Paiement introuvable",
      });
    }

    db.prepare("DELETE FROM payments WHERE id = ?").run(id);

    refreshInvoiceStatus(payment.invoice_id);

    return res.json({
      success: true,
      message: "Paiement supprimé avec succès",
    });
  } catch (error) {
    console.error("Erreur deletePayment:", error);
    return res.status(500).json({
      success: false,
      message: "Erreur serveur",
    });
  }
}

module.exports = {
  getPaymentsByInvoice,
  createPayment,
  deletePayment,
};