import crypto from 'node:crypto';
import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth, requirePermission } from '../auth.ts';
import { getDb, updateDb } from '../db.ts';
import type {
  ApiKeyRecord,
  BlacklistEntry,
  ClickerLink,
  CloudProject,
  ContactGroup,
  EntityRecord,
  ProjectEnvironment,
  SenderIdRecord,
  SenderIdStatus,
  SmsCampaign,
  SmsChannel,
  SmsMode,
  SmsStatus,
  SmsTemplateRecord,
  TwoFactorLog,
  WhatsappCategory,
  WhatsappMessage,
  WhatsappStatus,
} from '../types.ts';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get('/dashboard/overview', async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = await getDb();
    const user = db.users.find((u) => u.id === req.authUser?.id);

    const smsOnly = db.smsCampaigns.filter((c) => c.channel === 'SMS');
    const rcsOnly = db.smsCampaigns.filter((c) => c.channel === 'RCS');

    const todaySmsReport = {
      submitted: smsOnly.reduce((s, c) => s + c.recipientCount, 0),
      delivered: smsOnly.reduce((s, c) => s + c.deliveredCount, 0),
      failed: smsOnly.reduce((s, c) => s + c.failedCount, 0),
      pending: smsOnly.reduce((s, c) => s + c.pendingCount, 0),
    };

    const rcsStats = {
      submitted: rcsOnly.reduce((s, c) => s + c.recipientCount, 0),
      delivered: rcsOnly.reduce((s, c) => s + c.deliveredCount, 0),
      failed: rcsOnly.reduce((s, c) => s + c.failedCount, 0),
      awaited: rcsOnly.reduce((s, c) => s + c.pendingCount, 0),
    };

    // Sender ID wise summary
    const senderMap = new Map<
      string,
      {
        senderId: string;
        campaigns: number;
        submitted: number;
        delivered: number;
        failed: number;
        pending: number;
      }
    >();

    for (const c of smsOnly) {
      const existing = senderMap.get(c.senderId) ?? {
        senderId: c.senderId,
        campaigns: 0,
        submitted: 0,
        delivered: 0,
        failed: 0,
        pending: 0,
      };
      existing.campaigns += 1;
      existing.submitted += c.recipientCount;
      existing.delivered += c.deliveredCount;
      existing.failed += c.failedCount;
      existing.pending += c.pendingCount;
      senderMap.set(c.senderId, existing);
    }

    const senderWiseReport = Array.from(senderMap.values()).sort(
      (a, b) => b.submitted - a.submitted
    );

    const totalSmsRecipients = db.smsCampaigns.reduce(
      (sum, item) => sum + item.deliveredCount,
      0
    );
    const deliveredSms = db.smsCampaigns.filter((c) => c.status === 'Delivered');
    const avgDeliveryRate =
      deliveredSms.length > 0
        ? Number(
            (
              deliveredSms.reduce((acc, c) => acc + c.deliveryRate, 0) /
              deliveredSms.length
            ).toFixed(1)
          )
        : 98.5;

    const activity = [
      ...db.smsCampaigns.map((c) => ({
        id: c.id,
        type: 'SMS & RCS' as const,
        title: c.title,
        detail: `${c.mode} · ${c.channel} · ${c.recipientCount.toLocaleString()} recipients`,
        status: c.status,
        timestamp: c.createdAt,
      })),
      ...db.whatsappMessages.map((w) => ({
        id: w.id,
        type: 'WhatsApp' as const,
        title: w.templateName,
        detail: `${w.category} · ${w.recipientPhone}`,
        status: w.status,
        timestamp: w.sentAt,
      })),
      ...db.cloudProjects.map((p) => ({
        id: p.id,
        type: 'Cloud Project' as const,
        title: p.name,
        detail: `${p.clientName} · ${p.environment}`,
        status: `${p.progress}%`,
        timestamp: p.updatedAt,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10);

    res.json({
      smsCredits: user?.smsCredits ?? 1574779,
      todaySmsReport,
      rcsStats,
      senderWiseReport,
      stats: {
        totalSmsRecipients,
        totalCampaigns: db.smsCampaigns.length,
        avgDeliveryRate,
        whatsappTotal: db.whatsappMessages.length,
        whatsappRead: db.whatsappMessages.filter((w) => w.status === 'Read').length,
        totalProjects: db.cloudProjects.length,
        activeProjects: db.cloudProjects.filter((p) => p.progress < 100).length,
        completedProjects: db.cloudProjects.filter((p) => p.progress === 100).length,
        groupsCount: db.contactGroups.length,
        approvedSenders: db.senderIds.filter((s) => s.status === 'Approved').length,
        totalClicks: db.clickerLinks.reduce((sum, l) => sum + l.clicks, 0),
      },
      activity,
    });
  } catch (err) {
    next(err);
  }
});

// Date-filtered Sender ID wise SMS Report
dashboardRouter.get('/dashboard/sender-report', async (req, res, next) => {
  try {
    const db = await getDb();
    const fromStr = typeof req.query.from === 'string' ? req.query.from : '';
    const toStr = typeof req.query.to === 'string' ? req.query.to : '';

    const fromTime = fromStr ? new Date(`${fromStr}T00:00:00`).getTime() : 0;
    const toTime = toStr ? new Date(`${toStr}T23:59:59`).getTime() : Number.MAX_SAFE_INTEGER;

    const matching = db.smsCampaigns.filter((c) => {
      if (c.channel !== 'SMS') return false;
      const t = new Date(c.createdAt).getTime();
      return t >= fromTime && t <= toTime;
    });

    const map = new Map<
      string,
      {
        senderId: string;
        campaigns: number;
        submitted: number;
        delivered: number;
        failed: number;
        pending: number;
      }
    >();

    for (const c of matching) {
      const existing = map.get(c.senderId) ?? {
        senderId: c.senderId,
        campaigns: 0,
        submitted: 0,
        delivered: 0,
        failed: 0,
        pending: 0,
      };
      existing.campaigns += 1;
      existing.submitted += c.recipientCount;
      existing.delivered += c.deliveredCount;
      existing.failed += c.failedCount;
      existing.pending += c.pendingCount;
      map.set(c.senderId, existing);
    }

    res.json(Array.from(map.values()).sort((a, b) => b.submitted - a.submitted));
  } catch (err) {
    next(err);
  }
});

dashboardRouter.get('/notice-board', async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.noticeBoard);
  } catch (err) {
    next(err);
  }
});

