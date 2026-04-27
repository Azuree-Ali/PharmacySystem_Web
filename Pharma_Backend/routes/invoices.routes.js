const express = require('express');
const router = express.Router();
const db = require('../config/db');
const PDFDocument = require('pdfkit');
const auth = require('../middlewares/auth');


// ➕ Create invoice
router.post('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { items, payment_method } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        message: 'Invoice items are required'
      });
    }

    let total = 0;

    // 1️⃣ Calculate total from DB
    for (let item of items) {
      const [[product]] = await db.query(
        'SELECT price, stock FROM products WHERE id = ?',
        [item.product_id]
      );

      if (!product) {
        return res.status(400).json({
          message: `Product ${item.product_id} not found`
        });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Not enough stock for product ${item.product_id}`
        });
      }

      total += product.price * item.quantity;
    }

    // 2️⃣ Create invoice
    const [invoiceResult] = await db.query(
      'INSERT INTO invoices (user_id, total, payment_method) VALUES (?, ?, ?)',
      [userId, total, payment_method || 'cash']
    );

    const invoiceId = invoiceResult.insertId;

    // 3️⃣ Insert items + update stock
    for (let item of items) {
      const [[product]] = await db.query(
        'SELECT price FROM products WHERE id = ?',
        [item.product_id]
      );

      await db.query(
        `INSERT INTO invoice_items
         (invoice_id, product_id, quantity, price, total)
         VALUES (?, ?, ?, ?, ?)`,
        [
          invoiceId,
          item.product_id,
          item.quantity,
          product.price,
          product.price * item.quantity
        ]
      );

      await db.query(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    res.status(201).json({
      message: 'Invoice created successfully',
      invoice_id: invoiceId,
      total
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});



// ================= PDF ROUTE (لازم قبل :id) =================
router.get('/:id/pdf', auth, async (req, res) => {
  try {
    const invoiceId = req.params.id;

    // 1️⃣ Invoice + cashier
    const [[invoice]] = await db.query(
      `SELECT i.*, u.name AS cashier
       FROM invoices i
       JOIN users u ON i.user_id = u.id
       WHERE i.id = ?`,
      [invoiceId]
    );

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // 2️⃣ Items
    const [items] = await db.query(
      `SELECT ii.quantity, ii.price, ii.total, p.name AS product
       FROM invoice_items ii
       JOIN products p ON ii.product_id = p.id
       WHERE ii.invoice_id = ?`,
      [invoiceId]
    );

    // 3️⃣ PDF Setup
    const doc = new PDFDocument({ margin: 40 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename=invoice-${invoiceId}.pdf`
    );

    doc.pipe(res);

    // ===== PDF CONTENT =====
    doc.fontSize(20).text('Pharmacy Invoice', { align: 'center' });
    doc.moveDown();

    doc.fontSize(12).text(`Invoice ID: ${invoice.id}`);
    doc.text(`Cashier: ${invoice.cashier}`);
    doc.text(`Date: ${new Date(invoice.created_at).toLocaleString()}`);
    doc.moveDown();

    // Table Header
    doc.fontSize(12);
    doc.text('Product', 40);
    doc.text('Qty', 250);
    doc.text('Price', 300);
    doc.text('Total', 370);
    doc.moveDown();

    let y = doc.y;

    items.forEach(item => {
      doc.text(item.product, 40, y);
      doc.text(item.quantity, 250, y);
      doc.text(item.price, 300, y);
      doc.text(item.total, 370, y);
      y += 20;
    });

    doc.moveDown();
    doc.fontSize(14).text(`Total: ${invoice.total} EGP`, {
      align: 'right'
    });

    doc.end();

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


// ================= GET invoice by id =================
router.get('/:id', auth, async (req, res) => {
  try {
    const invoiceId = req.params.id;

    const [[invoice]] = await db.query(
      'SELECT * FROM invoices WHERE id = ?',
      [invoiceId]
    );

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const [items] = await db.query(
      `SELECT 
         ii.quantity,
         ii.price,
         ii.total,
         p.name
       FROM invoice_items ii
       JOIN products p ON ii.product_id = p.id
       WHERE ii.invoice_id = ?`,
      [invoiceId]
    );

    res.json({ invoice, items });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


// ================= GET all invoices =================
router.get('/', auth, async (req, res) => {
  try {
    const [invoices] = await db.query(`
      SELECT 
        i.id,
        i.total,
        i.created_at,
        u.name AS cashier
      FROM invoices i
      JOIN users u ON i.user_id = u.id
      ORDER BY i.created_at DESC
    `);

    res.json(invoices);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});


module.exports = router;
