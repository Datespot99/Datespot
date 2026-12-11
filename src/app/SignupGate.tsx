import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { SHEET_URL } from './slots';
import { saveMember } from './member';

type SignupGateProps = {
  onComplete: () => void;
};

const SIGNUP_STORAGE_KEY = 'ds_signup_complete_v1';
const field = 'w-full rounded-xl border border-white/10 bg-[#151922] px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-[#687386] focus:border-[#5274FF]';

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
      setError('Please enter your name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (!isAdult) {
      setError('Please confirm you are 18 or older.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const url = new URL(SHEET_URL);
      url.searchParams.set('name', cleanName);
      url.searchParams.set('phone', cleanPhone);
      await fetch(url.toString(), { method: 'GET', mode: 'no-cors', cache: 'no-store' });

      // Remember this browser, and keep the details for the payment step.
      saveMember({ name: cleanName, phone: cleanPhone });
      try { window.localStorage.setItem(SIGNUP_STORAGE_KEY, '1'); }
      catch { /* Storage may be disabled in private browsing. */ }
      onComplete();
    } catch {
      setError('Could not submit. Check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[100svh] w-full items-center justify-center bg-[#05070D] px-4 py-8 text-white">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="w-full max-w-[340px] rounded-2xl border border-white/10 bg-[#0D0D0D] p-5"
      >
        <div className="mb-4 flex items-center gap-2.5">
          <img src="/datespot-logo.webp" alt="Datespot" className="h-9 w-9 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="text-base font-black leading-none tracking-tight">Datespot</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-[#8FA7FF]">Bengaluru · 18+</p>
          </div>
        </div>

        <h1 className="text-xl font-black leading-tight tracking-tight">Join Datespot</h1>
        <p className="mb-4 mt-1 text-xs text-[#9AA4B8]">Enter your details to continue.</p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="signup-name" className="sr-only">Your name</label>
            <input id="signup-name" type="text" autoComplete="name" required minLength={2} maxLength={120}
              value={name} onChange={e => setName(e.target.value)} placeholder="Your name" className={field} />
          </div>

          <div>
            <label htmlFor="signup-phone" className="sr-only">Mobile number</label>
            <div className="flex overflow-hidden rounded-xl border border-white/10 bg-[#151922] transition focus-within:border-[#5274FF]">
              <span className="flex items-center border-r border-white/10 px-3 text-sm font-bold text-[#9AA4B8]">+91</span>
              <input id="signup-phone" type="tel" autoComplete="tel-national" inputMode="numeric" required maxLength={10}
                value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="Mobile number"
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-[#687386]" />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#AAB3C4]">
            <input type="checkbox" required checked={isAdult} onChange={e => setIsAdult(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[#1944F1]" />
            I am 18 years or older
          </label>

          {error && <p role="alert" className="text-xs font-semibold text-red-400">{error}</p>}

          <button type="submit" disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1944F1] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#2852FF] active:scale-[.99] disabled:cursor-wait disabled:opacity-70">
            {isSubmitting ? (<><Loader2 className="h-4 w-4 animate-spin" /> Please wait...</>) : (<>Continue <ArrowRight className="h-4 w-4" /></>)}
          </button>
        </form>

        <p className="mt-3 text-center text-[10px] text-[#697386]">
          By continuing you agree to our <a href="/terms/" className="underline">Terms</a> and <a href="/privacy/" className="underline">Privacy Policy</a>.
        </p>
      </motion.section>
    </main>
  );
}
