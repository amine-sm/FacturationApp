const express = require("express");

const {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  updateInvoiceStatus,
  deleteInvoice,
} = require("../controllers/invoiceController");

const { verifyAdmin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", verifyAdmin, getInvoices);
router.get("/:id", verifyAdmin, getInvoiceById);
router.post("/", verifyAdmin, createInvoice);
router.put("/:id", verifyAdmin, updateInvoice);
router.patch("/:id/status", verifyAdmin, updateInvoiceStatus);
router.delete("/:id", verifyAdmin, deleteInvoice);

module.exports = router;