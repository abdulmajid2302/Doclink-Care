# Quick Start Guide

## Backend Server Setup

The error `ERR_CONNECTION_REFUSED` means the backend server is not running.

### To start the backend server:

1. **Open a terminal/command prompt**
2. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

3. **Install dependencies (if not already installed):**
   ```bash
   npm install
   ```

4. **Start the server:**
   ```bash
   npm start
   ```

   Or if you have nodemon installed:
   ```bash
   npx nodemon index.js
   ```

5. **You should see:**
   ```
   🚀 Medical Connect API Server
   📍 Port: 5000
   ```

## Frontend Setup

1. **Open a NEW terminal/command prompt**
2. **Navigate to the frontend directory:**
   ```bash
   cd frontend
   ```

3. **Install dependencies (if not already installed):**
   ```bash
   npm install
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

## Environment Variables (Optional)

If you need to change the default ports:

### Backend (.env file in backend directory):
```
PORT=5000
VITE_API_URL=http://localhost:5173
```

### Frontend (.env file in frontend directory):
```
VITE_API_URL=http://localhost:5000
```

## Troubleshooting

- **Connection Refused**: Make sure the backend is running on port 5000
- **CORS Errors**: Check that the backend CORS configuration allows your frontend URL
- **Port Already in Use**: Change the PORT in backend/.env or kill the process using that port

