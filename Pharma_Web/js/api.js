/**
 * Pharmacy Management System - Main JavaScript
 * API Integration & State Management
 */

// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// State Management
const state = {
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    token: localStorage.getItem('token') || null
};

// API Helper Functions
async function api(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(state.token && { 'Authorization': `Bearer ${state.token}` }),
            ...options.headers
        },
        ...options
    };

    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    try {
        const response = await fetch(url, config);
        const data = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(data?.message || `HTTP ${response.status}`);
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Auth API
const authAPI = {
    login: (email, password) => api('/users/login', {
        method: 'POST',
        body: { email, password }
    }),
    register: (name, email, password, role) => api('/users/register', {
        method: 'POST',
        body: { name, email, password, role }
    })
};

// Dashboard API
const dashboardAPI = {
    getStats: () => api('/dashboard')
};

// Products API
const productsAPI = {
    getAll: () => api('/products'),
    getById: (id) => api(`/products/${id}`),
    create: (data) => api('/products', { method: 'POST', body: data }),
    update: (id, data) => api(`/products/${id}`, { method: 'PUT', body: data }),
    delete: (id) => api(`/products/${id}`, { method: 'DELETE' })
};

// Categories API
const categoriesAPI = {
    getAll: () => api('/categories'),
    create: (data) => api('/categories', { method: 'POST', body: data }),
    update: (id, data) => api(`/categories/${id}`, { method: 'PUT', body: data }),
    delete: (id) => api(`/categories/${id}`, { method: 'DELETE' })
};

// Suppliers API
const suppliersAPI = {
    getAll: () => api('/suppliers'),
    create: (data) => api('/suppliers', { method: 'POST', body: data }),
    update: (id, data) => api(`/suppliers/${id}`, { method: 'PUT', body: data }),
    delete: (id) => api(`/suppliers/${id}`, { method: 'DELETE' }),
    getBalance: (id) => api(`/supplier-payments/${id}/balance`)
};

// Invoices API
const invoicesAPI = {
    getAll: () => api('/invoices'),
    getById: (id) => api(`/invoices/${id}`),
    create: (data) => api('/invoices', { method: 'POST', body: data }),
    getPdf: (id) => `${API_BASE_URL}/invoices/${id}/pdf`
};

// Purchase Orders API
const purchaseOrdersAPI = {
    getAll: () => api('/purchase-orders'),
    getBySupplier: (id) => api(`/purchase-orders/supplier/${id}`),
    create: (data) => api('/purchase-orders', { method: 'POST', body: data }),
    receive: (id) => api(`/purchase-orders/${id}/receive`, { method: 'POST' })
};

// Reports API
const reportsAPI = {
    getDaily: (date) => api(`/reports/daily?date=${date}`),
    getMonthly: (year, month) => api(`/reports/monthly?year=${year}&month=${month}`),
    getTopSuppliers: () => api('/reports/suppliers/top')
};

// Expiry API
const expiryAPI = {
    getNearExpiry: (days = 30) => api(`/expiry?days=${days}`)
};

// Supplier Payments API
const supplierPaymentsAPI = {
    create: (data) => api('/supplier-payments', { method: 'POST', body: data }),
    getBalance: (id) => api(`/supplier-payments/${id}/balance`)
};

// Auth Functions
function isLoggedIn() {
    return !!state.token;
}

function isAdmin() {
    return state.user?.role === 'admin';
}

function setAuth(token, user) {
    state.token = token;
    state.user = user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
}

function clearAuth() {
    state.token = null;
    state.user = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
}

function logout() {
    clearAuth();
    window.location.href = 'index.html';
}

// UI Helper Functions
function showAlert(message, type = 'success') {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-exclamation-triangle'}"></i>
        <span>${message}</span>
    `;

    const container = document.querySelector('.main-content') || document.body;
    container.insertBefore(alert, container.firstChild);

    setTimeout(() => alert.remove(), 5000);
}

function showLoading(element) {
    element.innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
        </div>
    `;
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'EGP'
    }).format(amount);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Modal Functions
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Navigation
function updateSidebar() {
    const navLinks = document.querySelectorAll('.nav-link');
    const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';

    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // Update user info
    const userName = document.getElementById('userName');
    const userRole = document.getElementById('userRole');
    if (userName && state.user) {
        userName.textContent = state.user.name;
    }
    if (userRole && state.user) {
        userRole.textContent = state.user.role;
    }

    // Hide admin-only links for cashiers
    if (!isAdmin()) {
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = 'none';
        });
    }
}

// Auth Check
function requireAuth() {
    if (!isLoggedIn()) {
        window.location.href = 'index.html';
        return false;
    }
    return true;
}

function redirectIfAuth() {
    if (isLoggedIn()) {
        window.location.href = 'dashboard.html';
        return true;
    }
    return false;
}

// Mobile Menu
function toggleSidebar() {
    document.querySelector('.sidebar').classList.toggle('active');
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
            }
        });
    });

    // Update sidebar navigation
    updateSidebar();
});

// Export for use in other scripts
window.PharmaAPI = {
    auth: authAPI,
    dashboard: dashboardAPI,
    products: productsAPI,
    categories: categoriesAPI,
    suppliers: suppliersAPI,
    invoices: invoicesAPI,
    purchaseOrders: purchaseOrdersAPI,
    reports: reportsAPI,
    expiry: expiryAPI,
    supplierPayments: supplierPaymentsAPI,
    isLoggedIn,
    isAdmin,
    setAuth,
    clearAuth,
    logout,
    showAlert,
    showLoading,
    formatCurrency,
    formatDate,
    formatDateTime,
    openModal,
    closeModal,
    requireAuth,
    redirectIfAuth,
    toggleSidebar
};
