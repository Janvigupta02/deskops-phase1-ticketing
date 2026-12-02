import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../server';
import { generateReplyToken } from '../services/email-to-ticket.service';

const prisma = new PrismaClient();

describe('Email-to-Ticket Webhook', () => {
  let orgId: string;
  let propertyId: string;
  let unitId: string;

  beforeAll(async () => {
    // Setup test organization, property, unit
    const org = await prisma.organization.create({
      data: { name: 'Test Email Org' }
    });
    orgId = org.id;

    const property = await prisma.property.create({
      data: {
        organizationId: orgId,
        name: 'Test Property'
      }
    });
    propertyId = property.id;

    const unit = await prisma.unit.create({
      data: {
        propertyId: propertyId,
        unitNumber: 'Unit-1'
      }
    });
    unitId = unit.id;
  });

  afterAll(async () => {
    await prisma.comment.deleteMany({});
    await prisma.ticketEvent.deleteMany({});
    await prisma.ticket.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.unit.deleteMany({});
    await prisma.property.deleteMany({});
    await prisma.organization.deleteMany({});
    await prisma.\();
  });

  describe('POST /api/webhooks/email/inbound', () => {
    it('should create a new ticket from email', async () => {
      const payload = {
        from: 'patient@example.com',
        to: 'support@deskops.com',
        subject: 'Broken chair in Room A',
        text: 'The dental chair is not working properly. Please fix it.'
      };

      const response = await request(app)
        .post('/api/webhooks/email/inbound')
        .set('x-organization-id', orgId)
        .send(payload)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.isNew).toBe(true);
      expect(response.body.ticketId).toBeDefined();
      expect(response.body.replyToken).toBeDefined();

      // Verify ticket was created in database
      const ticket = await prisma.ticket.findUnique({
        where: { id: response.body.ticketId }
      });

      expect(ticket).not.toBeNull();
      expect(ticket?.title).toBe('Broken chair in Room A');
      expect(ticket?.description).toBe(payload.text);
      expect(ticket?.status).toBe('OPEN');
    });

    it('should create user from email if not exists', async () => {
      const payload = {
        from: 'newuser@example.com',
        to: 'support@deskops.com',
        subject: 'First ticket',
        text: 'This is my first ticket'
      };

      await request(app)
        .post('/api/webhooks/email/inbound')
        .set('x-organization-id', orgId)
        .send(payload)
        .expect(200);

      // Verify user was created
      const user = await prisma.user.findFirst({
        where: { email: 'newuser@example.com' }
      });

      expect(user).not.toBeNull();
      expect(user?.role).toBe('RESIDENT');
      expect(user?.name).toBeTruthy();
    });

    it('should thread email reply onto existing ticket', async () => {
      // Create initial ticket
      const initialPayload = {
        from: 'user@example.com',
        to: 'support@deskops.com',
        subject: 'Original issue',
        text: 'This is the original problem'
      };

      const initialResponse = await request(app)
        .post('/api/webhooks/email/inbound')
        .set('x-organization-id', orgId)
        .send(initialPayload)
        .expect(200);

      const ticketId = initialResponse.body.ticketId;
      const replyToken = generateReplyToken(ticketId);

      // Count comments before reply
      const commentsBefore = await prisma.comment.count({
        where: { ticketId }
      });

      // Send reply with token in subject
      const replyPayload = {
        from: 'user@example.com',
        to: 'support@deskops.com',
        subject: \Re: Original issue \\,
        text: 'Here is my follow-up message'
      };

      const replyResponse = await request(app)
        .post('/api/webhooks/email/inbound')
        .set('x-organization-id', orgId)
        .send(replyPayload)
        .expect(200);

      expect(replyResponse.body.success).toBe(true);
      expect(replyResponse.body.isNew).toBe(false);
      expect(replyResponse.body.ticketId).toBe(ticketId);

      // Verify comment was added
      const commentsAfter = await prisma.comment.count({
        where: { ticketId }
      });

      expect(commentsAfter).toBe(commentsBefore + 1);

      // Verify comment content
      const latestComment = await prisma.comment.findFirst({
        where: { ticketId },
        orderBy: { createdAt: 'desc' }
      });

      expect(latestComment?.content).toBe('Here is my follow-up message');
      expect(latestComment?.isInternal).toBe(false);
    });

    it('should return 400 for missing required fields', async () => {
      const invalidPayload = {
        from: 'user@example.com'
        // Missing subject and text
      };

      const response = await request(app)
        .post('/api/webhooks/email/inbound')
        .set('x-organization-id', orgId)
        .send(invalidPayload)
        .expect(400);

      expect(response.body.error).toBeDefined();
      expect(response.body.error.code).toBe('INVALID_PAYLOAD');
    });

    it('should create event for email-created ticket', async () => {
      const payload = {
        from: 'user@example.com',
        to: 'support@deskops.com',
        subject: 'Test event creation',
        text: 'Test message'
      };

      const response = await request(app)
        .post('/api/webhooks/email/inbound')
        .set('x-organization-id', orgId)
        .send(payload)
        .expect(200);

      const ticketId = response.body.ticketId;

      // Verify event was created
      const event = await prisma.ticketEvent.findFirst({
        where: { 
          ticketId,
          actionType: 'STATE_CHANGE'
        }
      });

      expect(event).not.toBeNull();
      expect(event?.metadata).toMatchObject({
        source: 'email',
        from: 'user@example.com'
      });
    });
  });

  describe('GET /api/webhooks/email/reply-token/:ticketId', () => {
    it('should return reply token for a ticket', async () => {
      // Create a ticket first
      const ticket = await prisma.ticket.create({
        data: {
          organizationId: orgId,
          propertyId: propertyId,
          unitId: unitId,
          createdById: (await prisma.user.findFirst({ where: { organizationId: orgId } }))!.id,
          title: 'Test',
          description: 'Test',
          status: 'OPEN'
        }
      });

      const response = await request(app)
        .get(\/api/webhooks/email/reply-token/\\)
        .expect(200);

      expect(response.body.ticketId).toBe(ticket.id);
      expect(response.body.replyToken).toMatch(/\[TICKET:[a-f0-9]{12}\]/);
    });
  });
});
