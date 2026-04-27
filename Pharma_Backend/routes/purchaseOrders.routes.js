const router = require('express').Router();
const db = require('../config/db');
const auth = require('../middlewares/auth');
const checkRole = require('../middlewares/checkRole');

/**
 * CREATE purchase order
 */
router.post('/', auth, async (req, res) => {
  const { supplier_id, items } = req.body;
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [order] = await conn.query(
      'INSERT INTO purchase_orders (supplier_id, user_id) VALUES (?, ?)',
      [supplier_id, req.user.id]
    );

    let total = 0;

    for (const item of items) {
      total += item.quantity * item.cost_price;

      await conn.query(
        `INSERT INTO purchase_order_items
         (purchase_order_id, product_id, quantity, cost_price, expiry_date)
         VALUES (?, ?, ?, ?, ?)`,
        [order.insertId, item.product_id, item.quantity, item.cost_price, item.expiry_date]
      );
    }

    await conn.query(
      'UPDATE purchase_orders SET total=? WHERE id=?',
      [total, order.insertId]
    );

    await conn.commit();

    res.status(201).json({
      message: 'Purchase order created',
      order_id: order.insertId
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// =======================
// 📦 Receive Purchase Order
// =======================
router.post('/:id/receive', auth, checkRole('admin'), async (req, res) => {
  try {
    const purchaseId = req.params.id;

    // 1️⃣ Check purchase exists
    const [[purchase]] = await db.query(
      'SELECT * FROM purchase_orders WHERE id = ?',
      [purchaseId]
    );

    if (!purchase) {
      return res.status(404).json({ message: 'Purchase order not found' });
    }

    if (purchase.status === 'received') {
      return res.status(400).json({
        message: 'Purchase order already received'
      });
    }

    // 2️⃣ Get items
    const [items] = await db.query(
      'SELECT * FROM purchase_order_items WHERE purchase_order_id = ?',
      [purchaseId]
    );

    // 3️⃣ Update stock
    for (let item of items) {
      await db.query(
        'UPDATE products SET stock = stock + ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    // 4️⃣ Update status
    await db.query(
      'UPDATE purchase_orders SET status = "received" WHERE id = ?',
      [purchaseId]
    );

    res.json({
      message: 'Purchase order received successfully'
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


/**
 * GET supplier purchase history
 */
router.get('/supplier/:id', auth, async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM purchase_orders WHERE supplier_id=?',
    [req.params.id]
  );
  res.json(rows);
});

module.exports = router;
