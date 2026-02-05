# 🚀 DocLink Deployment Guide
## Backend on Render + Frontend on Vercel

This guide will help you deploy your DocLink application with the backend on Render and frontend on Vercel, using JWT authentication for cross-domain requests.

---

## 📋 Prerequisites

- [ ] GitHub repository with your code
- [ ] Render account (https://render.com)
- [ ] Vercel account (https://vercel.com)
- [ ] MongoDB Atlas database

---

## 🖥️ PART 1: Deploy Backend to Render

### Step 1: Create New Web Service on Render

1. Go to https://dashboard.render.com
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Select the repository containing your backend code

### Step 2: Configure Build Settings

**Service Name:** `doclink-backend` (or your preferred name)

**Root Directory:** `backend`

**Environment:** `Node`

**Build Command:**
```bash
npm install
```

**Start Command:**
```bash
node index.js
```

**Instance Type:** `Free` (or upgrade as needed)

### Step 3: Set Environment Variables on Render

Go to **Environment** tab and add these variables:

```
PORT=5000
NODE_ENV=production

MONGO_URI=mongodb+srv://majidalitangri7_db_user:AcIMSAP1ooQClBPr@cluster0.uzglev3.mongodb.net/?appName=Cluster0

JWT_SECRET=yourStrongSecretKeyHere123!
JWT_EXPIRES_IN=24h

EMAIL_PASSWORD=gcgvxjwgjwzhmntn

FRONTEND_URL=https://doc-link-gamma.vercel.app

ADMIN_SECRET_KEY=your-admin-creation-secret-key-here

MAX_FILE_SIZE=5242880
ALLOWED_FILE_TYPES=jpg,jpeg,png,gif,pdf

GEMINI_API_KEY=AIzaSyBvK-lFiZx6kFqodmTTdT8dZXjuLw15cWs
```

**⚠️ IMPORTANT:** Replace `FRONTEND_URL` with your actual Vercel URL after deployment

### Step 4: Deploy Backend

1. Click **"Create Web Service"**
2. Wait for deployment to complete (5-10 minutes)
3. Note your backend URL: `https://doclink-n8q3.onrender.com` (or similar)

### Step 5: Verify Backend is Running

Visit: `https://your-backend-url.onrender.com/api/health`

You should see:
```json
{
  "success": true,
  "message": "Server is healthy",
  "timestamp": "2026-02-05T08:29:00.000Z"
}
```

---

## 🌐 PART 2: Deploy Frontend to Vercel

### Step 1: Update Frontend Environment Variables

Before deploying, ensure your `frontend/.env` has:

```env
VITE_API_URL=https://doclink-n8q3.onrender.com
VITE_MAPBOX_ACCESS_TOKEN=pk.eyJ1IjoibWFqaWQwNDQ4IiwiYSI6ImNtamg3ZG1vNjFma2UzZ3NoaGtkaXVsdGEifQ.8mxJxUd9EkCGvTIR7kycmg
VITE_SUPPORT_EMAIL=majidalitangri7@gmail.com
```

**Replace the VITE_API_URL with your actual Render backend URL!**

### Step 2: Deploy to Vercel

1. Go to https://vercel.com/new
2. Import your GitHub repository
3. Configure project:
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

### Step 3: Set Environment Variables on Vercel

In Vercel project settings → **Environment Variables**, add:

```
VITE_API_URL=https://doclink-n8q3.onrender.com
VITE_MAPBOX_ACCESS_TOKEN=pk.eyJ1IjoibWFqaWQwNDQ4IiwiYSI6ImNtamg3ZG1vNjFma2UzZ3NoaGtkaXVsdGEifQ.8mxJxUd9EkCGvTIR7kycmg
VITE_SUPPORT_EMAIL=majidalitangri7@gmail.com
```

### Step 4: Deploy Frontend

1. Click **"Deploy"**
2. Wait for deployment (2-5 minutes)
3. Note your frontend URL: `https://doc-link-gamma.vercel.app`

---

## 🔄 PART 3: Connect Frontend and Backend

### Step 1: Update Backend Environment on Render

Go back to Render → Your Web Service → **Environment**

Update:
```
FRONTEND_URL=https://doc-link-gamma.vercel.app
```

(Use your actual Vercel URL)

### Step 2: Redeploy Backend

Click **"Manual Deploy"** → **"Deploy latest commit"**

This ensures CORS settings include your Vercel frontend URL.

---

## ✅ PART 4: Verify Deployment

### Test Backend API

```bash
curl https://doclink-n8q3.onrender.com/api/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is healthy"
}
```

### Test Frontend

1. Open your Vercel URL: `https://doc-link-gamma.vercel.app`
2. Try logging in as a patient or doctor
3. Check browser console (F12) for any errors

### Check Authentication Flow

Open browser DevTools → Network tab:

1. Login should send JWT token in response
2. Subsequent requests should include `Authorization: Bearer <token>` header
3. No more session cookie errors!

---

## 🐛 Troubleshooting

### Issue: "401 Unauthorized" errors

**Solution:** Check that:
- Frontend is sending JWT token in `Authorization` header
- Token is not expired (24 hour expiration)
- Backend `JWT_SECRET` matches

### Issue: CORS errors

**Solution:** Verify:
- `FRONTEND_URL` in Render matches your Vercel URL exactly
- Backend has been redeployed after updating `FRONTEND_URL`

### Issue: "Invalid token" errors

**Solution:**
- Clear browser localStorage/cookies
- Login again to get fresh token
- Check JWT_SECRET is set correctly on Render

### Issue: Backend logs show "HasToken: false"

**Solution:**
- Check frontend API client is sending `Authorization` header
- Verify token is stored in localStorage after login
- Check AuthContext is configured properly

---

## 📝 Important Notes

### JWT Token Storage

Tokens are stored in browser `localStorage`:
- Key: `token`
- Expiration: 24 hours
- Automatically included in API requests via axios interceptor

### Session vs JWT Migration

✅ **DONE:** Backend now uses JWT authentication only
❌ **REMOVED:** All session-based code eliminated
✅ **BENEFIT:** Cross-domain authentication works perfectly!

### Automatic Deployment

Both Render and Vercel support automatic deployments:
- **Render:** Auto-deploys on push to main branch
- **Vercel:** Auto-deploys on push to main branch

---

## 🔒 Security Checklist

- [ ] JWT_SECRET is strong and unique
- [ ] Environment variables not committed to Git
- [ ] CORS configured with specific frontend URL
- [ ] MongoDB connection uses strong password
- [ ] API rate limiting is enabled
- [ ] HTTPS enforced on both frontend and backend

---

## 📞 Support

If you encounter issues:
1. Check Render logs: Dashboard → Logs
2. Check Vercel logs: Deployment → Details → Build Logs
3. Check browser console for frontend errors
4. Verify all environment variables are set correctly

---

**Last Updated:** 2026-02-05
**Migration Status:** ✅ Complete - JWT Authentication Active
