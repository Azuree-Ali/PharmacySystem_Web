const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const PDFDocument = require('pdfkit');
require('dotenv').config();

const app = express();

// CORS middleware - Allow all origins
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization']
}));

app.use(express.json());

// In-memory mock database
const db = {
  users: [
    { id: 1, name: 'Admin', email: 'admin@test.com', password: '$2b$10$YourHashedPasswordHere', role: 'admin' }
  ],
  categories: [{ id: 1, name: 'Medicines', created_at: new Date() }, { id: 2, name: 'Supplies', created_at: new Date() }],
  suppliers: [{ id: 1, name: 'MedSupply Co', company: 'MedSupply', phone: '1234567890', email: 'supplier@test.com', created_at: new Date() }],
  products: [
    { id: 1, name: 'Paracetamol', category_id: 1, supplier_id: 1, price: 25.00, stock: 100, category: 'Medicines', supplier: 'MedSupply Co', created_at: new Date() },
    { id: 2, name: 'Bandages', category_id: 2, supplier_id: 1, price: 15.00, stock: 50, category: 'Supplies', supplier: 'MedSupply Co', created_at: new Date() }
  ],
  invoices: [],
  invoiceItems: [],
  purchaseOrders: [],
  supplierPayments: []
};

let nextId = {
  users: 2,
  categories: 3,
  suppliers: 2,
  products: 3,
  invoices: 1,
  purchaseOrders: 1,
  supplierPayments: 1
};

// Auth middleware
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_key');
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

const checkRole = (role) => (req, res, next) => {
  if (req.user.role !== role) return res.status(403).json({ message: 'Forbidden' });
  next();
};

// Auth Routes
app.post('/api/users/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Missing required fields' });
    
    if (db.users.find(u => u.email === email)) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: nextId.users++,
      name,
      email,
      password: hashedPassword,
      role: ['admin', 'cashier'].includes(role) ? role : 'cashier'
    };
    db.users.push(user);
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/users/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.users.find(u => u.email === email);
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });
    
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'super_secret_key',
      { expiresIn: '1d' }
    );
    
    res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Categories
app.get('/api/categories', auth, (req, res) => {
  res.json(db.categories);
});

app.post('/api/categories', auth, checkRole('admin'), (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ message: 'Name is required' });
  
  const category = { id: nextId.categories++, name, created_at: new Date() };
  db.categories.push(category);
  res.status(201).json({ message: 'Category added successfully' });
});

app.put('/api/categories/:id', auth, checkRole('admin'), (req, res) => {
  const category = db.categories.find(c => c.id === parseInt(req.params.id));
  if (!category) return res.status(404).json({ message: 'Category not found' });
  
  category.name = req.body.name || category.name;
  res.json({ message: 'Category updated successfully' });
});

app.delete('/api/categories/:id', auth, checkRole('admin'), (req, res) => {
  const index = db.categories.findIndex(c => c.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ message: 'Category not found' });
  
  db.categories.splice(index, 1);
  res.json({ message: 'Category deleted successfully' });
});

// Products
app.get('/api/products', auth, (req, res) => {
  const products = db.products.map(p => ({
    ...p,
    category: db.categories.find(c => c.id === p.category_id)?.name,
    supplier: db.suppliers.find(s => s.id === p.supplier_id)?.name
  }));
  res.json(products);
});

app.get('/api/products/:id', auth, (req, res) => {
  const product = db.products.find(p => p.id === parseInt(req.params.id));
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
});

app.post('/api/products', auth, checkRole('admin'), (req, res) => {
  const { name, category_id, supplier_id, price, stock } = req.body;
  if (!name || !category_id || !supplier_id || price === undefined || stock === undefined) {
    return res.status(400).json({ message: 'Missing required fields' });
  }
  
  const product = {
    id: nextId.products++,
    name,
    category_id: parseInt(category_id),
    supplier_id: parseInt(supplier_id),
    price: parseFloat(price),
    stock: parseInt(stock),
    created_at: new Date()
  };
  db.products.push(product);
  res.status(201).json({ message: 'Product added successfully' });
});

app.put('/api/products/:id', auth, checkRole('admin'), (req, res) => {
  const product = db.products.find(p => p.id === parseInt(req.params.id));
  if (!product) return res.status(404).json({ message: 'Product not found' });
  
  Object.assign(product, req.body);
  res.json({ message: 'Product updated successfully' });
});

app.delete('/api/products/:id', auth, checkRole('admin'), (req, res) => {
  const index = db.products.findIndex(p => p.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ message: 'Product not found' });
  
  db.products.splice(index, 1);
  res.json({ message: 'Product deleted successfully' });
});

