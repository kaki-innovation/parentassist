import type { FastifyRequest, FastifyReply } from 'fastify';
import { supabaseAdmin } from '../services/supabase.js';
import { FREE_TIER } from '@parentassist/config';

export interface FallbackSuggestion {
  name: string;
  description: string;
  timeMinutes: number;
}

interface SubscriptionRow {
  tier: string;
  status: string;
  grace_period_ends_at: string;
  daily_ai_calls_used: number;
  daily_ai_calls_reset_at: string;
}

export function createSubscriptionGate(options?: {
  fallbackSuggestions?: FallbackSuggestion[];
}) {
  return async function subscriptionGateHandler(
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> {
    // ── Dev bypass — never hit paywall during local development ──
    if (process.env['NODE_ENV'] !== 'production') return;

    const userId = request.userId;
    const now = new Date();

    const { data: sub, error } = await supabaseAdmin
      .from('subscriptions')
      .select('tier, status, grace_period_ends_at, daily_ai_calls_used, daily_ai_calls_reset_at')
      .eq('user_id', userId)
      .single<SubscriptionRow>();

    if (error || !sub) {
      // No subscription row yet — new user, allow through (trigger will create row)
      return;
    }

    // Store for route handler to use when incrementing count
    request.subscriptionCallsUsed = sub.daily_ai_calls_used;

    // Grace period (days 1–3 after signup): unlimited
    if (new Date(sub.grace_period_ends_at) > now) return;

    // Trial / Premium / Family: unlimited
    if (['trial', 'premium', 'family'].includes(sub.tier) && sub.status === 'active') return;

    // Free tier: reset daily count if window has passed
    if (new Date(sub.daily_ai_calls_reset_at) < now) {
      await supabaseAdmin
        .from('subscriptions')
        .update({
          daily_ai_calls_used: 0,
          daily_ai_calls_reset_at: nextMidnight().toISOString(),
        })
        .eq('user_id', userId);
      request.subscriptionCallsUsed = 0;
      return;
    }

    // Free tier: enforce 5/day limit
    if (sub.daily_ai_calls_used >= FREE_TIER.AI_QUERIES_PER_DAY) {
      await reply.code(402).send({
        success: false,
        error: 'free_tier_limit',
        message: 'Daily AI limit reached',
        requestId: crypto.randomUUID(),
        paywall: {
          trigger: 'daily_limit',
          callsUsed: sub.daily_ai_calls_used,
          callsLimit: FREE_TIER.AI_QUERIES_PER_DAY,
          resetsAt: sub.daily_ai_calls_reset_at,
          paywallCopy: `You've used all ${FREE_TIER.AI_QUERIES_PER_DAY} AI suggestions for today. Upgrade to Premium for unlimited ideas.`,
        },
        fallbackSuggestions: options?.fallbackSuggestions ?? [],
      });
    }
  };
}

function nextMidnight(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  return d;
}
