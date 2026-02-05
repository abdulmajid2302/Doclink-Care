# 🚀 Quick Deploy Commands

Copy and paste these commands to deploy your fixes:

## Step 1: Add All Changes

```bash
git add .
```

## Step 2: Commit Changes

```bash
git commit -m "Fix: Add JWT authentication and Vercel SPA routing configuration"
```

## Step 3: Push to GitHub

```bash
git push origin main
```

---

## What This Will Deploy

✅ **JWT Authentication** (backend)
✅ **Vercel SPA Routing Fix** (frontend/vercel.json)
✅ **Updated Environment Configs** (both .env files)
✅ **Production-ready settings**

---

## After Pushing

### Render (Backend)
- Will auto-deploy in ~5-10 minutes
- Check: https://dashboard.render.com

### Vercel (Frontend)
- Will auto-deploy in ~2-5 minutes  
- Check: https://vercel.com/dashboard

---

## Monitor Deployments

**Render:**
1. Go to https://dashboard.render.com
2. Click your service
3. Watch "Events" tab for deployment progress

**Vercel:**
1. Go to https://vercel.com
2. Click your project
3. Watch "Deployments" for build progress

---

## After Both Deploy Successfully

Visit your app: **https://doc-link-gamma.vercel.app**

Expected results:
✅ No MIME type errors
✅ No 401 Unauthorized errors
✅ Login works properly
✅ JWT authentication active
✅ All routes load correctly

---

## 🔍 Verification Checklist

After deployment completes:

- [ ] Frontend loads without console errors
- [ ] Can login as patient/doctor
- [ ] Dashboard loads correctly
- [ ] Network tab shows `Authorization: Bearer <token>` in requests
- [ ] No CORS errors
- [ ] Page refresh doesn't break the app

---

**Ready to deploy!** Run the commands above. 🚀
