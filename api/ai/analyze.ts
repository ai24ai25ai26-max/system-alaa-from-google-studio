import { runErpAiAnalysis } from '../../server/aiAnalyzer';

interface VercelRequestLike {
  method?: string;
  body?: unknown;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (payload: Record<string, unknown>) => void;
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'يُسمح بطلبات POST فقط' });
    return;
  }

  let parsedBody: { prompt?: unknown; context?: unknown } = {};
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as { prompt?: unknown; context?: unknown };
    } catch {
      parsedBody = {};
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as { prompt?: unknown; context?: unknown };
  }

  const result = await runErpAiAnalysis(parsedBody.prompt, parsedBody.context);
  res.status(result.status).json(result.body);
}
