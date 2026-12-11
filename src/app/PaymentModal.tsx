import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, CheckCircle, CreditCard, Copy, ExternalLink, Loader2, Send, Upload, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import { SHEET_URL, UploadRejectedError, useSlots, waitForScreenshotReceipt } from './slots';
import { PLAN_BY_ID, formatINR, type PlanId } from './plans';
import { loadMember, type Member } from './member';

const B1 = '#1944F1';
const UPI_ID = 'BHARATPE2R0S0C1D6V46619@unitype';
const MAX_UPLOAD_BYTES = 1_400_000; // keeps the base64 payload under the Apps Script limit

type Step = 'pay' | 'details' | 'saving' | 'success';

/** Decodes an image file. Falls back to an <img> element where createImageBitmap is missing. */
async function loadImage(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file);
    return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/** Shrinks any phone screenshot to a JPEG small enough for the backend. */
async function toJpegBase64(file: File): Promise<string> {
  const image = await loadImage(file);
  try {
    let maxSide = 1400;
    let quality = 0.8;
    for (let attempt = 0; attempt < 6; attempt++) {
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not process this image.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image.source, 0, 0, canvas.width, canvas.height);
      const blob: Blob | null = await new Promise(res => canvas.toBlob(res, 'image/jpeg', quality));
      if (blob && blob.size <= MAX_UPLOAD_BYTES) {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let binary = '';
        for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return btoa(binary);
      }
      maxSide = Math.round(maxSide * 0.8);
      quality = Math.max(0.5, quality - 0.08);
    }
    throw new Error('Image is too large. Please choose a smaller screenshot.');
  } finally {
    image.close();
  }
}

