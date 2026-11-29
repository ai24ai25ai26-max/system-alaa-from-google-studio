import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'aladdin-smart-erp' });
  });

  app.post('/api/ai/analyze', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'MISSING_API_KEY',
        message: 'يرجى تفعيل مفتاح GEMINI_API_KEY في إعدادات الأسرار (Settings > Secrets) لتشغيل مساعد علاء الدين الذكي.',
      });
    }

    const { prompt, context } = req.body ?? {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({
        error: 'INVALID_PROMPT',
        message: 'يرجى إدخال سؤال أو طلب تحليل صالح.',
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `أنت "مساعد علاء الدين الذكي" (Aladdin AI Assistant) داخل نظام علاء الدين ERP لإدارة المبيعات والمخازن والخزينة والعملاء والموردين في مصر.
أجب دائماً باللغة العربية الفصحى المهنية الواضحة والمختصرة، واستند بدقة إلى البيانات الحية المرفقة في سياق النظام (بالجنيه المصري ج.م).
قدّم توصيات عملية قابلة للتنفيذ فوراً (مثل إعادة طلب أصناف قاربت على النفاد، متابعة تحصيل مديونيات متأخرة، أو تحسين هامش الربح). لا تخترع أرقاماً غير موجودة في السياق.`;

      const contents = `بيانات النظام الحالية (JSON):
${JSON.stringify(context ?? {}, null, 2)}

استفسار المستخدم:
${prompt}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
        },
      });

      return res.json({
        reply: response.text ?? 'لم أتمكن من صياغة رد واضح، يرجى إعادة المحاولة.',
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'خطأ غير متوقع أثناء الاتصال بخدمة الذكاء الاصطناعي';
      const statusCode =
        errMsg.includes('PERMISSION_DENIED') || errMsg.includes('403')
          ? 403
          : errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')
          ? 429
          : errMsg.includes('API_KEY_INVALID') || errMsg.includes('400')
          ? 400
          : 500;

      return res.status(statusCode).json({
        error: 'GEMINI_API_ERROR',
        message: errMsg,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aladdin Smart ERP server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
