const express = require('express');
const router = express.Router();
const db = require('../config/db');

/**
 * GET products near expiry
 * ?days=30  (default 30)
 */
router.get('/', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;

    const [products] = await db.query(
      `
      SELECT 
        p.id,
        p.name,
        p.stock,
        p.expiry_date,
        c.name AS category
      FROM products p
      JOIN categories c ON p.category_id = c.id
      WHERE p.expiry_date IS NOT NULL
        AND p.expiry_date >= CURDATE()
        AND p.expiry_date <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
      ORDER BY p.expiry_date ASC
      `,
      [days]
    );

    res.json(products);

  } catch (error) {
    res.status(500).json({
      message: "Server error"
    });
  }
});

module.exports = router;