export default function PaymentModal({ planId, onClose }: { planId: PlanId; onClose: () => void }) {
  const plan = PLAN_BY_ID[planId];
  const { slots, setConfirmedSlots, refresh } = useSlots();
  const upiUrl = `upi://pay?pa=${UPI_ID}&pn=Datespot&am=${plan.amount}&cu=INR&tn=${encodeURIComponent('Datespot ' + plan.name)}`;

  const [step, setStep] = useState<Step>('pay');
  const [tab, setTab] = useState<'qr' | 'upi'>('qr');
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [remaining, setRemaining] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(true);
  const fileRef = useRef<File | null>(null);
  const uploadId = useRef(crypto.randomUUID());

  // Refresh the live count when the popup opens so a sold-out plan is caught before payment.
  useEffect(() => { void refresh(); }, [refresh]);

  /** Sends the screenshot together with the sign-up details. */
  const upload = async (file: File, member: Member) => {
    setError('');
    setStep('saving');
    try {
      const image = await toJpegBase64(file);
      const body = JSON.stringify({
        action: 'screenshot', uploadId: uploadId.current, plan: plan.id,
        name: member.name, phone: member.phone, mimeType: 'image/jpeg', image,
      });
      // Apps Script web apps do not answer CORS preflights, so send a simple text/plain POST.
      // The request is fire-and-forget; one retry covers a brief network drop.
      const send = () => fetch(SHEET_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body });
      try { await send(); } catch { await sleep(1200); await send(); }

      const fresh = await waitForScreenshotReceipt(uploadId.current);
      if (fresh) {
        setConfirmedSlots(fresh);
        setRemaining(fresh[plan.id]);
        setConfirmed(true);
      } else {
        setConfirmed(false);
        void refresh();
      }
      setStep('success');
      window.setTimeout(() => window.location.assign(plan.telegramLink), 2200);
    } catch (err) {
      const rejected = err instanceof UploadRejectedError;
      setError(rejected
        ? `${err.message}. If you already paid, message us on Telegram and we will sort it out.`
        : err instanceof TypeError
          ? 'No internet connection. Please check your network and try again.'
          : err instanceof Error ? err.message : 'Upload failed. Please try again.');
      setStep(fileRef.current && !rejected && !loadMember() ? 'details' : 'pay');
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose an image screenshot.'); return; }
    fileRef.current = file;
    const member = loadMember();
    // Normal case: the name and number from sign-up are used, so nothing more is asked.
    if (member) void upload(file, member);
    else setStep('details');
  };

  const handleDetails = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanName.length < 2) { setError('Enter your name.'); return; }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) { setError('Enter a valid 10-digit mobile number.'); return; }
    if (fileRef.current) void upload(fileRef.current, { name: cleanName, phone: cleanPhone });
  };

  const soldOut = slots[plan.id] <= 0;
  const busy = step === 'saving' || step === 'success';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-lg">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0"
        onClick={busy ? undefined : onClose} />
      <motion.div role="dialog" aria-modal="true" aria-label={`Join Datespot ${plan.name} plan`}
        initial={{ scale: 0.95, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', damping: 26, stiffness: 320 }}
        className="relative max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {!busy && (
          <button onClick={onClose} aria-label="Close" className="absolute right-2.5 top-2.5 z-20 rounded-full p-2 hover:bg-gray-100">
            <X className="h-4 w-4 text-gray-400" />
          </button>
        )}

        <div className="flex items-center gap-2.5 px-4 pb-2 pt-3.5">
          <img src="/datespot-logo.webp" alt="Datespot logo" className="h-8 w-8 shrink-0 rounded-lg object-cover" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold leading-none text-gray-900">{plan.name} plan</div>
            <div className="mt-1 text-[10.5px] font-medium text-gray-400">{plan.duration} access</div>
          </div>
          <div className="mr-7 shrink-0 text-right">
            <div className="text-2xl font-extrabold leading-none" style={{ color: B1 }}>{formatINR(plan.amount)}</div>
            {plan.original && <div className="mt-0.5 text-[11px] font-semibold text-gray-400 line-through">{formatINR(plan.original)}</div>}
          </div>
        </div>

        <div className="px-4 pb-4">
          {step === 'pay' && (soldOut ? (
            <div className="py-8 text-center">
              <p className="font-bold text-gray-900">{plan.name} is sold out for this month</p>
              <p className="mt-1 text-xs text-gray-500">Slots refresh at the start of every month. Please pick another plan.</p>
              <button onClick={onClose} className="mt-4 rounded-xl px-5 py-2.5 text-sm font-bold text-white" style={{ background: B1 }}>Back to plans</button>
            </div>
          ) : (
            <>
              <div className="mb-2 flex rounded-xl p-1" style={{ background: '#F1F4FA' }}>
                {(['qr', 'upi'] as const).map(t => (
                  <button key={t} onClick={() => setTab(t)} className="flex-1 rounded-lg py-1.5 text-xs font-bold transition-all"
                    style={tab === t ? { background: B1, color: '#FFFFFF' } : { color: '#64748B' }}>
                    {t === 'qr' ? 'Scan QR' : 'UPI ID'}
                  </button>
                ))}
              </div>
              <AnimatePresence mode="wait">
                {tab === 'qr' ? (
                  <motion.div key="qr" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <div className="mb-1 flex items-center justify-center rounded-xl p-3" style={{ background: '#F8FAFC' }}>
                      <QRCodeSVG value={upiUrl} size={148} level="H" />
                    </div>
                    <p className="mb-2 flex items-center justify-center gap-1.5 text-center text-[11px] font-medium text-slate-600">
                      <CreditCard className="h-3 w-3" style={{ color: B1 }} /> Scan with any UPI app. {formatINR(plan.amount)} is pre-filled.
                    </p>
                  </motion.div>
                ) : (
                  <motion.div key="upi" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mb-3">
                    <div className="rounded-2xl p-4" style={{ background: '#F8FAFC' }}>
                      <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">UPI ID</p>
                      <p className="mb-4 break-all font-mono text-sm font-bold text-gray-800">{UPI_ID}</p>
                      <div className="flex gap-2">
                        <button onClick={() => { void navigator.clipboard.writeText(UPI_ID); toast.success('Copied!'); }}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white py-3 text-sm font-bold active:scale-95"
                          style={{ border: `1.5px solid ${B1}`, color: B1 }}><Copy className="h-3.5 w-3.5" /> Copy</button>
                        <a href={upiUrl} onClick={() => toast.success('Opening UPI app...')}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-bold text-white active:scale-95"
                          style={{ background: B1 }}><ExternalLink className="h-3.5 w-3.5" /> Pay {formatINR(plan.amount)}</a>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="pt-2" style={{ borderTop: `1px solid ${B1}12` }}>
                <p className="mb-2 text-center text-[11px] font-medium text-slate-600">
                  After paying, upload your payment screenshot to get your Telegram link.
                </p>
                {error && <p role="alert" className="mb-2 text-center text-xs font-semibold text-red-600">{error}</p>}
                <input type="file" id="ss-upload" className="hidden" accept="image/*" onChange={handleFile} />
                <label htmlFor="ss-upload" className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white active:scale-95"
                  style={{ background: B1 }}><Upload className="h-4 w-4" /> Upload Payment Screenshot</label>
              </div>
            </>
          ))}

          {step === 'details' && (
            <form className="space-y-3 py-3" onSubmit={handleDetails}>
              <div className="text-center">
                <h2 className="text-base font-extrabold text-gray-900">Confirm your details</h2>
                <p className="mt-1 text-xs text-gray-500">We couldn&apos;t find your sign-up details on this device.</p>
              </div>
              <input aria-label="Your name" type="text" autoComplete="name" required maxLength={80} value={name}
                onChange={e => setName(e.target.value)} placeholder="Your name"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500" />
              <div className="flex items-center overflow-hidden rounded-xl border border-gray-300 focus-within:border-blue-500">
                <span className="border-r border-gray-200 bg-gray-50 px-3 py-3 text-sm font-bold text-gray-600">+91</span>
                <input aria-label="Mobile number" type="tel" inputMode="numeric" autoComplete="tel-national" required maxLength={10} value={phone}
                  onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="Mobile number"
                  className="min-w-0 flex-1 px-3 py-3 text-sm text-gray-900 outline-none" />
              </div>
              {error && <p role="alert" className="text-xs font-semibold text-red-600">{error}</p>}
              <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white" style={{ background: B1 }}>
                Submit <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {step === 'saving' && (
            <div className="py-8 text-center" role="status">
              <Loader2 className="mx-auto mb-3 h-9 w-9 animate-spin" style={{ color: B1 }} />
              <p className="font-bold text-gray-900">Uploading your screenshot...</p>
              <p className="mt-1 text-xs text-gray-500">This can take a few seconds. Please don&apos;t close this page.</p>
            </div>
          )}

          {step === 'success' && (
            <div className="py-6 text-center" role="status">
              <CheckCircle className="mx-auto mb-3 h-10 w-10" style={{ color: B1 }} />
              <p className="font-bold text-gray-900">Screenshot received. Welcome to Datespot!</p>
              {confirmed && remaining !== null && (
                <p className="mx-auto mt-3 w-fit rounded-xl px-3 py-1.5 text-xs font-bold" style={{ background: '#EEF2FF', color: B1 }}>
                  {plan.name} slots left this month: {remaining} / {plan.monthlySlots}
                </p>
              )}
              <p className="mb-4 mt-3 text-xs text-gray-500">Opening Telegram... if it doesn&apos;t open, use the button below.</p>
              <a href={plan.telegramLink} className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white" style={{ background: B1 }}>
                <Send className="h-4 w-4" /> Open {plan.name} Telegram Group <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

const sleep = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));
