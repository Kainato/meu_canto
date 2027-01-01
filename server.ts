import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Chave da API do Gemini não configurada. Verifique o painel Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    if (rateBuckets.size > 500) {
      for (const [k, v] of rateBuckets) {
        if (now >= v.resetAt) rateBuckets.delete(k);
      }
    }
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    next();
    return;
  }
  if (bucket.count >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Muitas solicitações em pouco tempo. Aguarde alguns instantes e tente novamente.',
    });
    return;
  }
  bucket.count += 1;
  next();
}

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const BASE64_PATTERN = /^[A-Za-z0-9+/=\s]+$/;

function sanitizeTheme(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

function resolveFriendlyGeminiError(err: unknown, fallbackMessage: string): {
  status: number;
  message: string;
} {
  const raw = err instanceof Error ? err.message : '';
  if (raw.includes('GEMINI_API_KEY') || raw.includes('Chave da API')) {
    return {
      status: 503,
      message: 'Este recurso de IA não está disponível no momento. Tente novamente mais tarde.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Limite de uso atingido temporariamente. Aguarde alguns instantes e tente novamente.',
    };
  }
  return { status: 500, message: fallbackMessage };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Cabeçalhos básicos de segurança (sem X-Frame-Options para manter compatibilidade com preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Limite compacto por padrão; apenas a rota de print permite payload maior
  const smallJson = express.json({ limit: '64kb' });
  const imageJson = express.json({ limit: '12mb' });

  // Rota server-side para sugerir 3 frases curtas usando Gemini API
  app.post('/api/suggest-quotes', checkRateLimit, smallJson, async (req, res) => {
    const theme = sanitizeTheme(req.body?.theme);
    if (!theme || theme.length < 2) {
      res.status(400).json({ error: 'Digite um tema válido antes de pedir sugestões.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Sugira exatamente 3 frases curtas e inspiradoras em português brasileiro sobre o tema: "${theme}". Cada frase deve ter no máximo 14 palavras, tom autêntico, calmo e sem clichês exagerados, ideal para aparecer em um papel de parede de computador.`,
        system_instruction:
          'Você cria frases curtas, diretas e poéticas em português do Brasil para papéis de parede minimalistas. Responda apenas no formato JSON solicitado.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              quotes: {
                type: 'array',
                items: { type: 'string' },
                description: 'Exatamente 3 frases curtas em português.',
              },
            },
            required: ['quotes'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText) as { quotes?: unknown };
      const quotes = Array.isArray(parsed.quotes)
        ? parsed.quotes
            .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
            .map((q) => q.trim().slice(0, 180))
            .slice(0, 3)
        : [];

      if (quotes.length === 0) {
        res.status(502).json({
          error: 'Não foi possível gerar frases para esse tema. Tente novamente.',
        });
        return;
      }

      res.json({ quotes });
    } catch (err) {
      console.error('[/api/suggest-quotes] error:', err);
      const friendly = resolveFriendlyGeminiError(
        err,
        'Não foi possível sugerir frases agora. Tente novamente em instantes.',
      );
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  // Rota server-side para detectar a grade de ícones do Windows a partir de um print
  app.post('/api/calibrate-grid', checkRateLimit, imageJson, async (req, res) => {
    const imageBase64 =
      typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
    const mimeType = ALLOWED_IMAGE_MIME_TYPES.has(rawMime) ? rawMime : null;
    const rawWidth = Number(req.body?.width);
    const rawHeight = Number(req.body?.height);
    const imageWidth =
      Number.isFinite(rawWidth) && rawWidth >= 100 && rawWidth <= 10000
        ? Math.round(rawWidth)
        : 1920;
    const imageHeight =
      Number.isFinite(rawHeight) && rawHeight >= 100 && rawHeight <= 10000
        ? Math.round(rawHeight)
        : 1080;

    if (!imageBase64 || !mimeType) {
      res.status(400).json({
        error: 'Envie um print válido em PNG, JPG ou WebP antes de calibrar.',
      });
      return;
    }

    if (imageBase64.length > 10_000_000 || !BASE64_PATTERN.test(imageBase64)) {
      res.status(400).json({
        error: 'O arquivo enviado é inválido ou grande demais. Tente uma imagem menor.',
      });
      return;
    }

    try {
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: 'text',
            text: `Analise este print de área de trabalho do Windows (${imageWidth}x${imageHeight} pixels) e identifique as posições dos ícones alinhados à grade (começando no canto superior esquerdo). Calcule e retorne em pixels reais dessa imagem:
- cellWidth: largura de uma célula da grade (distância horizontal entre o centro de dois ícones vizinhos em colunas adjacentes; tipicamente entre 65 e 210 px).
- cellHeight: altura de uma célula da grade (distância vertical entre o centro de dois ícones vizinhos em linhas adjacentes; tipicamente entre 70 e 230 px).
- marginX: coordenada X em pixels da borda esquerda da primeira coluna de ícones (tipicamente entre 0 e 80 px).
- marginY: coordenada Y em pixels da borda superior da primeira linha de ícones (tipicamente entre 0 e 80 px).
- notes: uma frase curta em português explicando quantos ícones você usou como referência.`,
          },
        ],
        system_instruction:
          'Você é um especialista em calibração geométrica de interfaces Windows. Responda apenas no formato JSON solicitado com números inteiros realistas em pixels.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              cellWidth: { type: 'integer', description: 'Largura da célula em pixels.' },
              cellHeight: { type: 'integer', description: 'Altura da célula em pixels.' },
              marginX: { type: 'integer', description: 'Margem esquerda inicial em pixels.' },
              marginY: { type: 'integer', description: 'Margem superior inicial em pixels.' },
              notes: { type: 'string', description: 'Observação curta em português.' },
            },
            required: ['cellWidth', 'cellHeight', 'marginX', 'marginY'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const cellWidth = Math.round(Number(parsed.cellWidth));
      const cellHeight = Math.round(Number(parsed.cellHeight));
      const marginX = Math.round(Number(parsed.marginX));
      const marginY = Math.round(Number(parsed.marginY));
      const notes = typeof parsed.notes === 'string' ? parsed.notes.trim().slice(0, 240) : '';

      if (
        !Number.isFinite(cellWidth) ||
        !Number.isFinite(cellHeight) ||
        !Number.isFinite(marginX) ||
        !Number.isFinite(marginY) ||
        cellWidth < 30 ||
        cellHeight < 30
      ) {
        res.status(502).json({
          error:
            'Não foi possível identificar medidas confiáveis nesse print. Tente um print com mais ícones ou ajuste manualmente.',
        });
        return;
      }

      res.json({
        cellWidth: Math.max(40, Math.min(400, cellWidth)),
        cellHeight: Math.max(40, Math.min(400, cellHeight)),
        marginX: Math.max(0, Math.min(240, marginX)),
        marginY: Math.max(0, Math.min(240, marginY)),
        notes,
      });
    } catch (err) {
      console.error('[/api/calibrate-grid] error:', err);
      const friendly = resolveFriendlyGeminiError(
        err,
        'Não foi possível analisar o print agora. Você pode ajustar as linhas manualmente.',
      );
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  // Tratamento seguro para erros de payload inválido ou excessivo
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err && typeof err === 'object' && 'type' in err) {
        const typedErr = err as { type?: string };
        if (typedErr.type === 'entity.too.large') {
          res.status(413).json({ error: 'Arquivo ou conteúdo grande demais para envio.' });
          return;
        }
        if (typedErr.type === 'entity.parse.failed') {
          res.status(400).json({ error: 'Requisição inválida.' });
          return;
        }
      }
      next(err);
    },
  );

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meu Canto rodando em http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Falha ao iniciar servidor:', err);
  process.exit(1);
});
