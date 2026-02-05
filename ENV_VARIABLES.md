# 🔧 Render Environment Variables

Copy these to Render Dashboard → Your Service → Environment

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

⚠️ **Update FRONTEND_URL with your actual Vercel URL after frontend deployment!**

---

# 🔧 Vercel Environment Variables

Copy these to Vercel Dashboard → Your Project → Settings → Environment Variables

```
VITE_API_URL=https://doclink-n8q3.onrender.com
VITE_MAPBOX_ACCESS_TOKEN=pk.eyJ1IjoibWFqaWQwNDQ4IiwiYSI6ImNtamg3ZG1vNjFma2UzZ3NoaGtkaXVsdGEifQ.8mxJxUd9EkCGvTIR7kycmg
VITE_SUPPORT_EMAIL=majidalitangri7@gmail.com
```

⚠️ **Update VITE_API_URL with your actual Render backend URL!**

---

# 📝 Important Notes

1. **After deploying backend to Render:**
   - Copy the backend URL (e.g., `https://doclink-n8q3.onrender.com`)
   - Update `VITE_API_URL` in Vercel with this URL
   - Redeploy frontend on Vercel

2. **After deploying frontend to Vercel:**
   - Copy the frontend URL (e.g., `https://doc-link-gamma.vercel.app`)
   - Update `FRONTEND_URL` in Render with this URL
   - Redeploy backend on Render

3. **Both services must be redeployed after updating URLs for CORS to work properly!**
