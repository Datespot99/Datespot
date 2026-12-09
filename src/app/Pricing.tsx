import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { PLANS, formatINR, type Plan, type PlanId } from './plans';
import { useSlots } from './slots';

export type PricingTheme = { DARK: string; MUTED: string; CARD_BG: string; isDark: boolean };

const BLUE = '#1944F1';
const INK = '#0A0A0A';

// Flat, outline-only 2D cards. The recommended card flips the page colours
// (black on light theme, white on dark theme) so it stands out without shadows.
function PlanCard({ plan, theme, onChoose, index }: {
  plan: Plan; theme: PricingTheme; onChoose: (id: PlanId) => void; index: number;
}) {
  const { slots } = useSlots();
  const left = Math.min(slots[plan.id], plan.monthlySlots);
  const soldOut = left <= 0;
  const pct = Math.round((left / plan.monthlySlots) * 100);
  const hero = !!plan.recommended;
  const invert = hero;                       // recommended card uses the opposite surface
  const dark = theme.isDark;

  const surface = invert ? (dark ? '#FFFFFF' : INK) : (dark ? '#0D0D0D' : '#FFFFFF');
  const ink = invert ? (dark ? INK : '#FFFFFF') : (dark ? '#F5F3F3' : INK);
  const sub = invert ? (dark ? '#6B7280' : '#A3A3A3') : (dark ? '#8A93A8' : '#7A7A7A');
  const line = invert ? surface : (dark ? 'rgba(255,255,255,.28)' : INK);
  const track = invert ? (dark ? '#E5E7EB' : '#2A2A2A') : (dark ? '#26262B' : '#E8E8E8');

  const perLabel = plan.id === 'monthly' ? '/ month' : plan.id === 'six' ? '/ 6 months' : '/ year';
  const bullets = [
    'Telegram group link right after payment',
    `Full access for ${plan.duration}`,
    'Pay securely with any UPI app',
    `${plan.monthlySlots} slots released every month`,
  ];

  const btnBg = soldOut ? (dark ? '#26262B' : '#E8E8E8')
    : hero ? BLUE : (dark ? '#FFFFFF' : INK);
  const btnInk = soldOut ? sub : hero ? '#FFFFFF' : (dark ? INK : '#FFFFFF');

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }} transition={{ delay: index * 0.06 }}
      aria-label={`${plan.name} plan, ${formatINR(plan.amount)}`}
      className="relative flex flex-col rounded-[26px] p-5 md:rounded-[30px] md:p-7"
      style={{ background: surface, color: ink, border: `1px solid ${line}` }}>
      {hero && (
        <span className="absolute -top-3 right-5 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold text-white"
          style={{ background: BLUE }}>Recommended</span>
      )}

      <h3 className="text-lg font-extrabold md:text-xl">{plan.name}</h3>
      <p className="mt-0.5 text-sm font-medium" style={{ color: sub }}>{plan.tagline}</p>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-[40px] font-black leading-none tracking-tight md:text-[46px]">{formatINR(plan.amount)}</span>
        <span className="text-sm font-medium" style={{ color: sub }}>{perLabel}</span>
      </div>
      {plan.original && plan.savings ? (
        <div className="mt-2 flex items-center gap-2 text-[13px] font-bold">
          <span className="line-through" style={{ color: sub }}>{formatINR(plan.original)}</span>
          <span className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-white" style={{ background: BLUE }}>
            Save {formatINR(plan.savings)}
          </span>
        </div>
      ) : (
        <div className="mt-2 h-[26px]" aria-hidden="true" />
      )}

      <ul className="mt-5 flex flex-col gap-2.5">
        {bullets.map(b => (
          <li key={b} className="flex items-start gap-2.5 text-[14.5px] font-medium leading-snug">
            <span className="mt-[1px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full" style={{ background: BLUE }}>
              <Check className="h-[11px] w-[11px] text-white" strokeWidth={3.5} />
            </span>
            {b}
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-6" role="status" aria-live="polite">
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
          <span style={{ color: sub }}>Slots this month</span>
          <span>{soldOut ? 'Sold out' : `${left} of ${plan.monthlySlots} left`}</span>
        </div>
        <div className="h-[5px] w-full overflow-hidden rounded-full" style={{ background: track }}>
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: BLUE }} />
        </div>
      </div>

      <button type="button" disabled={soldOut} onClick={() => onChoose(plan.id)}
        className="mt-4 w-full rounded-full px-5 py-3.5 text-[15px] font-extrabold transition-opacity enabled:hover:opacity-90 enabled:active:scale-[.99] disabled:cursor-not-allowed md:py-4"
        style={{ background: btnBg, color: btnInk }}>
        {soldOut ? 'Sold out this month' : `Choose ${plan.name}`}
      </button>
    </motion.article>
  );
}

export default function PricingSection({ theme, onChoose, wide, sheet }: {
  theme: PricingTheme; onChoose: (id: PlanId) => void; wide?: boolean; sheet?: boolean;
}) {
  return (
    <section id="pricing" aria-labelledby="pricing-heading"
      className={`scroll-mt-6 ${wide ? (sheet ? 'px-8 pb-6 pt-4' : 'mx-auto max-w-6xl px-8 pb-16 pt-10') : 'pb-1 pt-1'}`}>
      <div className={wide ? 'mb-7 flex items-start justify-between gap-10 pr-12' : 'mb-5 pr-10'}>
        <h2 id="pricing-heading"
          className={`font-black uppercase leading-[.95] ${wide ? (sheet ? 'text-[46px]' : 'text-[64px]') : 'text-[30px]'}`}
          style={{ color: theme.DARK, letterSpacing: '-0.05em' }}>
          Simple plans.
        </h2>
        {wide && (
          <p className="max-w-sm pt-1 text-base font-medium leading-relaxed" style={{ color: theme.MUTED }}>
            Pick a plan, pay with UPI and get your Telegram link right after. Slots refresh every month.
          </p>
        )}
      </div>
      {!wide && (
        <p className="-mt-3 mb-5 text-[13px] font-medium leading-snug" style={{ color: theme.MUTED }}>
          Pick a plan, pay with UPI and get your Telegram link right after. Slots refresh every month.
        </p>
      )}
      <div className={wide ? 'grid grid-cols-3 gap-5 pt-1' : 'flex flex-col gap-5 pt-2'}>
        {PLANS.map((plan, i) => <PlanCard key={plan.id} plan={plan} theme={theme} onChoose={onChoose} index={i} />)}
      </div>
      <p className="mt-5 text-center text-xs font-medium leading-relaxed" style={{ color: theme.MUTED }}>
        Prices are in INR. Fees are non-refundable once the Telegram link is delivered. No hidden charges.{' '}
        <a href="/refund/" className="font-bold underline" style={{ color: BLUE }}>Refund policy</a>
        {' · '}
        <a href="/terms/" className="font-bold underline" style={{ color: BLUE }}>Terms</a>
      </p>
    </section>
  );
}