// --- SMS & RCS Campaigns ---
dashboardRouter.get('/sms-campaigns', async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.smsCampaigns);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/sms-campaigns', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { title, mode, channel, senderId, recipientCount, message, status } =
      req.body ?? {};
    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof message !== 'string' ||
      !message.trim()
    ) {
      res.status(400).json({ error: 'Campaign title and message content are required.' });
      return;
    }

    const parsedChannel: SmsChannel = channel === 'RCS' ? 'RCS' : 'SMS';
    const parsedMode: SmsMode =
      mode === 'Compose' || mode === 'Customized' || mode === 'API'
        ? mode
        : 'Bulk';
    const parsedStatus: SmsStatus =
      status === 'Scheduled' || status === 'Draft' || status === 'Pending'
        ? status
        : 'Delivered';
    const count = Math.max(1, Number(recipientCount) || 1);

    const outcome = await updateDb<
      | { ok: true; record: SmsCampaign; smsCredits: number }
      | { ok: false; error: string; status: number }
    >((db) => {
      const user = db.users.find((u) => u.id === req.authUser?.id);
      if (parsedStatus === 'Delivered' && user) {
        if (user.smsCredits < count) {
          return {
            ok: false,
            error: 'Insufficient SMS credits for this dispatch.',
            status: 402,
          };
        }
        user.smsCredits -= count;
      }

      const deliveredCount = parsedStatus === 'Delivered' ? count : 0;
      const pendingCount =
        parsedStatus === 'Pending' || parsedStatus === 'Scheduled' ? count : 0;

      const record: SmsCampaign = {
        id: `sms-${crypto.randomUUID().slice(0, 6)}`,
        title: title.trim(),
        mode: parsedMode,
        channel: parsedChannel,
        senderId:
          typeof senderId === 'string' && senderId.trim()
            ? senderId.trim().toUpperCase().slice(0, 11)
            : 'FUNDBL',
        recipientCount: count,
        deliveredCount,
        failedCount: 0,
        pendingCount,
        message: message.trim(),
        status: parsedStatus,
        deliveryRate: parsedStatus === 'Delivered' ? 100 : 0,
        createdAt: new Date().toISOString(),
        createdBy: req.authUser?.username ?? 'demo',
      };
      db.smsCampaigns.unshift(record);
      return { ok: true, record, smsCredits: user?.smsCredits ?? 0 };
    });

    if (!outcome.ok) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }

    res.status(201).json(outcome.record);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.patch('/sms-campaigns/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body ?? {};
    if (
      status !== 'Delivered' &&
      status !== 'Scheduled' &&
      status !== 'Draft' &&
      status !== 'Pending'
    ) {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    const updated = await updateDb((db) => {
      const item = db.smsCampaigns.find((c) => c.id === id);
      if (!item) return null;
      if (item.status !== 'Delivered' && status === 'Delivered') {
        const user = db.users.find((u) => u.id === req.authUser?.id);
        if (user && user.smsCredits >= item.recipientCount) {
          user.smsCredits -= item.recipientCount;
        }
        item.deliveredCount = item.recipientCount;
        item.pendingCount = 0;
        item.deliveryRate = 100;
      }
      item.status = status;
      return item;
    });

    if (!updated) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/sms-campaigns/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.smsCampaigns.findIndex((c) => c.id === id);
      if (idx === -1) return false;
      db.smsCampaigns.splice(idx, 1);
      return true;
    });

    if (!deleted) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- Entities (Manage Entity) ---
