import { PrismaClient, TicketStatus } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

/**
 * Email payload structure (matches typical email webhook providers like SendGrid, Mailgun)
 */
export interface InboundEmailPayload {
  from: string;           // sender@example.com
  to: string;             // support@deskops.com
  subject: string;        // Subject line (may contain reply token)
  text: string;          // Plain text body
  html?: string;         // HTML body (optional)
  headers?: {            // Email headers
    'message-id'?: string;
    'in-reply-to'?: string;
  };
}

/**
 * Generate a reply token for email threading
 * Format: [TICKET:abc123def456]
 */
export function generateReplyToken(ticketId: string): string {
  const hash = crypto.createHash('sha256')
    .update(ticketId)
    .digest('hex')
    .substring(0, 12);
  return \[TICKET:\]\;
}

/**
 * Extract reply token from email subject
 */
export function extractReplyToken(subject: string): string | null {
  const match = subject.match(/\[TICKET:([a-f0-9]{12})\]/i);
  return match ? match[1] : null;
}

/**
 * Find ticket by reply token hash
 */
export async function findTicketByReplyToken(tokenHash: string): Promise<string | null> {
  // Get all tickets and check their hashes
  // In production, store token hash in database for efficiency
  const tickets = await prisma.ticket.findMany({
    where: { status: { not: TicketStatus.CLOSED } },
    select: { id: true }
  });

  for (const ticket of tickets) {
    const hash = crypto.createHash('sha256')
      .update(ticket.id)
      .digest('hex')
      .substring(0, 12);
    
    if (hash === tokenHash) {
      return ticket.id;
    }
  }

  return null;
}

/**
 * Process inbound email and create ticket or add comment
 */
export async function processInboundEmail(
  payload: InboundEmailPayload,
  organizationId: string
): Promise<{ ticketId: string; isNew: boolean }> {
  // Extract reply token if present
  const replyToken = extractReplyToken(payload.subject);
  
  if (replyToken) {
    // Thread onto existing ticket
    const ticketId = await findTicketByReplyToken(replyToken);
    
    if (ticketId) {
      // Find or create user from email
      const user = await findOrCreateUserFromEmail(
        payload.from,
        organizationId
      );

      // Add comment to existing ticket
      await prisma.comment.create({
        data: {
          ticketId: ticketId,
          authorId: user.id,
          content: payload.text,
          isInternal: false // Email replies are always public
        }
      });

      // Create event
      await prisma.ticketEvent.create({
        data: {
          ticketId: ticketId,
          actorId: user.id,
          actionType: 'COMMENT',
          metadata: {
            source: 'email',
            from: payload.from,
            subject: payload.subject
          }
        }
      });

      return { ticketId, isNew: false };
    }
  }

  // Create new ticket
  return await createTicketFromEmail(payload, organizationId);
}

/**
 * Create a new ticket from inbound email
 */
async function createTicketFromEmail(
  payload: InboundEmailPayload,
  organizationId: string
): Promise<{ ticketId: string; isNew: boolean }> {
  // Find or create user
  const user = await findOrCreateUserFromEmail(payload.from, organizationId);

  // For email-created tickets, we need a default property and unit
  // In production, this would be configured per organization
  const defaultProperty = await prisma.property.findFirst({
    where: { organizationId },
    include: { units: { take: 1 } }
  });

  if (!defaultProperty || !defaultProperty.units[0]) {
    throw new Error('No default property/unit configured for email tickets');
  }

  // Create ticket
  const ticket = await prisma.ticket.create({
    data: {
      organizationId: organizationId,
      propertyId: defaultProperty.id,
      unitId: defaultProperty.units[0].id,
      createdById: user.id,
      title: cleanSubject(payload.subject),
      description: payload.text,
      status: TicketStatus.OPEN
    }
  });

  // Create initial comment with email body
  await prisma.comment.create({
    data: {
      ticketId: ticket.id,
      authorId: user.id,
      content: payload.text,
      isInternal: false
    }
  });

  // Create ticket creation event
  await prisma.ticketEvent.create({
    data: {
      ticketId: ticket.id,
      actorId: user.id,
      actionType: 'STATE_CHANGE',
      newState: TicketStatus.OPEN,
      metadata: {
        source: 'email',
        from: payload.from,
        subject: payload.subject
      }
    }
  });

  return { ticketId: ticket.id, isNew: true };
}

/**
 * Find existing user or create new resident from email
 */
async function findOrCreateUserFromEmail(
  email: string,
  organizationId: string
) {
  let user = await prisma.user.findFirst({
    where: { 
      email,
      organizationId 
    }
  });

  if (!user) {
    // Create new resident user
    user = await prisma.user.create({
      data: {
        organizationId,
        email,
        name: extractNameFromEmail(email),
        passwordHash: crypto.randomBytes(32).toString('hex'), // Random, they use email
        role: 'RESIDENT',
        propertyIds: []
      }
    });
  }

  return user;
}

/**
 * Clean email subject (remove Re:, Fwd:, reply tokens)
 */
function cleanSubject(subject: string): string {
  return subject
    .replace(/^(Re:|Fwd?:)\s*/gi, '')
    .replace(/\[TICKET:[a-f0-9]{12}\]/gi, '')
    .trim()
    .substring(0, 255); // Limit to 255 chars
}

/**
 * Extract name from email address
 */
function extractNameFromEmail(email: string): string {
  const localPart = email.split('@')[0];
  return localPart
    .replace(/[._-]/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
