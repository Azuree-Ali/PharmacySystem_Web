const express = require('express');
const cors = require('cors');
require('dotenv').config();
const categoriesRoutes = require('./routes/categories.routes');
const productsRoutes = require('./routes/products.routes');
const invoicesRoutes = require('./routes/invoices.routes');
const expiryRoutes = require('./routes/expiry.routes');
const usersRoutes = require('./routes/users.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const reportsRoutes = require('./routes/reports.routes');
const suppliersRoutes = require('./routes/suppliers.routes');
const purchaseOrdersRoutes = require('./routes/purchaseOrders.routes');
const supplierPaymentsRoutes = require('./routes/supplierPayments.routes');
// const invoicePdfRoutes = require('./routes/invoicePdf.routes');
const app = express();

// CORS middleware - Allow all origins
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization']
}));

app.use(express.json());

app.use('/api/users', usersRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/expiry', expiryRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/purchase-orders', purchaseOrdersRoutes);
app.use('/api/supplier-payments', supplierPaymentsRoutes);

// app.use('/api/invoices', invoicePdfRoutes);
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
