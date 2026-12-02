import { Router } from 'express';
import { requireAuth, requirePermission, requireSuperAdmin } from '../auth.ts';
import { getDb, updateDb } from '../db.ts';
import type { BrandServiceItem } from '../types.ts';

export const brandRouter = Router();

brandRouter.get('/', async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.brandConfig);
  } catch (err) {
    next(err);
  }
});

brandRouter.put(
  '/',
  requireAuth,
  requirePermission('brand_settings'),
  async (req, res, next) => {
    try {
      const {
        companyName,
        subtitle,
        headline,
        services,
        clientsCount,
        projectsCount,
      } = req.body ?? {};

      if (typeof companyName !== 'string' || !companyName.trim()) {
        res.status(400).json({ error: 'Company name is required.' });
        return;
      }

      const updated = await updateDb((db) => {
        const nextServices: BrandServiceItem[] =
          Array.isArray(services) && services.length > 0
            ? services.slice(0, 4).map((s: Partial<BrandServiceItem>, idx: number) => ({
                id: typeof s.id === 'string' && s.id ? s.id : `srv-${idx + 1}`,
                label:
                  typeof s.label === 'string' && s.label.trim()
                    ? s.label.trim()
                    : `Service ${idx + 1}`,
                icon: s.icon === 'whatsapp' || s.icon === 'cloud' ? s.icon : 'sms',
              }))
            : db.brandConfig.services;

        db.brandConfig = {
          companyName: companyName.trim(),
          subtitle:
            typeof subtitle === 'string' && subtitle.trim()
              ? subtitle.trim()
              : db.brandConfig.subtitle,
          headline:
            typeof headline === 'string' && headline.trim()
              ? headline.trim()
              : db.brandConfig.headline,
          services: nextServices,
          clientsCount:
            typeof clientsCount === 'string' && clientsCount.trim()
              ? clientsCount.trim()
              : db.brandConfig.clientsCount,
          projectsCount:
            typeof projectsCount === 'string' && projectsCount.trim()
              ? projectsCount.trim()
              : db.brandConfig.projectsCount,
        };
        return db.brandConfig;
      });

      res.json(updated);
    } catch (err) {
      next(err);
    }
  }
);

brandRouter.get('/notice', async (_req, res, next) => {
  try {
    const db = await getDb();
    res.json(db.noticeBoard);
  } catch (err) {
    next(err);
  }
});

brandRouter.put('/notice', requireAuth, requireSuperAdmin, async (req, res, next) => {
  try {
    const { title, summary, importantBullets, steps, closingNote } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim() || typeof summary !== 'string' || !summary.trim()) {
      res.status(400).json({ error: 'Notice title and summary are required.' });
      return;
    }

    const updated = await updateDb((db) => {
      db.noticeBoard = {
        title: title.trim(),
        summary: summary.trim(),
        importantBullets: Array.isArray(importantBullets)
          ? importantBullets.map((b) => String(b).trim()).filter(Boolean)
          : db.noticeBoard.importantBullets,
        steps: Array.isArray(steps)
          ? steps.map((s) => String(s).trim()).filter(Boolean)
          : db.noticeBoard.steps,
        closingNote:
          typeof closingNote === 'string' && closingNote.trim()
            ? closingNote.trim()
            : db.noticeBoard.closingNote,
        updatedAt: new Date().toISOString(),
      };
      return db.noticeBoard;
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});
