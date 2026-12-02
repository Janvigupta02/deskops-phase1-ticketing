#!/bin/bash

# Email-to-Ticket Webhook Test Script
# Tests the inbound email endpoint

echo "=== DeskOps Email-to-Ticket Webhook Tests ==="
echo ""

# Configuration
API_URL="http://localhost:3000/api/webhooks/email"
ORG_ID="your-org-id-here"

echo "1. Creating new ticket from email..."
echo "POST \/inbound"
echo ""

curl -X POST \/inbound \
  -H "Content-Type: application/json" \
  -H "x-organization-id: \" \
  -d '{
    "from": "patient@example.com",
    "to": "support@deskops.com",
    "subject": "Broken dental chair in Room A",
    "text": "The chair is not reclining properly. It makes a strange noise when adjusted. Please send a technician as soon as possible."
  }' | json_pp

echo ""
echo ""
echo "2. Getting reply token for threading..."
echo "GET \/reply-token/{ticket-id}"
echo ""

# Replace {ticket-id} with actual ticket ID from step 1
# TICKET_ID="paste-ticket-id-here"
# curl -X GET \/reply-token/\ | json_pp

echo ""
echo ""
echo "3. Sending reply email (threading)..."
echo "POST \/inbound (with reply token)"
echo ""

# curl -X POST \/inbound \
#   -H "Content-Type: application/json" \
#   -H "x-organization-id: \" \
#   -d '{
#     "from": "patient@example.com",
#     "to": "support@deskops.com",
#     "subject": "Re: Broken dental chair in Room A [TICKET:abc123def456]",
#     "text": "Any update on this? The issue is getting worse."
#   }' | json_pp

echo ""
echo "=== Tests Complete ==="
echo ""
echo "Note: Update ORG_ID and uncomment steps 2 & 3 with actual ticket ID"
