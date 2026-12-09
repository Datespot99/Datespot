import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { PLANS, formatINR, type Plan, type PlanId } from './plans';
import { useSlots } from './slots';

export type PricingTheme = { DARK: string; MUTED: string; CARD_BG: string; isDark: boolean };

const BLUE = '#1944F1';
const ACCENT = '#FFD700';

function PlanCard({ plan, theme, onChoose, index, compact }: {
  plan: Plan; theme: PricingTheme; onChoose: (id: PlanId) => void; index: number; compact?: boolean;
}) {
  const { slots } = useSlots();
  const left = Math.min(slots[plan.id], plan.monthlySlots);
  const soldOut = left <= 0;
  const pct = Math.round((left / plan.monthlySlots) * 100);
  const hero = !!plan.recommended;

  const text = hero ? '#FFFFFF' : theme.DARK;
  const sub = hero ? 'rgba(255,255,255,.72)' : theme.MUTED;
  const bullets = [
    'Telegram group link right after payment',
    `Access valid for ${plan.duration}`,
    'Pay securely with any UPI app',
  ];

  if (compact) {
    const track = hero ? 'rgba(255,255,255,.22)' : theme.isDark ? 'rgba(255,255,255,.12)' : 'rgba(25,68,241,.12)';
    return (
      <motion.article
        initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
        aria-label={`${plan.name} plan, ${formatINR(plan.amount)}`}
        className="relative rounded-2xl p-4"
        style={{
          background: hero ? BLUE : theme.CARD_BG, color: text,
          border: hero ? `1px solid ${BLUE}` : `1px solid ${theme.isDark ? 'rgba(255,255,255,.14)' : 'rgba(25,68,241,.25)'}`,
          boxShadow: hero ? '0 10px 30px rgba(25,68,241,.3)' : theme.isDark ? 'none' : '0 1px 8px rgba(0,0,0,.05)',
        }}>
        {hero && (
          <span className="absolute -top-2.5 left-4 rounded-full px-2.5 py-0.5 text-[10px] font-black"
            style={{ background: ACCENT, color: '#0A0A0A' }}>Recommended</span>
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-extrabold leading-tight">{plan.name}</h3>
            <p className="mt-0.5 text-[11.5px] font-medium" style={{ color: sub }}>{plan.duration} access</p>
          </div>
          <div className="text-right">
            <div className="text-[28px] font-black leading-none tracking-tight" style={{ color: hero ? '#FFFFFF' : BLUE }}>
              {formatINR(plan.amount)}
            </div>
            {plan.original && plan.savings && (
              <div className="mt-1 flex items-center justify-end gap-1.5 text-[11px] font-bold">
                <span className="line-through" style={{ color: sub }}>{formatINR(plan.original)}</span>
                <span style={{ color: hero ? ACCENT : theme.isDark ? '#8FA8FF' : BLUE }}>₹{plan.savings} off</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-3" role="status" aria-live="polite">
          <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-bold">
            <span style={{ color: sub }}>{plan.monthlySlots} slots / month</span>
            <span style={{ color: hero ? ACCENT : BLUE }}>{soldOut ? 'Sold out' : `${left} left`}</span>
          </div>
          <div className="h-[5px] w-full overflow-hidden rounded-full" style={{ background: track }}>
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: hero ? '#FFFFFF' : BLUE }} />
          </div>
        </div>

        <button type="button" disabled={soldOut} onClick={() => onChoose(plan.id)}
          className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-extrabold transition-transform enabled:active:scale-[.98] disabled:cursor-not-allowed"
          style={soldOut
            ? { background: theme.isDark ? '#1B1B22' : '#E5E7EF', color: theme.MUTED }
            : hero ? { background: '#FFFFFF', color: BLUE } : { background: BLUE, color: '#FFFFFF' }}>
          {soldOut ? 'Sold out this month' : <>Choose {plan.name} <ArrowRight className="h-4 w-4" /></>}
        </button>
      </motion.article>
    );
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} transition={{ delay: index * 0.08 }}
      aria-label={`${plan.name} plan, ${formatINR(plan.amount)}`}
      className="relative flex flex-col rounded-[28px] px-6 pb-6 pt-7"
      style={{
        background: hero ? BLUE : theme.CARD_BG,
        color: text,
        border: hero ? `1px solid ${BLUE}` : `1px solid ${theme.isDark ? 'rgba(255,255,255,.16)' : 'rgba(25,68,241,.28)'}`,
        boxShadow: hero ? '0 18px 50px rgba(25,68,241,.35)' : theme.isDark ? 'none' : '0 1px 10px rgba(0,0,0,.05)',
      }}>
      {hero && (
        <span className="absolute -top-3 right-5 rounded-full px-3.5 py-1.5 text-[11px] font-black"
          style={{ background: ACCENT, color: '#0A0A0A' }}>Recommended</span>
      )}
      <h3 className="text-xl font-extrabold">{plan.name}</h3>
      <p className="mt-1 text-sm font-medium" style={{ color: sub }}>{plan.tagline}</p>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-[44px] font-black leading-none tracking-tight md:text-5xl" style={{ color: hero ? '#FFFFFF' : BLUE }}>
          {formatINR(plan.amount)}
        </span>
        {plan.original && (
          <span className="text-base font-bold line-through" style={{ color: sub }}>{formatINR(plan.original)}</span>
        )}
        {plan.savings && (
          <span className="self-center rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
            style={{ background: hero ? 'rgba(255,255,255,.18)' : 'rgba(25,68,241,.12)', color: hero ? '#FFFFFF' : theme.isDark ? '#8FA8FF' : BLUE }}>
            ₹{plan.savings} off
          </span>
        )}
      </div>

      <ul className="mt-5 flex flex-col gap-2.5">
        {bullets.map(b => (
          <li key={b} className="flex items-center gap-2.5 text-[15px] font-medium">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
              style={{ background: hero ? '#FFFFFF' : BLUE }}>
              <Check className="h-3 w-3" strokeWidth={3.5} style={{ color: hero ? BLUE : '#FFFFFF' }} />
            </span>
            {b}
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-6" role="status" aria-live="polite">
        <div className="mb-2 flex items-center justify-between text-[13px] font-bold">
          <span>{plan.monthlySlots} slots / month</span>
          <span style={{ color: hero ? ACCENT : BLUE }}>{soldOut ? 'Sold out' : `${left} left`}</span>
        </div>
        <div className="h-[7px] w-full overflow-hidden rounded-full"
          style={{ background: hero ? 'rgba(255,255,255,.22)' : theme.isDark ? 'rgba(255,255,255,.12)' : 'rgba(25,68,241,.12)' }}>
          <div className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, background: hero ? '#FFFFFF' : BLUE }} />
        </div>
      </div>

      <button type="button" disabled={soldOut} onClick={() => onChoose(plan.id)}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-full px-5 py-4 text-base font-extrabold transition-transform enabled:hover:scale-[1.02] enabled:active:scale-[.98] disabled:cursor-not-allowed"
        style={soldOut
          ? { background: theme.isDark ? '#1B1B22' : '#E5E7EF', color: theme.MUTED }
          : hero
            ? { background: '#FFFFFF', color: BLUE }
            : { background: BLUE, color: '#FFFFFF', boxShadow: '0 6px 20px rgba(25,68,241,.28)' }}>
        {soldOut ? 'Sold out this month' : <>Choose {plan.name} <ArrowRight className="h-4 w-4" /></>}
      </button>
    </motion.article>
  );
}

export default function PricingSection({ theme, onChoose, wide, sheet }: {
  theme: PricingTheme; onChoose: (id: PlanId) => void; wide?: boolean; sheet?: boolean;
}) {
  const compact = !wide;
  return (
    <section id="pricing" aria-labelledby="pricing-heading" className={`scroll-mt-6 ${wide ? (sheet ? 'px-8 pb-8 pt-4' : 'mx-auto max-w-6xl px-8 pb-16 pt-10') : 'pb-1 pt-1'}`}>
      <div className={wide ? 'mb-6 flex items-start justify-between gap-10 pr-12' : 'mb-4'}>
        <h2 id="pricing-heading" className={`font-black uppercase leading-[.95] ${wide ? (sheet ? 'text-[44px]' : 'text-[64px]') : 'pr-10 text-[28px]'}`}
          style={{ color: theme.DARK, letterSpacing: '-0.045em' }}>
          Simple plans.
        </h2>
        <p className={`font-medium leading-relaxed ${wide ? 'max-w-md pt-1 text-lg' : 'mt-1.5 text-[13px]'}`} style={{ color: theme.MUTED }}>
          Pay by UPI, upload your screenshot and join the Telegram group. Slots refresh monthly.
        </p>
      </div>
      <div className={wide ? 'grid grid-cols-3 gap-5' : 'flex flex-col gap-3.5 pt-1'}>
        {PLANS.map((plan, i) => <PlanCard key={plan.id} plan={plan} theme={theme} onChoose={onChoose} index={i} compact={compact} />)}
      </div>
      <p className="mt-3 text-center text-[11px] font-medium" style={{ color: theme.MUTED }}>
        Membership fees are non-refundable once the Telegram link is delivered.{' '}
        <a href="/refund/" className="font-bold underline" style={{ color: BLUE }}>Refund policy</a>
        {' · '}
        <a href="/terms/" className="font-bold underline" style={{ color: BLUE }}>Terms</a>
      </p>
    </section>
  );
}
