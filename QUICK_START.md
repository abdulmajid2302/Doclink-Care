# 🚀 Quick Start: Deploy DocLink in 10 Minutes

Follow these steps to deploy your application quickly.

---

## Step 1: Push to GitHub (1 min)

```bash
git add .
git commit -m "Migrated to JWT authentication for production deployment"
git push origin main
```

---

## Step 2: Deploy Backend to Render (4 mins)

1. Go to **https://dashboard.render.com**
2. Click **New +** → **Web Service**
3. Connect your GitHub repo
4. Configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `node index.js`

5. **Add Environment Variables** (copy from below):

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

6. Click **Create Web Service**
7. **Copy your backend URL** (e.g., `https://doclink-n8q3.onrender.com`)

---

## Step 3: Deploy Frontend to Vercel (3 mins)

1. Go to **https://vercel.com/new**
2. Import your GitHub repository
3. Configure:
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

4. **Add Environment Variables:**

```
VITE_API_URL=https://doclink-n8q3.onrender.com
VITE_MAPBOX_ACCESS_TOKEN=pk.eyJ1IjoibWFqaWQwNDQ4IiwiYSI6ImNtamg3ZG1vNjFma2UzZ3NoaGtkaXVsdGEifQ.8mxJxUd9EkCGvTIR7kycmg
VITE_SUPPORT_EMAIL=majidalitangri7@gmail.com
```

**⚠️ Replace `VITE_API_URL` with your Render backend URL from Step 2!**

5. Click **Deploy**
6. **Copy your frontend URL** (e.g., `https://doc-link-gamma.vercel.app`)

---

## Step 4: Connect Frontend & Backend (2 mins)

1. Go back to **Render Dashboard**
2. Go to your web service → **Environment**
3. Update `FRONTEND_URL` with your Vercel URL from Step 3
4. Click **Save Changes**
5. Click **Manual Deploy** → **Deploy latest commit**
6. Wait for deployment to complete

---

## Step 5: Test Your Deployment ✅

1. Open your Vercel URL in browser
2. Try logging in:
   - Email: `patient@example.com`
   - Password: `password123`
3. Check browser console (F12) - should be no errors!
4. Dashboard should load with your data

---

## 🎉 Done!

Your application is now live:
- **Frontend:** https://doc-link-gamma.vercel.app
- **Backend:** https://doclink-n8q3.onrender.com

---

## 📊 What to Check

✅ No "401 Unauthorized" errors  
✅ No CORS errors  
✅ Login works  
✅ Dashboard loads  
✅ Network tab shows `Authorization: Bearer <token>`

---

## 🐛 If Something's Wrong

See `DEPLOYMENT_CHECKLIST.md` for detailed troubleshooting.

**Most common issue:** Frontend URL not updated in Render environment variables.
**Fix:** Update `FRONTEND_URL` in Render and redeploy.

---

**Total Time:** ~10 minutes  
**Difficulty:** Easy ✨
