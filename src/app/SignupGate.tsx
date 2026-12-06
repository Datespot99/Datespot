import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { SHEET_URL } from './slots';

type SignupGateProps = {
  onComplete: () => void;
};

const SIGNUP_STORAGE_KEY = 'ds_signup_complete_v1';

export default function SignupGate({ onComplete }: SignupGateProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const cleanPhone = phone.replace(/\D/g, '');

    if (cleanName.length < 2 || cleanName.length > 120) {
      setError('Please enter your name (2–120 characters).');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!isAdult) {
      setError('You must confirm that you are 18 or older to continue.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const url = new URL(SHEET_URL);
      url.searchParams.set('name', cleanName);
      url.searchParams.set('phone', cleanPhone);
      await fetch(url.toString(), {
        method: 'GET',
        mode: 'no-cors',
        cache: 'no-store',
      });

      // Remember this browser after the lead request has been sent.
      // The page can still continue if browser storage is unavailable.
      try {
        window.localStorage.setItem(SIGNUP_STORAGE_KEY, '1');
      } catch {
        // Storage may be disabled in private browsing.
      }
      onComplete();
    } catch {
      setError('Could not submit your details. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#05070D] px-4 py-10 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 12%, rgba(25,68,241,.25), transparent 38%), radial-gradient(circle at 85% 85%, rgba(25,68,241,.12), transparent 32%)',
        }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,.18) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }} />

      <motion.section
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-[440px] overflow-hidden rounded-[28px] border border-white/10 bg-[#0D0D0D] p-6 shadow-[0_24px_90px_rgba(0,0,0,.55)] sm:p-8"
      >
        <div className="mb-7 flex items-center gap-3">
          <img src="/datespot-logo.webp" alt="Datespot" className="h-12 w-12 rounded-xl object-cover" />
          <div>
            <p className="text-lg font-black tracking-tight text-white">Datespot</p>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#8FA7FF]">Bengaluru · 18+ community</p>
          </div>
        </div>

        <div className="mb-6">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#1944F1]/40 bg-[#1944F1]/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#9DB2FF]">
            <ShieldCheck className="h-3.5 w-3.5" /> Quick signup
          </span>
          <h1 className="text-[30px] font-black leading-[1.12] tracking-tight text-white sm:text-[34px]">
            Before you explore, let’s get you started.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#9AA4B8]">
            Enter your details once. Your Datespot website will open right after you submit.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="signup-name" className="mb-1.5 block text-xs font-bold text-[#D7DDED]">
              Your name
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder="Enter your full name"
              className="w-full rounded-xl border border-white/10 bg-[#151922] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-[#687386] focus:border-[#5274FF] focus:ring-2 focus:ring-[#1944F1]/20"
            />
          </div>

          <div>
            <label htmlFor="signup-phone" className="mb-1.5 block text-xs font-bold text-[#D7DDED]">
              Mobile number
            </label>
            <div className="flex overflow-hidden rounded-xl border border-white/10 bg-[#151922] transition focus-within:border-[#5274FF] focus-within:ring-2 focus-within:ring-[#1944F1]/20">
              <span className="flex items-center border-r border-white/10 px-3 text-sm font-bold text-[#9AA4B8]">+91</span>
              <input
                id="signup-phone"
                type="tel"
                autoComplete="tel-national"
                inputMode="numeric"
                required
                maxLength={10}
                value={phone}
                onChange={event => setPhone(event.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number"
                className="min-w-0 flex-1 bg-transparent px-3 py-3.5 text-sm text-white outline-none placeholder:text-[#687386]"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <input
              type="checkbox"
              required
              checked={isAdult}
              onChange={event => setIsAdult(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#1944F1]"
            />
            <span className="text-xs leading-relaxed text-[#AAB3C4]">
              I confirm that I am 18 years or older.
            </span>
          </label>

          {error && <p role="alert" className="text-xs font-semibold text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1944F1] px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_8px_25px_rgba(25,68,241,.3)] transition hover:bg-[#2852FF] active:scale-[.99] disabled:cursor-wait disabled:opacity-70"
          >
            {isSubmitting ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</>
            ) : (
              <>Continue to Datespot <ArrowRight className="h-4 w-4" /></>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-[10px] leading-relaxed text-[#697386]">
          Your details are used to manage your Datespot registration. This community is for adults only.
        </p>
      </motion.section>
    </main>
  );
}
