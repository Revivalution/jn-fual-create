import { Router, Request, Response, NextFunction } from 'express';
import { JobNimbus } from '../libs/jobnimbus.js';

export const activity = Router();

/**
 * POST /jn/activity
 * Proxy to create an activity in JobNimbus, avoiding client-side instrumentation.
 * Body is passed as-is to JN with minor normalization.
 */
activity.post('/jn/activity', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const appToken = req.header('x-app-token');
    const jnKey = req.header('x-jn-api-key');
    const actor = req.header('x-user-email');
    if (!appToken || appToken !== process.env.APP_TOKEN) return res.status(401).json({ error: 'unauthorized' });
    if (!jnKey) return res.status(400).json({ error: 'missing JobNimbus API key' });
    if (!actor) return res.status(400).json({ error: 'missing actor email' });

    const body = req.body || {};
    // Ensure primitives only; Date objects converted to epoch seconds if present
    const normalizeDateCreated = (v: any) => {
      if (typeof v === 'number') return Math.floor(v);
      if (typeof v === 'string') return Number(v) || undefined;
      if (v && typeof v === 'object' && typeof v.seconds === 'number') return Math.floor(v.seconds);
      return undefined;
    };

    const date_created = normalizeDateCreated(body.date_created) ?? Math.floor(Date.now() / 1000);

    const payload: any = {
      note: String(body.note || ''),
      record_type: Number(body.record_type ?? 1),
      record_type_name: String(body.record_type_name || 'Note'),
      date_created,
      created_by: String(body.created_by || actor),
      created_by_name: String(body.created_by_name || ''),
      actor: String(body.actor || actor),
      actor_name: String(body.actor_name || ''),
      owner: String(body.owner || actor),
      owner_name: String(body.owner_name || ''),
      primary: body.primary,
      related: body.related
    };

    const jn = JobNimbus(jnKey, actor);
    const resp = await jn.createActivity(payload);
    return res.json(resp);
  } catch (err) {
    next(err);
  }
});


