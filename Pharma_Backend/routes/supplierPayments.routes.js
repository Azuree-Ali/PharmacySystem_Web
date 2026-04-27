const router = require('express').Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');

router.post('/', auth, async (req, res) => {
  const { supplier_id, amount, type, note } = req.body;

  await db.query(
    'INSERT INTO supplier_payments (supplier_id, amount, type, note) VALUES (?, ?, ?, ?)',
    [supplier_id, amount, type, note]
  );

  res.status(201).json({ message: 'Payment recorded' });
});

/**
 * Supplier balance
 */ 
router.get('/:id/balance', auth, async (req, res) => {
  const supplierId = req.params.id;

  const [[orders]] = await db.query(
    'SELECT SUM(total) AS total_orders FROM purchase_orders WHERE supplier_id=? AND status="received"',
    [supplierId]
  );

  const [[payments]] = await db.query(
    'SELECT SUM(amount) AS total_paid FROM supplier_payments WHERE supplier_id=?',
    [supplierId]
  );

  const balance = (orders.total_orders || 0) - (payments.total_paid || 0);

  res.json({
    total_orders: orders.total_orders || 0,
    total_paid: payments.total_paid || 0,
    balance
  });
});

module.exports = router;
