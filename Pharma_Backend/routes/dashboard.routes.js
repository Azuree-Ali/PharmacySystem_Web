const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');
const checkRole = require('../middlewares/checkRole');

router.get('/', auth, checkRole('admin'), async (req, res) => {
  try {
    // Total invoices & revenue
    const [[totals]] = await db.query(`
      SELECT 
        COUNT(*) AS total_invoices,
        IFNULL(SUM(total), 0) AS total_revenue
      FROM invoices
    `);

    // Total products
    const [[products]] = await db.query(`
      SELECT COUNT(*) AS total_products FROM products
    `);

    // Low stock products
    const [lowStock] = await db.query(`
      SELECT id, name, stock
      FROM products
      WHERE stock <= 10
      ORDER BY stock ASC
    `);

    // Today sales
    const [[today]] = await db.query(`
      SELECT IFNULL(SUM(total), 0) AS today_sales
      FROM invoices
      WHERE DATE(created_at) = CURDATE()
    `);

    res.json({
      total_invoices: totals.total_invoices,
      total_revenue: totals.total_revenue,
      total_products: products.total_products,
      today_sales: today.today_sales,
      low_stock: lowStock
    });

  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
