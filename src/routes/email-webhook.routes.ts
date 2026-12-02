import express, { Request, Response } from 'express';
import { 
  processInboundEmail, 
  InboundEmailPayload,
  generateReplyToken 
} from '../services/email-to-ticket.service';

const router = express.Router();

router.post('/inbound', async (req: Request, res: Response) => {
  try {
    const payload: InboundEmailPayload = req.body;

    if (!payload.from || !payload.subject || !payload.text) {
      res.status(400).json({
        error: {
          code: 'INVALID_PAYLOAD',
          message: 'Missing required fields: from, subject, text'
        }
      });
      return;
    }

    const organizationId = req.headers['x-organization-id'] as string || 
                          await getOrganizationFromEmail(payload.to);

    if (!organizationId) {
      res.status(400).json({
        error: {
          code: 'ORGANIZATION_NOT_FOUND',
          message: 'Could not determine organization from recipient email'
        }
      });
      return;
    }

    const result = await processInboundEmail(payload, organizationId);
    const replyToken = generateReplyToken(result.ticketId);

    res.status(200).json({
      success: true,
      ticketId: result.ticketId,
      isNew: result.isNew,
      replyToken: replyToken,
      message: result.isNew 
        ? 'Ticket created from email' 
        : 'Comment added to existing ticket'
    });

  } catch (error) {
    console.error('Email webhook error:', error);
    
    res.status(500).json({
      error: {
        code: 'EMAIL_PROCESSING_FAILED',
        message: error instanceof Error ? error.message : 'Failed to process email'
      }
    });
  }
});

router.get('/reply-token/:ticketId', async (req: Request, res: Response) => {
  try {
    const { ticketId } = req.params;
    const replyToken = generateReplyToken(ticketId);
    
    res.json({
      ticketId,
      replyToken
    });
  } catch (error) {
    res.status(500).json({
      error: {
        code: 'TOKEN_GENERATION_FAILED',
        message: 'Failed to generate reply token'
      }
    });
  }
});

async function getOrganizationFromEmail(toEmail: string): Promise<string | null> {
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  
  const org = await prisma.organization.findFirst();
  return org?.id || null;
}

export default router;
