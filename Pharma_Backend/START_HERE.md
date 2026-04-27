# Backend Quick Start

## ✅ CORS Support Added!

I've added CORS middleware to allow Flutter web app to connect.

## Start the Backend

```bash
npm start
```

You should see:
```
Server running on port 5000
```

## Test It's Working

### Option 1: Browser

Open: http://localhost:5000/api/categories

Should see: `[]` or list of categories

### Option 2: Test Script

```bash
node test_api.js
```

This will test register and login endpoints.

## What Changed

Added CORS middleware in `server.js`:

```javascript
// CORS middleware - Allow Flutter web app to connect
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
});
```

## Now Your Flutter App Can Connect!

1. **Restart the backend** (if it was already running)
2. **Run Flutter app:**
   ```bash
   cd ../Pharma_Flutter
   flutter run -d chrome
   ```
3. **Try register/login** - should work now!

## Troubleshooting

If still having issues:

1. **Check backend is running:** `npm start`
2. **Test in browser:** http://localhost:5000/api/categories
3. **Check Flutter API URL:** Should be `http://localhost:5000/api` for web
4. **Check logs:** Backend console will show requests

## API Endpoints

- `POST /api/users/register` - Register new user
- `POST /api/users/login` - Login user
- `GET /api/categories` - Get categories
- `GET /api/products` - Get products (requires auth)
- `GET /api/dashboard` - Get dashboard stats (requires admin auth)

## Default Test User

After running `test_api.js`, you'll have:

- Email: `test@example.com`
- Password: `test123`
- Role: `cashier`

Use this to login in the Flutter app!
