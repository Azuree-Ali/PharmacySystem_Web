const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');
const checkRole = require('../middlewares/checkRole');

/**
 * DAILY SALES REPORT
 * Admin only
 * ?date=YYYY-MM-DD
 */
router.get('/daily', auth, checkRole('admin'), async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        message: 'Date is required (YYYY-MM-DD)'
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        DATE(i.created_at) AS date,
        COUNT(i.id) AS total_invoices,
        SUM(ii.quantity) AS total_items,
        SUM(i.total) AS total_amount
      FROM invoices i
      JOIN invoice_items ii ON i.id = ii.invoice_id
      WHERE DATE(i.created_at) = ?
      `,
      [date]
    );

    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * MONTHLY SALES REPORT
 * Admin only
 * ?year=YYYY&month=MM
 */
router.get('/monthly', auth, checkRole('admin'), async (req, res) => {
  try {
    const { year, month } = req.query;

    if (!year || !month) {
      return res.status(400).json({
        message: 'Year and month are required'
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        CONCAT(?, '-', LPAD(?, 2, '0')) AS month,
        COUNT(DISTINCT i.id) AS total_invoices,
        SUM(ii.quantity) AS total_items,
        SUM(i.total) AS total_amount
      FROM invoices i
      JOIN invoice_items ii ON i.id = ii.invoice_id
      WHERE YEAR(i.created_at) = ?
        AND MONTH(i.created_at) = ?
      `,
      [year, month, year, month]
    );

    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/suppliers/top', auth, async (req, res) => {
  const [rows] = await db.query(`
    SELECT s.name, COUNT(po.id) orders_count, SUM(po.total) total_spent
    FROM suppliers s
    JOIN purchase_orders po ON s.id = po.supplier_id
    WHERE po.status='received'
    GROUP BY s.id
    ORDER BY total_spent DESC
  `);

  res.json(rows);
});

module.exports = router;