dashboardRouter.get('/entities', requirePermission('manage_dlt'), async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.entities);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/entities', requirePermission('manage_dlt'), async (req, res, next) => {
  try {
    const { entityName, entityId, tmAggregator, tmDelivery } = req.body ?? {};
    if (
      typeof entityName !== 'string' ||
      !entityName.trim() ||
      typeof entityId !== 'string' ||
      !entityId.trim()
    ) {
      res.status(400).json({ error: 'Entity Name and Entity ID are required.' });
      return;
    }

    const created = await updateDb((db) => {
      const record: EntityRecord = {
        id: `ent-${crypto.randomUUID().slice(0, 6)}`,
        entityName: entityName.trim(),
        entityId: entityId.trim(),
        tmAggregator:
          typeof tmAggregator === 'string' && tmAggregator.trim()
            ? tmAggregator.trim()
            : 'N/A',
        tmDelivery:
          typeof tmDelivery === 'string' && tmDelivery.trim()
            ? tmDelivery.trim()
            : '140200000057',
        createdAt: new Date().toISOString(),
      };
      db.entities.unshift(record);
      return record;
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.put('/entities/:id', requirePermission('manage_dlt'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { entityName, entityId, tmAggregator, tmDelivery } = req.body ?? {};
    const updated = await updateDb((db) => {
      const item = db.entities.find((e) => e.id === id);
      if (!item) return null;
      if (typeof entityName === 'string' && entityName.trim()) {
        item.entityName = entityName.trim();
      }
      if (typeof entityId === 'string' && entityId.trim()) {
        item.entityId = entityId.trim();
      }
      if (typeof tmAggregator === 'string') {
        item.tmAggregator = tmAggregator.trim() || 'N/A';
      }
      if (typeof tmDelivery === 'string') {
        item.tmDelivery = tmDelivery.trim() || 'N/A';
      }
      return item;
    });
    if (!updated) {
      res.status(404).json({ error: 'Entity not found.' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/entities/:id', requirePermission('manage_dlt'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.entities.findIndex((e) => e.id === id);
      if (idx === -1) return false;
      db.entities.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Entity not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- Blacklist (Manage BlackList) ---
dashboardRouter.get('/blacklist', requirePermission('manage_groups'), async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.blacklist);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/blacklist', requirePermission('manage_groups'), async (req, res, next) => {
  try {
    const { phone, reason } = req.body ?? {};
    if (typeof phone !== 'string' || phone.trim().length < 7) {
      res.status(400).json({ error: 'Enter a valid phone number.' });
      return;
    }
    const created = await updateDb((db) => {
      const entry: BlacklistEntry = {
        id: `blk-${crypto.randomUUID().slice(0, 6)}`,
        phone: phone.trim(),
        reason: typeof reason === 'string' && reason.trim() ? reason.trim() : 'Manual DND block',
        createdAt: new Date().toISOString(),
      };
      db.blacklist.unshift(entry);
      return entry;
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/blacklist/:id', requirePermission('manage_groups'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.blacklist.findIndex((b) => b.id === id);
      if (idx === -1) return false;
      db.blacklist.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Blacklist entry not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- Templates (Manage Template) ---
dashboardRouter.get('/templates', async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.templates);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/templates', requirePermission('manage_dlt'), async (req, res, next) => {
  try {
    const { templateName, dltTemplateId, senderId, category, content } = req.body ?? {};
    if (
      typeof templateName !== 'string' ||
      !templateName.trim() ||
      typeof content !== 'string' ||
      !content.trim()
    ) {
      res.status(400).json({ error: 'Template name and content are required.' });
      return;
    }

    const created = await updateDb((db) => {
      const tpl: SmsTemplateRecord = {
        id: `tpl-${crypto.randomUUID().slice(0, 6)}`,
        templateName: templateName.trim(),
        dltTemplateId:
          typeof dltTemplateId === 'string' && dltTemplateId.trim()
            ? dltTemplateId.trim()
            : `1707${Date.now()}`,
        senderId:
          typeof senderId === 'string' && senderId.trim()
            ? senderId.trim().toUpperCase().slice(0, 11)
            : 'FUNDBL',
        category: category === 'Explicit' ? 'Explicit' : 'Implicit',
        content: content.trim(),
        createdAt: new Date().toISOString(),
      };
      db.templates.unshift(tpl);
      return tpl;
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.put('/templates/:id', requirePermission('manage_dlt'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { senderId, category, content } = req.body ?? {};
    const updated = await updateDb((db) => {
      const item = db.templates.find((t) => t.id === id);
      if (!item) return null;
      if (typeof senderId === 'string' && senderId.trim()) {
        item.senderId = senderId.trim().toUpperCase().slice(0, 11);
      }
      if (category === 'Implicit' || category === 'Explicit') {
        item.category = category;
      }
      if (typeof content === 'string' && content.trim()) {
        item.content = content.trim();
      }
      return item;
    });
    if (!updated) {
      res.status(404).json({ error: 'Template not found.' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/templates/:id', requirePermission('manage_dlt'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.templates.findIndex((t) => t.id === id);
      if (idx === -1) return false;
      db.templates.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Template not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- Contact Groups (Manage Groups) ---
dashboardRouter.get('/groups', requirePermission('manage_groups'), async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.contactGroups);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/groups', requirePermission('manage_groups'), async (req, res, next) => {
  try {
    const { name, description, contactsText } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Group name is required.' });
      return;
    }

    const parsedContacts =
      typeof contactsText === 'string'
        ? contactsText
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line, idx) => {
              const parts = line.split(',').map((p) => p.trim());
              if (parts.length >= 2) {
                return { name: parts[0], phone: parts[1] };
              }
              return { name: `Contact ${idx + 1}`, phone: parts[0] };
            })
        : [];

    const created = await updateDb((db) => {
      const group: ContactGroup = {
        id: `grp-${crypto.randomUUID().slice(0, 6)}`,
        name: name.trim(),
        description:
          typeof description === 'string' ? description.trim() : '',
        contacts: parsedContacts,
        createdAt: new Date().toISOString(),
      };
      db.contactGroups.unshift(group);
      return group;
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/groups/:id', requirePermission('manage_groups'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.contactGroups.findIndex((g) => g.id === id);
      if (idx === -1) return false;
      db.contactGroups.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Group not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- Sender IDs ---
dashboardRouter.get('/sender-ids', async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.senderIds);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/sender-ids', requirePermission('manage_dlt'), async (req, res, next) => {
  try {
    const { senderId, entityId, category, purpose } = req.body ?? {};
    if (
      typeof senderId !== 'string' ||
      senderId.trim().length < 3 ||
      senderId.trim().length > 11
    ) {
      res.status(400).json({ error: 'Sender ID must be 3 to 11 characters.' });
      return;
    }

    const created = await updateDb((db) => {
      const record: SenderIdRecord = {
        id: `sid-${crypto.randomUUID().slice(0, 6)}`,
        senderId: senderId.trim().toUpperCase(),
        entityId:
          typeof entityId === 'string' && entityId.trim()
            ? entityId.trim()
            : '1201159842310286',
        category:
          category === 'Promotional' || category === 'Service'
            ? category
            : 'Transactional',
        purpose: typeof purpose === 'string' ? purpose.trim() : 'General alerts',
        status: 'Pending',
        createdAt: new Date().toISOString(),
      };
      db.senderIds.unshift(record);
      return record;
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.patch('/sender-ids/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body ?? {};
    if (status !== 'Approved' && status !== 'Pending' && status !== 'Rejected') {
      res.status(400).json({ error: 'Invalid Sender ID status.' });
      return;
    }
    const updated = await updateDb((db) => {
      const item = db.senderIds.find((s) => s.id === id);
      if (!item) return null;
      item.status = status as SenderIdStatus;
      return item;
    });
    if (!updated) {
      res.status(404).json({ error: 'Sender ID not found.' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/sender-ids/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.senderIds.findIndex((s) => s.id === id);
      if (idx === -1) return false;
      db.senderIds.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Sender ID not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- Clicker Short Links ---
dashboardRouter.get('/clicker-links', requirePermission('clicker'), async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.clickerLinks);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/clicker-links', requirePermission('clicker'), async (req, res, next) => {
  try {
    const { title, targetUrl } = req.body ?? {};
    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof targetUrl !== 'string' ||
      !targetUrl.trim()
    ) {
      res.status(400).json({ error: 'Link title and destination URL are required.' });
      return;
    }

    const created = await updateDb((db) => {
      const slug = crypto.randomBytes(3).toString('hex');
      const link: ClickerLink = {
        id: `clk-${crypto.randomUUID().slice(0, 6)}`,
        title: title.trim(),
        shortCode: `pb.io/${slug}`,
        targetUrl: targetUrl.trim(),
        clicks: 0,
        uniqueClicks: 0,
        createdAt: new Date().toISOString(),
      };
      db.clickerLinks.unshift(link);
      return link;
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/clicker-links/:id/hit', async (req, res, next) => {
  try {
    const { id } = req.params;
    const updated = await updateDb((db) => {
      const link = db.clickerLinks.find((l) => l.id === id);
      if (!link) return null;
      link.clicks += 1;
      link.uniqueClicks += 1;
      return link;
    });
    if (!updated) {
      res.status(404).json({ error: 'Shortlink not found.' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/clicker-links/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.clickerLinks.findIndex((l) => l.id === id);
      if (idx === -1) return false;
      db.clickerLinks.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Shortlink not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- API Keys & My API Key Modal Rotation ---
dashboardRouter.get('/api-keys', requirePermission('developer_api'), async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.apiKeys);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/api-keys/rotate-primary', requirePermission('developer_api'), async (_req, res, next) => {
  try {
    const updated = await updateDb((db) => {
      const newKeyStr = `pb_live_http_${crypto.randomBytes(8).toString('hex')}`;
      const existing = db.apiKeys[0];
      if (existing) {
        existing.key = newKeyStr;
        existing.createdAt = new Date().toISOString();
        return existing;
      }
      const created: ApiKeyRecord = {
        id: 'key-01',
        label: 'Primary Account API Key',
        key: newKeyStr,
        type: 'HTTP',
        requestsCount: 0,
        lastUsedAt: null,
        createdAt: new Date().toISOString(),
      };
      db.apiKeys.unshift(created);
      return created;
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/api-keys', async (req, res, next) => {
  try {
    const { label, type } = req.body ?? {};
    if (typeof label !== 'string' || !label.trim()) {
      res.status(400).json({ error: 'API key label is required.' });
      return;
    }
    const keyType: ApiKeyRecord['type'] =
      type === 'JSON' || type === 'WordPress' ? type : 'HTTP';

    const created = await updateDb((db) => {
      const prefix =
        keyType === 'JSON'
          ? 'pb_live_json_'
          : keyType === 'WordPress'
          ? 'pb_wp_plugin_'
          : 'pb_live_http_';
      const record: ApiKeyRecord = {
        id: `key-${crypto.randomUUID().slice(0, 6)}`,
        label: label.trim(),
        key: `${prefix}${crypto.randomBytes(8).toString('hex')}`,
        type: keyType,
        requestsCount: 0,
        lastUsedAt: null,
        createdAt: new Date().toISOString(),
      };
      db.apiKeys.unshift(record);
      return record;
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/api-keys/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.apiKeys.findIndex((k) => k.id === id);
      if (idx === -1) return false;
      db.apiKeys.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'API key not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- Two-Factor Authentication (2FA OTP) ---
dashboardRouter.get('/two-factor', requirePermission('developer_api'), async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.twoFactorLogs);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/two-factor/send', async (req, res, next) => {
  try {
    const { phone, channel } = req.body ?? {};
    if (typeof phone !== 'string' || phone.trim().length < 7) {
      res.status(400).json({ error: 'Enter a valid phone number.' });
      return;
    }

    const created = await updateDb((db) => {
      const code = String(crypto.randomInt(100000, 999999));
      const record: TwoFactorLog = {
        id: `2fa-${crypto.randomUUID().slice(0, 6)}`,
        phone: phone.trim(),
        code,
        channel: channel === 'Voice' ? 'Voice' : 'SMS',
        status: 'Pending',
        createdAt: new Date().toISOString(),
      };
      db.twoFactorLogs.unshift(record);
      return record;
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/two-factor/verify', async (req, res, next) => {
  try {
    const { id, code } = req.body ?? {};
    if (typeof id !== 'string' || typeof code !== 'string') {
      res.status(400).json({ error: 'Verification ID and code are required.' });
      return;
    }

    const result = await updateDb((db) => {
      const entry = db.twoFactorLogs.find((t) => t.id === id);
      if (!entry) return { ok: false as const, error: 'OTP session not found.', status: 404 };
      if (entry.code !== code.trim()) {
        return { ok: false as const, error: 'Incorrect OTP code.', status: 400 };
      }
      entry.status = 'Verified';
      return { ok: true as const, entry };
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result.entry);
  } catch (err) {
    next(err);
  }
});

// --- WordPress Plugin Config ---
dashboardRouter.get('/wordpress-config', requirePermission('developer_api'), async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.wordpressConfig);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.put('/wordpress-config', requirePermission('developer_api'), async (req, res, next) => {
  try {
    const { siteUrl, defaultSenderId, notifyOnOrder, notifyOnSignup, otpCheckout } =
      req.body ?? {};
    if (typeof siteUrl !== 'string' || !siteUrl.trim()) {
      res.status(400).json({ error: 'WordPress site URL is required.' });
      return;
    }
    const updated = await updateDb((db) => {
      db.wordpressConfig = {
        siteUrl: siteUrl.trim(),
        defaultSenderId:
          typeof defaultSenderId === 'string' && defaultSenderId.trim()
            ? defaultSenderId.trim().toUpperCase().slice(0, 11)
            : 'FUNDBL',
        notifyOnOrder: Boolean(notifyOnOrder),
        notifyOnSignup: Boolean(notifyOnSignup),
        otpCheckout: Boolean(otpCheckout),
        updatedAt: new Date().toISOString(),
      };
      return db.wordpressConfig;
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// --- WhatsApp Business ---
dashboardRouter.get('/whatsapp-messages', requirePermission('whatsapp'), async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.whatsappMessages);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/whatsapp-messages', requirePermission('whatsapp'), async (req: AuthenticatedRequest, res, next) => {
  try {
    const { templateName, recipientPhone, category, body, status } = req.body ?? {};
    if (
      typeof templateName !== 'string' ||
      !templateName.trim() ||
      typeof recipientPhone !== 'string' ||
      !recipientPhone.trim() ||
      typeof body !== 'string' ||
      !body.trim()
    ) {
      res.status(400).json({
        error: 'Template name, recipient phone, and message body are required.',
      });
      return;
    }

    const parsedCategory: WhatsappCategory =
      category === 'Marketing' || category === 'OTP' ? category : 'Utility';
    const parsedStatus: WhatsappStatus =
      status === 'Read' || status === 'Queued' ? status : 'Delivered';

    const created = await updateDb((db) => {
      const record: WhatsappMessage = {
        id: `wa-${crypto.randomUUID().slice(0, 6)}`,
        templateName: templateName.trim().toLowerCase().replace(/\s+/g, '_'),
        recipientPhone: recipientPhone.trim(),
        category: parsedCategory,
        body: body.trim(),
        status: parsedStatus,
        sentAt: new Date().toISOString(),
        createdBy: req.authUser?.username ?? 'demo',
      };
      db.whatsappMessages.unshift(record);
      return record;
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.patch('/whatsapp-messages/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body ?? {};
    if (status !== 'Read' && status !== 'Delivered' && status !== 'Queued') {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    const updated = await updateDb((db) => {
      const item = db.whatsappMessages.find((m) => m.id === id);
      if (!item) return null;
      item.status = status;
      return item;
    });

    if (!updated) {
      res.status(404).json({ error: 'WhatsApp message not found.' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/whatsapp-messages/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.whatsappMessages.findIndex((m) => m.id === id);
      if (idx === -1) return false;
      db.whatsappMessages.splice(idx, 1);
      return true;
    });

    if (!deleted) {
      res.status(404).json({ error: 'WhatsApp message not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// --- Web & Cloud Projects ---
dashboardRouter.get('/cloud-projects', requirePermission('cloud_projects'), async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.cloudProjects);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.post('/cloud-projects', requirePermission('cloud_projects'), async (req: AuthenticatedRequest, res, next) => {
  try {
    const { name, clientName, stack, environment, progress } = req.body ?? {};
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof clientName !== 'string' ||
      !clientName.trim()
    ) {
      res.status(400).json({ error: 'Project name and client name are required.' });
      return;
    }

    const parsedEnv: ProjectEnvironment =
      environment === 'Production' || environment === 'Staging'
        ? environment
        : 'Development';
    const parsedProgress = Math.min(100, Math.max(0, Number(progress) || 15));

    const created = await updateDb((db) => {
      const record: CloudProject = {
        id: `prj-${crypto.randomUUID().slice(0, 6)}`,
        name: name.trim(),
        clientName: clientName.trim(),
        stack:
          typeof stack === 'string' && stack.trim()
            ? stack.trim()
            : 'React · Express · Cloud Run',
        environment: parsedEnv,
        progress: parsedProgress,
        updatedAt: new Date().toISOString(),
        owner: req.authUser?.username ?? 'demo',
      };
      db.cloudProjects.unshift(record);
      return record;
    });

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.patch('/cloud-projects/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { environment, progress } = req.body ?? {};

    const updated = await updateDb((db) => {
      const item = db.cloudProjects.find((p) => p.id === id);
      if (!item) return null;

      if (
        environment === 'Production' ||
        environment === 'Staging' ||
        environment === 'Development'
      ) {
        item.environment = environment;
      }
      if (progress !== undefined) {
        item.progress = Math.min(100, Math.max(0, Number(progress)));
      }
      item.updatedAt = new Date().toISOString();
      return item;
    });

    if (!updated) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.delete('/cloud-projects/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await updateDb((db) => {
      const idx = db.cloudProjects.findIndex((p) => p.id === id);
      if (idx === -1) return false;
      db.cloudProjects.splice(idx, 1);
      return true;
    });

    if (!deleted) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});
