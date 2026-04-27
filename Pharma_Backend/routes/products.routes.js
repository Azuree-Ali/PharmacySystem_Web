const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');
const checkRole = require('../middlewares/checkRole');


// =======================
// ➕ Add Product (ADMIN)
// =======================
router.post('/', auth, checkRole('admin'), async (req, res) => {
  try {
    const { name, category_id, supplier_id, price, stock } = req.body;

    // ✅ Validation صح (stock ممكن = 0)
    if (
      !name ||
      !category_id ||
      !supplier_id ||
      price === undefined ||
      stock === undefined
    ) {
      return res.status(400).json({
        message: 'Missing required fields'
      });
    }

    await db.query(
      `INSERT INTO products 
       (name, category_id, supplier_id, price, stock)
       VALUES (?, ?, ?, ?, ?)`,
      [name, category_id, supplier_id, price, stock]
    );

    res.status(201).json({
      message: 'Product added successfully'
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


// =======================
// 📋 Get All Products
// =======================
router.get('/', auth, async (req, res) => {
  try {
    const [products] = await db.query(`
      SELECT 
        p.id,
        p.name,
        p.price,
        p.stock,
        c.name AS category,
        s.name AS supplier
      FROM products p
      JOIN categories c ON p.category_id = c.id
      JOIN suppliers s ON p.supplier_id = s.id
      ORDER BY p.created_at DESC
    `);

    res.json(products);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


// =======================
// 🔍 Get Product By ID
// =======================
router.get('/:id', auth, async (req, res) => {
  try {
    const productId = req.params.id;

    const [[product]] = await db.query(
      'SELECT * FROM products WHERE id = ?',
      [productId]
    );

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(product);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


// =======================
// ✏ Update Product (ADMIN)
// =======================
router.put('/:id', auth, checkRole('admin'), async (req, res) => {
  try {
    const { name, category_id, supplier_id, price, stock } = req.body;
    const productId = req.params.id;

    await db.query(
      `UPDATE products 
       SET name=?, category_id=?, supplier_id=?, price=?, stock=?
       WHERE id=?`,
      [name, category_id, supplier_id, price, stock, productId]
    );

    res.json({ message: 'Product updated successfully' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


// =======================
// ❌ Delete Product (ADMIN)
// =======================
router.delete('/:id', auth, checkRole('admin'), async (req, res) => {
  try {
    const productId = req.params.id;

    await db.query(
      'DELETE FROM products WHERE id = ?',
      [productId]
    );

    res.json({ message: 'Product deleted successfully' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
