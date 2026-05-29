import type { FastifyRequest, FastifyReply } from 'fastify';
import { supabaseAdmin } from '../services/supabase.js';

// Augment FastifyRequest so downstream handlers can read userId and subscription state
declare module 'fastify' {
  interface FastifyRequest {
    userId: string;
    subscriptionCallsUsed: number;
  }
}

export async function verifyAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const authHeader = request.headers['authorization'];
  if (!authHeader?.startsWith('Bearer ')) {
    await reply.code(401).send({
      success: false,
      error: 'unauthorized',
      message: 'Missing or malformed Authorization header',
      requestId: crypto.randomUUID(),
    });
    return;
  }

  const token = authHeader.slice(7);
  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data.user) {
    await reply.code(401).send({
      success: false,
      error: 'unauthorized',
      message: 'Invalid or expired token',
      requestId: crypto.randomUUID(),
    });
    return;
  }

  request.userId = data.user.id;
  request.subscriptionCallsUsed = 0; // default; subscriptionGate overwrites this
}
