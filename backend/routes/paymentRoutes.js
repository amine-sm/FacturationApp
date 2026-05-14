const express = require("express");

const {
  getPaymentsByInvoice,
  createPayment,
  deletePayment,
} = require("../controllers/paymentController");

const { verifyAdmin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/invoice/:invoiceId", verifyAdmin, getPaymentsByInvoice);
router.post("/", verifyAdmin, createPayment);
router.delete("/:id", verifyAdmin, deletePayment);

module.exports = router;