// Suppliers
app.get('/api/suppliers', auth, (req, res) => {
  res.json(db.suppliers);
});

app.post('/api/suppliers', auth, checkRole('admin'), (req, res) => {
  const { name, company, phone, email } = req.body;
  if (!name) return res.status(400).json({ message: 'Name is required' });
  
  const supplier = { id: nextId.suppliers++, name, company, phone, email, created_at: new Date() };
  db.suppliers.push(supplier);
  res.status(201).json({ message: 'Supplier added successfully' });
});

app.put('/api/suppliers/:id', auth, checkRole('admin'), (req, res) => {
  const supplier = db.suppliers.find(s => s.id === parseInt(req.params.id));
  if (!supplier) return res.status(404).json({ message: 'Supplier not found' });
  
  Object.assign(supplier, req.body);
  res.json({ message: 'Supplier updated successfully' });
});

app.delete('/api/suppliers/:id', auth, checkRole('admin'), (req, res) => {
  const index = db.suppliers.findIndex(s => s.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ message: 'Supplier not found' });
  
  db.suppliers.splice(index, 1);
  res.json({ message: 'Supplier deleted successfully' });
});

app.get('/api/supplier-payments/:id/balance', auth, (req, res) => {
  const supplierId = parseInt(req.params.id);
  const orders = db.purchaseOrders.filter(o => o.supplier_id === supplierId && o.status === 'received');
  const payments = db.supplierPayments.filter(p => p.supplier_id === supplierId);
  
  const totalOrders = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  
  res.json({ total_orders: totalOrders, total_paid: totalPaid, balance: totalOrders - totalPaid });
});

// Dashboard
app.get('/api/dashboard', auth, checkRole('admin'), (req, res) => {
  const totalInvoices = db.invoices.length;
  const totalRevenue = db.invoices.reduce((sum, i) => sum + i.total, 0);
  const totalProducts = db.products.length;
  const todaySales = db.invoices
    .filter(i => new Date(i.created_at).toDateString() === new Date().toDateString())
    .reduce((sum, i) => sum + i.total, 0);
  const lowStock = db.products.filter(p => p.stock <= 10);
  
  res.json({ total_invoices: totalInvoices, total_revenue: totalRevenue, total_products: totalProducts, today_sales: todaySales, low_stock: lowStock });
});

// Invoices
app.get('/api/invoices', auth, (req, res) => {
  const invoices = db.invoices.map(i => ({
    ...i,
    cashier: db.users.find(u => u.id === i.user_id)?.name
  }));
  res.json(invoices);
});

app.get('/api/invoices/:id', auth, (req, res) => {
  const invoice = db.invoices.find(i => i.id === parseInt(req.params.id));
  if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
  
  const items = db.invoiceItems
    .filter(item => item.invoice_id === invoice.id)
    .map(item => ({
      ...item,
      name: db.products.find(p => p.id === item.product_id)?.name
    }));
  
  res.json({ invoice, items });
});

app.post('/api/invoices', auth, (req, res) => {
  const { items, payment_method } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ message: 'Invoice items are required' });
  
  let total = 0;
  for (const item of items) {
    const product = db.products.find(p => p.id === item.product_id);
    if (!product) return res.status(400).json({ message: `Product ${item.product_id} not found` });
    if (product.stock < item.quantity) return res.status(400).json({ message: `Not enough stock for ${product.name}` });
    
    total += product.price * item.quantity;
    product.stock -= item.quantity;
  }
  
  const invoice = {
    id: nextId.invoices++,
    user_id: req.user.id,
    total,
    payment_method: payment_method || 'cash',
    created_at: new Date()
  };
  db.invoices.push(invoice);
  
  items.forEach(item => {
    const product = db.products.find(p => p.id === item.product_id);
    db.invoiceItems.push({
      id: db.invoiceItems.length + 1,
      invoice_id: invoice.id,
      product_id: item.product_id,
      quantity: item.quantity,
      price: product.price,
      total: product.price * item.quantity
    });
  });
  
  res.status(201).json({ message: 'Invoice created successfully', invoice_id: invoice.id, total });
});

