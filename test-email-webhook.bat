@echo off
REM Email-to-Ticket Webhook Test Script (Windows)

echo === DeskOps Email-to-Ticket Webhook Tests ===
echo.

set API_URL=http://localhost:3000/api/webhooks/email
set ORG_ID=your-org-id-here

echo 1. Creating new ticket from email...
echo POST %API_URL%/inbound
echo.

curl -X POST %API_URL%/inbound ^
  -H "Content-Type: application/json" ^
  -H "x-organization-id: %ORG_ID%" ^
  -d "{\"from\":\"patient@example.com\",\"to\":\"support@deskops.com\",\"subject\":\"Broken dental chair in Room A\",\"text\":\"The chair is not reclining properly. Please send a technician ASAP.\"}"

echo.
echo.
echo 2. Test complete. Check response for ticketId and replyToken.
echo.
echo To test threading, use:
echo curl -X POST %API_URL%/inbound -H "Content-Type: application/json" -H "x-organization-id: %ORG_ID%" -d "{\"from\":\"patient@example.com\",\"to\":\"support@deskops.com\",\"subject\":\"Re: Issue [TICKET:your-token]\",\"text\":\"Follow-up message\"}"
