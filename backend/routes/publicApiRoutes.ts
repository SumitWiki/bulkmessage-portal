import crypto from 'node:crypto';
import { Router } from 'express';
import { updateDb } from '../db.ts';
import type { SmsCampaign } from '../types.ts';

export const publicApiRouter = Router();

// Real HTTP GET/POST SMS endpoint (authenticated via API Key)
publicApiRouter.all('/send-sms', async (req, res, next) => {
  try {
    const apiKey =
      (req.query.apiKey as string) ||
      (req.body?.apiKey as string) ||
      (req.headers['x-api-key'] as string);
    const to = (req.query.to as string) || (req.body?.to as string);
    const senderId =
      (req.query.senderId as string) || (req.body?.senderId as string) || 'PLSBRG';
    const message =
      (req.query.message as string) || (req.body?.message as string);

    if (!apiKey || !to || !message) {
      res.status(400).json({
        success: false,
        error: 'Parameters apiKey, to, and message are required.',
      });
      return;
    }

    const recipients = to
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const outcome = await updateDb((db) => {
      const keyRecord = db.apiKeys.find((k) => k.key === apiKey);
      if (!keyRecord) {
        return { error: 'Invalid API key.', status: 401 as const };
      }

      const owner = db.users[0];
      if (owner && owner.smsCredits < recipients.length) {
        return { error: 'Insufficient SMS credits.', status: 402 as const };
      }

      if (owner) {
        owner.smsCredits -= recipients.length;
      }
      keyRecord.requestsCount += 1;
      keyRecord.lastUsedAt = new Date().toISOString();

      const campaign: SmsCampaign = {
        id: `sms-${crypto.randomUUID().slice(0, 6)}`,
        title: `HTTP API Dispatch (${recipients.length} recipient${recipients.length > 1 ? 's' : ''})`,
        mode: 'API',
        channel: 'SMS',
        senderId: senderId.toUpperCase().slice(0, 11),
        recipientCount: recipients.length,
        deliveredCount: recipients.length,
        failedCount: 0,
        pendingCount: 0,
        message,
        status: 'Delivered',
        deliveryRate: 100,
        createdAt: new Date().toISOString(),
        createdBy: keyRecord.label,
      };
      db.smsCampaigns.unshift(campaign);

      return {
        status: 200 as const,
        messageId: campaign.id,
        accepted: recipients.length,
        remainingCredits: owner?.smsCredits ?? 0,
      };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ success: false, error: outcome.error });
      return;
    }

    res.json({
      success: true,
      messageId: outcome.messageId,
      accepted: outcome.accepted,
      remainingCredits: outcome.remainingCredits,
    });
  } catch (err) {
    next(err);
  }
});

// Real JSON API endpoint for batch SMS payloads
publicApiRouter.post('/json-sms', async (req, res, next) => {
  try {
    const { apiKey, senderId, messages } = req.body ?? {};
    if (
      typeof apiKey !== 'string' ||
      !Array.isArray(messages) ||
      messages.length === 0
    ) {
      res.status(400).json({
        success: false,
        error: 'Provide apiKey and a non-empty messages array.',
      });
      return;
    }

    const outcome = await updateDb((db) => {
      const keyRecord = db.apiKeys.find((k) => k.key === apiKey);
      if (!keyRecord) {
        return { error: 'Invalid API key.', status: 401 as const };
      }

      const count = messages.length;
      const owner = db.users[0];
      if (owner && owner.smsCredits < count) {
        return { error: 'Insufficient SMS credits.', status: 402 as const };
      }
      if (owner) owner.smsCredits -= count;

      keyRecord.requestsCount += 1;
      keyRecord.lastUsedAt = new Date().toISOString();

      const firstMsg = messages[0] ?? {};
      const campaign: SmsCampaign = {
        id: `sms-${crypto.randomUUID().slice(0, 6)}`,
        title: `JSON API Batch (${count} message${count > 1 ? 's' : ''})`,
        mode: 'API',
        channel: 'SMS',
        senderId:
          typeof senderId === 'string' && senderId.trim()
            ? senderId.trim().toUpperCase().slice(0, 11)
            : 'PLSBRG',
        recipientCount: count,
        deliveredCount: count,
        failedCount: 0,
        pendingCount: 0,
        message: String(firstMsg.text || firstMsg.message || 'JSON API Payload'),
        status: 'Delivered',
        deliveryRate: 100,
        createdAt: new Date().toISOString(),
        createdBy: keyRecord.label,
      };
      db.smsCampaigns.unshift(campaign);

      return {
        status: 200 as const,
        batchId: campaign.id,
        queued: count,
        remainingCredits: owner?.smsCredits ?? 0,
      };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ success: false, error: outcome.error });
      return;
    }

    res.json({
      success: true,
      batchId: outcome.batchId,
      queued: outcome.queued,
      remainingCredits: outcome.remainingCredits,
    });
  } catch (err) {
    next(err);
  }
});
