# 📋 Deployment Checklist

Use this checklist to deploy DocLink successfully.

---

## ✅ Pre-Deployment

- [x] Migrated from session to JWT authentication
- [x] Updated backend middleware to use JWT
- [x] Configured backend `.env` for production
- [x] Configured frontend `.env` with backend URL
- [ ] Committed and pushed all changes to GitHub

---

## 🖥️ Backend Deployment (Render)

### Setup
- [ ] Created Render account
- [ ] Connected GitHub repository to Render
- [ ] Created new Web Service

### Configuration  
- [ ] Set root directory to `backend`
- [ ] Build command: `npm install`
- [ ] Start command: `node index.js`
- [ ] Added all environment variables from `ENV_VARIABLES.md`

### Verification
- [ ] Backend deployed successfully (green status)
- [ ] Copied backend URL (e.g., `https://doclink-n8q3.onrender.com`)
- [ ] Tested `/api/health` endpoint
- [ ] No errors in Render logs

---

## 🌐 Frontend Deployment (Vercel)

### Setup
- [ ] Created Vercel account  
- [ ] Imported GitHub repository
- [ ] Framework preset: **Vite**

### Configuration
- [ ] Set root directory to `frontend`
- [ ] Build command: `npm run build`
- [ ] Output directory: `dist`
- [ ] Updated `VITE_API_URL` with Render backend URL
- [ ] Added all environment variables from `ENV_VARIABLES.md`

### Verification
- [ ] Frontend deployed successfully
- [ ] Copied frontend URL (e.g., `https://doc-link-gamma.vercel.app`)
- [ ] Website loads without errors
- [ ] No CORS errors in browser console

---

## 🔄 Cross-Domain Connection

### Update Backend for Frontend URL
- [ ] Go to Render → Environment variables
- [ ] Update `FRONTEND_URL` with Vercel URL
- [ ] Redeploy backend (Manual Deploy → Deploy latest commit)
- [ ] Wait for deployment to complete

### Verify CORS
- [ ] Check Render logs show: `🌐 Allowed Origins: [your-vercel-url]`
- [ ] No CORS warnings in browser console

---

## 🧪 Testing

### Authentication Test
- [ ] Open Vercel frontend URL
- [ ] Click "Login" as Patient
- [ ] Enter credentials and submit
- [ ] Check Network tab (F12):
  - [ ] Login response includes `token` field
  - [ ] Token stored in localStorage
- [ ] Verify redirect to dashboard

### Authenticated API Test  
- [ ] Open browser console (F12)
- [ ] Go to Network tab
- [ ] Click on any API request (e.g., appointments)
- [ ] Check Request Headers:
  - [ ] `Authorization: Bearer eyJhbG...` present
- [ ] Check Response:
  - [ ] Status: 200 OK
  - [ ] Data loaded successfully

### Cross-Domain Test
- [ ] No "401 Unauthorized" errors
- [ ] No "CORS policy" errors  
- [ ] Dashboard loads with user data
- [ ] Profile page shows user information
- [ ] Appointments load correctly

---

## 🐛 Troubleshooting

### If you get "401 Unauthorized"
1. [ ] Clear browser localStorage
2. [ ] Login again
3. [ ] Check that token is being stored
4. [ ] Verify `Authorization` header in requests

### If you get CORS errors
1. [ ] Verify `FRONTEND_URL` in Render matches Vercel URL exactly
2. [ ] Redeploy backend after updating FRONTEND_URL
3. [ ] Clear browser cache
4. [ ] Try in incognito/private window

### If backend won't start
1. [ ] Check Render logs for errors
2. [ ] Verify all environment variables are set
3. [ ] Check `JWT_SECRET` is configured
4. [ ] Verify `MONGO_URI` is correct

---

## 📞 Support Resources

**Render Logs:** Dashboard → Your Service → Logs  
**Vercel Logs:** Project → Deployments → Click deployment → View Function Logs  
**Browser Console:** F12 → Console tab  
**Network Requests:** F12 → Network tab

---

## ✨ Success Indicators

You've deployed successfully when:

✅ Backend shows "Server is healthy" at `/api/health`  
✅ Frontend loads without errors  
✅ Login works and redirects to dashboard  
✅ Network requests show `Authorization: Bearer <token>`  
✅ No 401 or CORS errors in console  
✅ User data loads on dashboard  
✅ Appointments load correctly

---

**Current Status:** Ready for deployment  
**Authentication:** JWT ✅  
**CORS:** Configured ✅  
**Environment:** Production ✅

Good luck with your deployment! 🚀
