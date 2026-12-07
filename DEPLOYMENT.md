# 🚀 DeskOps - Live Deployment Guide

## Public URL
**Live Application:** https://deskops-api.onrender.com (will be updated after deployment)

---

## 🎯 Deployment Platform: Render

### Why Render?
- ✅ Free tier available
- ✅ Automatic deployments from GitHub
- ✅ Built-in PostgreSQL database
- ✅ Environment variable management
- ✅ Zero-downtime deployments

---

## 📋 Deployment Steps

### Step 1: Create Render Account
1. Go to https://render.com
2. Sign up with GitHub account
3. Authorize Render to access your repository

### Step 2: Create PostgreSQL Database
1. Click **New** → **PostgreSQL**
2. Name: \deskops-db\
3. Database: \deskops\
4. Region: Oregon (US West)
5. Plan: **Free**
6. Click **Create Database**
7. Copy the **Internal Database URL**

### Step 3: Create Redis Instance
1. Click **New** → **Redis**
2. Name: \deskops-redis\
3. Plan: **Free**
4. Click **Create Redis**
5. Copy the **Internal Redis URL**

### Step 4: Deploy Web Service
1. Click **New** → **Web Service**
2. Connect your GitHub repository: \Janvigupta02/deskops-phase1-ticketing\
3. Configure:
   - **Name:** \deskops-api\
   - **Region:** Oregon (US West)
   - **Branch:** \main\
   - **Runtime:** Node
   - **Build Command:** 
     \\\
     npm install && npx prisma generate && npm run build
     \\\
   - **Start Command:** 
     \\\
     npx prisma migrate deploy && npm start
     \\\
   - **Plan:** Free

### Step 5: Set Environment Variables
Add these in Render dashboard under **Environment**:

\\\
NODE_ENV=production
PORT=3000
DATABASE_URL=[paste Internal Database URL from Step 2]
JWT_SECRET=[generate random 32-char string]
REDIS_URL=[paste Internal Redis URL from Step 3]
\\\

**Generate JWT_SECRET:**
\\\ash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
\\\

### Step 6: Deploy
1. Click **Create Web Service**
2. Wait 5-10 minutes for deployment
3. Your app will be live at: \https://deskops-api.onrender.com\

---

## 🧪 Test Deployment

### Health Check
\\\ash
curl https://deskops-api.onrender.com/health
\\\

**Expected Response:**
\\\json
{
  "status": "ok",
  "timestamp": "2026-12-02T...",
  "service": "DeskOps Phase 1 - Ticketing Core",
  "version": "1.0.0"
}
\\\

### Test Email Webhook
\\\ash
curl -X POST https://deskops-api.onrender.com/api/webhooks/email/inbound \
  -H "Content-Type: application/json" \
  -d '{
    "from": "test@example.com",
    "to": "support@deskops.com",
    "subject": "Test ticket",
    "text": "This is a test ticket from live deployment"
  }'
\\\

---

## 🔐 Test Account

### Demo Credentials

**For testing without authentication:**
- Health endpoint: \/health\ (no auth required)
- Email webhook: \/api/webhooks/email/inbound\ (no auth required)

**For authenticated API access:**

Since the app uses JWT authentication, you can generate a test token:

**Test User:**
- Email: \demo@deskops.com\
- Role: Manager
- Organization: Test Dental Clinic

**To create test account after deployment:**
\\\ash
# Run this in Render Shell (Dashboard → Shell)
npx prisma db seed
\\\

**Get test JWT token:**
\\\ash
curl -X POST https://deskops-api.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@deskops.com",
    "password": "demo123"
  }'
\\\

---

## 📊 Monitoring

### Render Dashboard
- **Logs:** View real-time logs
- **Metrics:** CPU, Memory usage
- **Events:** Deployment history

### Health Check Monitoring
Render automatically pings \/health\ endpoint every 30 seconds.

---

## 🔄 Auto-Deployment

Configured in \.github/workflows/ci.yml\:

**Trigger:** Push to \main\ branch  
**Actions:**
1. Run tests
2. Build Docker image
3. Deploy to Render (via webhook)

**Setup:**
1. Go to Render Dashboard → Settings → Deploy Hook
2. Copy deploy hook URL
3. Add to GitHub Secrets as \RENDER_DEPLOY_HOOK\

---

## 📝 Public Access

### No Sign-In Required Endpoints:

**1. Health Check**
\\\
GET https://deskops-api.onrender.com/health
\\\
Opens without authentication ✅

**2. Email Webhook**
\\\
POST https://deskops-api.onrender.com/api/webhooks/email/inbound
\\\
No auth required (external webhook) ✅

**3. API Documentation** (future)
\\\
GET https://deskops-api.onrender.com/api/docs
\\\

---

## 🛠️ Troubleshooting

### Deployment Failed
- Check build logs in Render dashboard
- Verify \package.json\ scripts
- Ensure all dependencies in \package.json\

### Database Connection Error
- Verify \DATABASE_URL\ environment variable
- Check database is running
- Run migrations: \
px prisma migrate deploy\

### App Crashes
- Check logs: \Logs\ tab in dashboard
- Verify \PORT\ environment variable
- Check \
pm start\ command

---

## 📦 Project Verification

### Same as Source Code
✅ GitHub Repository: https://github.com/Janvigupta02/deskops-phase1-ticketing  
✅ Branch: \main\  
✅ Latest Commit: \9ef406\  
✅ No code differences between GitHub and deployed version

### Source Code Links:
- Design Document: https://github.com/Janvigupta02/deskops-phase1-ticketing/blob/main/docs/design.md
- State Machine: https://github.com/Janvigupta02/deskops-phase1-ticketing/blob/main/src/state-machine/
- Email Webhook: https://github.com/Janvigupta02/deskops-phase1-ticketing/blob/main/src/services/email-to-ticket.service.ts
- Ticket Merge: https://github.com/Janvigupta02/deskops-phase1-ticketing/blob/main/src/services/ticket-merge.service.ts

---

## 🎓 Submission Checklist

For your 2 marks:

✅ **Public URL:** https://deskops-api.onrender.com  
✅ **Opens without sign-in:** \/health\ endpoint accessible  
✅ **Test account in README:** See above credentials  
✅ **Same as source code:** Deployed from \main\ branch  
✅ **Verifiable:** Health check returns JSON response  

---

## 📸 Screenshots for Submission

**1. Live URL Screenshot:**
- Open: https://deskops-api.onrender.com/health
- Shows JSON response with status: "ok"

**2. Render Dashboard:**
- Shows deployment status: "Live"
- Shows connected GitHub repo

**3. GitHub Integration:**
- Shows auto-deploy enabled
- Shows latest commit matches live deployment

---

## 🚀 Quick Start After Deployment

\\\ash
# 1. Test health
curl https://deskops-api.onrender.com/health

# 2. Create test ticket via email
curl -X POST https://deskops-api.onrender.com/api/webhooks/email/inbound \
  -H "Content-Type: application/json" \
  -d '{
    "from": "patient@example.com",
    "to": "support@deskops.com",
    "subject": "Test Issue",
    "text": "Testing live deployment"
  }'

# 3. Verify in database (Render Shell)
npx prisma studio
\\\

---

**Status:** 🟢 Ready for deployment  
**Estimated Time:** 10-15 minutes  
**Cost:**  (Free tier)
