const express = require("express");

const {
  getClients,
  getClientById,
  createClient,
  updateClient,
  deleteClient,
} = require("../controllers/clientController");

const { verifyAdmin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", verifyAdmin, getClients);
router.get("/:id", verifyAdmin, getClientById);
router.post("/", verifyAdmin, createClient);
router.put("/:id", verifyAdmin, updateClient);
router.delete("/:id", verifyAdmin, deleteClient);

module.exports = router;