// PDF Generation Route - MUST be before /:id route (no auth required for download)
app.get('/api/invoices/:id/pdf', (req, res) => {
  try {
    const invoiceId = parseInt(req.params.id);
    const invoice = db.invoices.find(i => i.id === invoiceId);
    
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    const items = db.invoiceItems
      .filter(item => item.invoice_id === invoice.id)
      .map(item => ({
        ...item,
        product: db.products.find(p => p.id === item.product_id)?.name || 'Unknown'
      }));
    
    const cashier = db.users.find(u => u.id === invoice.user_id)?.name || 'Unknown';
    
    // Create PDF
    const doc = new PDFDocument({ margin: 40 });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=invoice-${invoiceId}.pdf`);
    
    doc.pipe(res);
    
    // PDF Content
    doc.fontSize(20).text('Pharmacy Invoice', { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12).text(`Invoice ID: ${invoice.id}`);
    doc.text(`Cashier: ${cashier}`);
    doc.text(`Date: ${new Date(invoice.created_at).toLocaleString()}`);
    doc.text(`Payment Method: ${invoice.payment_method || 'Cash'}`);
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
      doc.text(item.quantity.toString(), 250, y);
      doc.text(item.price.toFixed(2), 300, y);
      doc.text(item.total.toFixed(2), 370, y);
      y += 20;
    });
    
    doc.moveDown();
    doc.fontSize(14).text(`Total: ${invoice.total.toFixed(2)} EGP`, { align: 'right' });
    
    doc.end();
    
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Purchase Orders
app.get('/api/purchase-orders/supplier/:id', auth, (req, res) => {
  const orders = db.purchaseOrders.filter(o => o.supplier_id === parseInt(req.params.id));
  res.json(orders);
});

app.post('/api/purchase-orders', auth, (req, res) => {
  const { supplier_id, items } = req.body;
  if (!supplier_id || !items || items.length === 0) return res.status(400).json({ message: 'Missing required fields' });
  
  let total = 0;
  items.forEach(item => {
    total += item.quantity * item.cost_price;
  });
  
  const order = {
    id: nextId.purchaseOrders++,
    supplier_id: parseInt(supplier_id),
    user_id: req.user.id,
    total,
    status: 'pending',
    created_at: new Date()
  };
  db.purchaseOrders.push(order);
  
  res.status(201).json({ message: 'Purchase order created', order_id: order.id });
});

app.post('/api/purchase-orders/:id/receive', auth, checkRole('admin'), (req, res) => {
  const order = db.purchaseOrders.find(o => o.id === parseInt(req.params.id));
  if (!order) return res.status(404).json({ message: 'Purchase order not found' });
  if (order.status === 'received') return res.status(400).json({ message: 'Already received' });
  
  order.status = 'received';
  res.json({ message: 'Purchase order received successfully' });
});

// Reports
app.get('/api/reports/daily', auth, checkRole('admin'), (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ message: 'Date is required' });
  
  const dayInvoices = db.invoices.filter(i => new Date(i.created_at).toISOString().split('T')[0] === date);
  const totalInvoices = dayInvoices.length;
  const totalAmount = dayInvoices.reduce((sum, i) => sum + i.total, 0);
  
  res.json({ date, total_invoices: totalInvoices, total_amount: totalAmount, total_items: 0 });
});

app.get('/api/reports/monthly', auth, checkRole('admin'), (req, res) => {
  const { year, month } = req.query;
  if (!year || !month) return res.status(400).json({ message: 'Year and month are required' });
  
  const monthInvoices = db.invoices.filter(i => {
    const d = new Date(i.created_at);
    return d.getFullYear() === parseInt(year) && d.getMonth() + 1 === parseInt(month);
  });
  
  res.json({ month: `${year}-${month}`, total_invoices: monthInvoices.length, total_amount: monthInvoices.reduce((sum, i) => sum + i.total, 0), total_items: 0 });
});

app.get('/api/reports/suppliers/top', auth, (req, res) => {
  const supplierStats = db.suppliers.map(s => {
    const orders = db.purchaseOrders.filter(o => o.supplier_id === s.id && o.status === 'received');
    return { name: s.name, orders_count: orders.length, total_spent: orders.reduce((sum, o) => sum + (o.total || 0), 0) };
  }).filter(s => s.total_spent > 0).sort((a, b) => b.total_spent - a.total_spent);
  
  res.json(supplierStats);
});

// Expiry
app.get('/api/expiry', (req, res) => {
  const days = parseInt(req.query.days) || 30;
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  const nearExpiry = db.products.filter(p => p.expiry_date && new Date(p.expiry_date) <= futureDate && new Date(p.expiry_date) >= new Date())
    .map(p => ({ ...p, category: db.categories.find(c => c.id === p.category_id)?.name }));
  
  res.json(nearExpiry);
});

// Supplier Payments
app.post('/api/supplier-payments', auth, (req, res) => {
  const { supplier_id, amount, type, note } = req.body;
  
  const payment = {
    id: nextId.supplierPayments++,
    supplier_id: parseInt(supplier_id),
    amount: parseFloat(amount),
    type,
    note,
    created_at: new Date()
  };
  db.supplierPayments.push(payment);
  
  res.status(201).json({ message: 'Payment recorded' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log('Using in-memory mock database (MySQL not available)');
});
