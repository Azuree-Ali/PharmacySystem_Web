const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');
const checkRole = require('../middlewares/checkRole');

// =======================
// ➕ Add Supplier (ADMIN)
// =======================
router.post('/', auth, checkRole('admin'), async (req, res) => {
  try {
    const { name, company, phone, email } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Supplier name is required' });
    }

    await db.query(
      `INSERT INTO suppliers (name, company, phone, email)
       VALUES (?, ?, ?, ?)`,
      [name, company, phone, email]
    );

    res.status(201).json({
      message: 'Supplier added successfully'
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// =======================
// 📋 Get All Suppliers
// =======================
router.get('/', auth, async (req, res) => {
  try {
    const [suppliers] = await db.query(
      'SELECT * FROM suppliers ORDER BY created_at DESC'
    );

    res.json(suppliers);

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// =======================
// ✏ Update Supplier (ADMIN)
// =======================
router.put('/:id', auth, checkRole('admin'), async (req, res) => {
  try {
    const { name, company, phone, email } = req.body;
    const supplierId = req.params.id;

    await db.query(
      `UPDATE suppliers
       SET name=?, company=?, phone=?, email=?
       WHERE id=?`,
      [name, company, phone, email, supplierId]
    );

    res.json({ message: 'Supplier updated successfully' });

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// =======================
// ❌ Delete Supplier (ADMIN)
// =======================
router.delete('/:id', auth, checkRole('admin'), async (req, res) => {
  try {
    const supplierId = req.params.id;

    await db.query(
      'DELETE FROM suppliers WHERE id=?',
      [supplierId]
    );

    res.json({ message: 'Supplier deleted successfully' });

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
