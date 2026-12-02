# Email-to-Ticket Webhook

## Overview

Converts inbound emails into tickets or threads replies onto existing tickets using reply tokens.

---

## 🎯 Features

✅ **New Ticket Creation** - Emails create new tickets automatically  
✅ **Email Threading** - Replies with token thread onto existing tickets  
✅ **Auto User Creation** - New senders become residents automatically  
✅ **Reply Token System** - Secure token-based threading  
✅ **Comment Integration** - Email replies become ticket comments

---

## 📡 API Endpoints

### 1. Inbound Email Webhook

\\\
POST /api/webhooks/email/inbound
\\\

**Headers:**
- \Content-Type: application/json\
- \x-organization-id: <organization-uuid>\ (optional, auto-detected from 'to' email)

**Request Body:**
\\\json
{
  "from": "patient@example.com",
  "to": "support@deskops.com",
  "subject": "Broken chair in Room A",
  "text": "The dental chair is not working properly.",
  "html": "<p>Optional HTML version</p>"
}
\\\

**Response (New Ticket):**
\\\json
{
  "success": true,
  "ticketId": "abc-123-def",
  "isNew": true,
  "replyToken": "[TICKET:a1b2c3d4e5f6]",
  "message": "Ticket created from email"
}
\\\

**Response (Threaded Reply):**
\\\json
{
  "success": true,
  "ticketId": "abc-123-def",
  "isNew": false,
  "replyToken": "[TICKET:a1b2c3d4e5f6]",
  "message": "Comment added to existing ticket"
}
\\\

---

### 2. Get Reply Token

\\\
GET /api/webhooks/email/reply-token/:ticketId
\\\

**Response:**
\\\json
{
  "ticketId": "abc-123-def",
  "replyToken": "[TICKET:a1b2c3d4e5f6]"
}
\\\

---

## 🔄 Email Threading Flow

\\\
┌─────────────────┐
│  Inbound Email  │
└────────┬────────┘
         │
         ▼
   Has reply token?
         │
    ┌────┴────┐
    │   YES   │   NO
    ▼         ▼
 Find      Create
 Ticket    New
   │       Ticket
   │         │
   ▼         ▼
  Add      Add
Comment  Comment
   │         │
   └────┬────┘
        ▼
  Return Response
  with Reply Token
\\\

---

## 🧪 Testing

### Manual Test with curl

**1. Create New Ticket:**
\\\ash
curl -X POST http://localhost:3000/api/webhooks/email/inbound \
  -H "Content-Type: application/json" \
  -H "x-organization-id: your-org-id" \
  -d '{
    "from": "patient@example.com",
    "to": "support@deskops.com",
    "subject": "Broken chair in Room A",
    "text": "The chair is not working."
  }'
\\\

**2. Get Reply Token:**
\\\ash
curl http://localhost:3000/api/webhooks/email/reply-token/{ticket-id}
\\\

**3. Send Threaded Reply:**
\\\ash
curl -X POST http://localhost:3000/api/webhooks/email/inbound \
  -H "Content-Type: application/json" \
  -H "x-organization-id: your-org-id" \
  -d '{
    "from": "patient@example.com",
    "to": "support@deskops.com",
    "subject": "Re: Broken chair [TICKET:a1b2c3d4e5f6]",
    "text": "Any update on this?"
  }'
\\\

### Automated Tests

\\\ash
npm test src/__tests__/email-webhook.test.ts
\\\

---

## 🔐 Reply Token System

**Format:** \[TICKET:a1b2c3d4e5f6]\

**Generation:**
- SHA-256 hash of ticket ID
- First 12 characters used
- Embedded in email subject line

**Security:**
- One-way hash (ticket ID cannot be reverse-engineered)
- Only matches open/in-progress tickets
- No database lookups needed for token generation

---

## 📋 Email Payload Format

Compatible with standard email webhook providers:

**SendGrid:**
\\\json
{
  "from": "sender@example.com",
  "to": "support@yourapp.com",
  "subject": "...",
  "text": "...",
  "html": "..."
}
\\\

**Mailgun:**
\\\json
{
  "sender": "sender@example.com",
  "recipient": "support@yourapp.com",
  "subject": "...",
  "body-plain": "...",
  "body-html": "..."
}
\\\

---

## ⚙️ Configuration

### Organization Mapping

By default, uses \x-organization-id\ header or first organization in database.

**Production setup:**
1. Create email routing table
2. Map support emails to organizations
3. Example: \support@clinic-a.com\ → \org-a-id\

### Default Property/Unit

Emails need a property and unit. Configure defaults per organization:

\\\	ypescript
// In production: query from org settings
const defaultProperty = await getDefaultPropertyForOrg(orgId);
\\\

---

## 🚀 Deployment

### SendGrid Integration

1. Configure Parse Webhook in SendGrid:
   - URL: \https://your-api.com/api/webhooks/email/inbound\
   - Add custom header: \x-organization-id: {org-id}\

2. Update DNS MX records to route emails through SendGrid

### Mailgun Integration

1. Create Route in Mailgun:
   - Forward to: \https://your-api.com/api/webhooks/email/inbound\
   - Add header with organization ID

---

## 📊 Database Schema

**Modified Tables:**
- \users\ - Auto-created from email sender
- \	ickets\ - Created from email payload
- \comments\ - Email body becomes first comment
- \	icket_events\ - Tracks email source

**Example Event Metadata:**
\\\json
{
  "source": "email",
  "from": "patient@example.com",
  "subject": "Original subject line"
}
\\\

---

## ✅ Acceptance Criteria Met

✅ **New ticket creation** - POST creates ticket row  
✅ **Email threading** - Reply token threads comments  
✅ **User auto-creation** - Unknown senders become residents  
✅ **Comment integration** - Emails become comments  
✅ **Event logging** - All actions logged  
✅ **curl testable** - Manual testing supported

---

## 📝 Example Workflow

1. **Patient sends email:**
   - From: patient@example.com
   - To: support@clinic.com
   - Subject: "Broken chair"

2. **System creates:**
   - New ticket (title: "Broken chair")
   - User (if not exists)
   - Comment (email body)
   - Event (source: email)

3. **System responds with token:**
   - Reply token: [TICKET:abc123]

4. **Patient replies:**
   - Subject includes token
   - System threads onto original ticket
   - New comment added

---

**Files:**
- \src/services/email-to-ticket.service.ts\ - Core logic
- \src/routes/email-webhook.routes.ts\ - API endpoints
- \src/__tests__/email-webhook.test.ts\ - Tests
- \	est-email-webhook.sh\ - Manual test script
