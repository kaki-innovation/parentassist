import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { registerMealSuggestionsRoute } from './routes/ai/meal-suggestions.js';
import { registerDayFlowRoute } from './routes/ai/day-flow.js';
import { registerVoiceRoute } from './routes/ai/voice.js';
import { registerRecipeSummaryRoute } from './routes/ai/recipe-summary.js';
import { registerFestivalPlanRoute } from './routes/ai/festival-plan.js';
import { registerKidsActivitiesRoute } from './routes/ai/kids-activities.js';
import { registerUserProfileRoute } from './routes/user/profile.js';

const app = Fastify({
  logger: {
    level: process.env['NODE_ENV'] === 'production' ? 'warn' : 'info',
  },
  // AI routes can take up to 45s — keep connections alive long enough
  connectionTimeout: 65_000,
  keepAliveTimeout: 65_000,
});

async function main() {
  await app.register(helmet);
  await app.register(cors, {
    origin: process.env['ALLOWED_ORIGINS']?.split(',') ?? ['http://localhost:8081'],
  });
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // Health check — Railway uses this
  app.get('/health', async () => ({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  }));

  // AI routes
  await registerMealSuggestionsRoute(app);
  await registerDayFlowRoute(app);
  await registerVoiceRoute(app);
  await registerRecipeSummaryRoute(app);
  await registerFestivalPlanRoute(app);
  await registerKidsActivitiesRoute(app);
  await registerUserProfileRoute(app);

  const port = Number(process.env['PORT'] ?? 3001);
  const host = process.env['HOST'] ?? '0.0.0.0';

  await app.listen({ port, host });
  console.log(`ParentAssist API running on http://${host}:${port}`);
}

main().catch((err) => {
  console.error('Failed to start API:', err);
  process.exit(1);
});
