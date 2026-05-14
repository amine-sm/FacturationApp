const express = require("express");

const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");

const { verifyAdmin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", verifyAdmin, getProducts);
router.get("/:id", verifyAdmin, getProductById);
router.post("/", verifyAdmin, createProduct);
router.put("/:id", verifyAdmin, updateProduct);
router.delete("/:id", verifyAdmin, deleteProduct);

module.exports = router;