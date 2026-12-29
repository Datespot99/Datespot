const $ = (s) => document.querySelector(s),
  box = $('#box'),
  reviews = [
    {
      name: 'Aditya P.',
      area: 'Whitefield',
      text: "Was skeptical at first but it's 100% worth it. The voice call feature is a great way to vibe before meeting.",
      pic: 'assets/reviewer-0.webp',
    },
    {
      name: 'Vikram Shetty.',
      area: 'Indiranagar',
      text: 'Finally ondhu genuine group sikthu. Admin is very responsive and the crowd is small. Genuinely recommend for everyone.',
      pic: 'assets/reviewer-1.webp',
    },
    {
      name: 'Rahul M.',
      area: 'Koramangala',
      text: 'Way better than any dating app I have tried. Met two amazing women so far, both are beautiful and very good at their job.',
      pic: 'assets/reviewer-2.webp',
    },
    {
      name: 'Karan D.',
      area: 'HSR Layout',
      text: "Using datespot since 2 years, It really got better over time but admins should consider discounts for repeated members. If it's one time its fine it's hard for me when i am taking repeatedly",
      pic: 'assets/reviewer-3.webp',
    },
    {
      name: 'Rohan Gowda.',
      area: 'JP Nagar',
      text: 'Super fast edira but innu improve madkobodu, two times late agi service delevery madidira pls improve it except this group is Super recommend bro.',
      pic: 'assets/reviewer-4.webp',
    },
    {
      name: 'Suresh Naik.',
      area: 'Marathahalli',
      text: 'Fully satisfied please add more girls frequently. Fresh faces kanisthidre interest channagiruthe. Thanks',
      pic: 'assets/reviewer-5.webp',
    },
  ];
let pos = 0,
  paused = false,
  timer,
  deadline;
function theme() {
  const dark = document.body.classList.toggle('dark');
  $('.toggle').setAttribute('aria-checked', dark);
  try {
    localStorage.setItem('datespot-theme', dark ? 'dark' : 'light');
  } catch {}
}
function cycle(n) {
  pos = (pos + n + reviews.length) % reviews.length;
  let r = reviews[pos];
  $('#idx').textContent = String(pos + 1).padStart(2, '0') + ' / 06';
  $('#person').innerHTML =
    (r.pic
      ? '<img class="avatar" src="' + r.pic + '" alt="">'
      : '<span class="avatar circle">' +
        r.name
          .split(' ')
          .map((x) => x[0])
          .join('') +
        '</span>') +
    '<div><b>' +
    r.name +
    '</b><div class="small">' +
    r.area +
    '</div></div>';
  $('#quote').textContent = '“' + r.text + '”';
  clearTimeout(timer);
  if (!paused) timer = setTimeout(() => cycle(1), 5000);
}
function pause() {
  paused = !paused;
  $('#play').innerHTML = paused
    ? '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/></svg>'
    : '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15" viewBox="0 0 24 24"><rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/></svg>';
  $('#play').setAttribute('aria-label', paused ? 'Play reviews' : 'Pause reviews');
  cycle(0);
}
cycle(0);
document.querySelectorAll('.wave').forEach((w) => {
  for (let i = 0; i < 58; i++) {
    let e = document.createElement('i');
    e.style.height = 4 + Math.abs(Math.sin(i * 0.56) * Math.cos(i * 0.19)) * 21 + 'px';
    w.appendChild(e);
  }
});
function voice(b) {
  let a = b.querySelector('audio');
  document.querySelectorAll('audio').forEach((x) => {
    if (x != a) x.pause();
  });
  a.onpause = () =>
    (b.querySelector('.circle').innerHTML =
      '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/></svg>');
  a.onplay = () =>
    (b.querySelector('.circle').innerHTML =
      '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15" viewBox="0 0 24 24"><rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/></svg>');
  a.paused ? a.play() : a.pause();
}
document.querySelectorAll('details').forEach(
  (d) =>
    (d.ontoggle = () => {
      if (!d.open) d.querySelector('audio')?.pause();
    }),
);
function show(title, html, cl = '') {
  box.className = cl;
  $('#heading').textContent = title;
  $('#content').innerHTML = html;
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
box.onclick = (e) => {
  if (e.target === box && !saving) box.close();
};
box.oncancel = (e) => {
  if (saving) e.preventDefault();
};
box.onclose = () => {
  clearInterval(countdown);
  clearInterval(deadline);
  clearTimeout(progress);
};
function expand(b) {
  let img = b.querySelector('img');
  show(
    img.alt,
    '<img class="large" alt="" src="' +
      img.src +
      '">' +
      (b.closest('.receipts') ? '<p class="small">Previous entry fee · ₹999</p>' : ''),
    b.closest('.receipts') ? 'receipt-view' : '',
  );
}
function menu() {
  show(
    'Datespot',
    ['home', 'inside', 'payments', 'reviews', 'faq']
      .map(
        (x, i) =>
          '<a onclick="box.close()" href="#' +
          x +
          '">' +
          ['Group screenshots', 'Inside Datespot', 'Previously joined', 'Member reviews', 'FAQs'][i] +
          '</a>',
      )
      .join('') +
      '<button class="cta" style="margin-top:18px" onclick="checkout()">Join for ₹599 →</button>',
  );
}
let sessionEnds, progress;
function checkout() {
  clearTimeout(progress);
  clearInterval(deadline);
  show(
    'Entry fee',
    '<div class="space"><span class="price">₹599</span><span class="pill"><svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="19" height="19" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> <span id="clock">05:00</span></span></div><div class="center"><div class="qrbox"><img class="qr" src="assets/upi.png?v=sharmila-20261229" alt="Scan with a UPI app to pay ₹599"><img class="mascot" src="assets/logo.webp" alt=""></div><p class="centre-note">Sharmila B</p><a class="paylink" href="upi://pay?pa=BHARATPE2E0K0C1V8V70341@unitype&pn=Sharmila%20B&am=599.00&cu=INR&tn=Datespot%20One%20Year%20Membership"><b>Pay with UPI</b> <svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" viewBox="0 0 24 24"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg></a><div class="upi"><span class="brandstrip"><img src="assets/upi-apps.webp" alt="Paytm, Google Pay, PhonePe"></span><small>All UPI apps accepted</small></div></div><label class="outline"><svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="19" height="19" viewBox="0 0 24 24"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg> Upload screenshot<input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload payment screenshot" onchange="upload(this)"></label><div id="err" class="small center" role="status"></div>',
    'pay',
  );
  sessionEnds = Date.now() + 300000;
  deadline = setInterval(() => {
    if (!$('#clock')) {
      clearInterval(deadline);
      return;
    }
    const t = Math.ceil((sessionEnds - Date.now()) / 1000);
    if (t <= 0) {
      clearInterval(deadline);
      show(
        'Session expired',
        '<p class="next">Already paid? Contact an admin before making another payment.</p><button class="outline" onclick="contact()">Contact admin</button><button class="cta" onclick="checkout()">Restart checkout</button>',
        'pay',
      );
      return;
    }
    $('#clock').textContent = '0' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  }, 500);
}
function checking() {
  clearInterval(deadline);
  show(
    'Payment screenshot',
    '<div class="round"><svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="25" height="25" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg></div><div class="center"><b>Verifying screenshot…</b></div><div class="loading"></div>',
    'pay',
  );
}
async function upload(field) {
  const file = field.files[0];
  if (!file || !field.isConnected || !box.open) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 15000000 || !file.size) {
    $('#err').textContent = 'Choose a PNG, JPEG or WebP image under 15 MB.';
    field.value = '';
    return;
  }
  checking();
  const loader = box.querySelector('.loading');
  // Only validate the image locally. Admins check settlement separately.
  const objectURL = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = objectURL;
    await Promise.all([img.decode(), new Promise((resolve) => setTimeout(resolve, 2100))]);
    if (!loader.isConnected || !box.open) return;
    if (Math.min(img.naturalWidth, img.naturalHeight) < 150) throw Error('too small');
    detailsStep();
  } catch {
    if (!loader.isConnected || !box.open) return;
    show(
      'Choose another screenshot',
      '<p class="next">We couldn’t read this image. Use a full-size PNG, JPEG or WebP screenshot.</p><button class="cta" onclick="checkout()">Try again</button>' +
        helpLink,
      'pay',
    );
  } finally {
    URL.revokeObjectURL(objectURL);
  }
}

const leadURL =
    'https://script.google.com/macros/s/AKfycbw0jK19ZFHyodAQBnho4xbSX7hg2qa9MTy6n1XIM0edHc_VxX2J6eno-2COBwAmN1dccg/exec',
  inviteURL = 'https://t.me/+uuJ2KkJgBy84MWI1',
  adminURL = 'https://t.me/subhash8055g';
let countdown,
  saving = false;
const helpLink =
  '<div class="help">Having issues? <a href="' +
  adminURL +
  '" target="_blank" rel="noopener noreferrer" onclick="stopRedirect()">Message admin <svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14" viewBox="0 0 24 24"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg></a></div>';
function contact() {
  show(
    'Talk to an admin',
    '<p>Ask about membership, joining or refunds.</p><a class="cta" href="' +
      adminURL +
      '" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18" viewBox="0 0 24 24"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/></svg> Message admin</a>',
  );
}
function detailsStep() {
  show(
    'Your details',
    '<p class="next">Enter your name and mobile number for your membership request.</p><form id="joinForm" novalidate autocomplete="on"><label for="memberName">Full name</label><div class="entry"><svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg><input id="memberName" maxlength="80" placeholder="Your name" autocomplete="name" required></div><label for="mobileNumber">Mobile number</label><div class="entry"><strong>+91</strong><input id="mobileNumber" type="tel" inputmode="tel" maxlength="18" placeholder="10-digit mobile number" autocomplete="tel-national" required></div><div class="input-error" role="alert" id="errorBox"></div><button class="cta submit" type="submit">Submit &amp; continue <svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></button></form>' +
      helpLink,
    'pay details-panel',
  );
  $('#joinForm').onsubmit = saveLead;
}
async function saveLead(e) {
  e.preventDefault();
  if (saving) return;
  const name = $('#memberName').value.trim().replace(/\s+/gu, ' '),
    raw = $('#mobileNumber')
      .value.trim()
      .replace(/[\s()-]/g, ''),
    phone = raw.replace(/^(?:\+91|91|0)(?=\d{10}$)/, '');
  const err = $('#errorBox'),
    submit = $('#joinForm button');
  if (!/^[\p{L}][\p{L}\p{M} .’'\-]{1,79}$/u.test(name)) {
    err.textContent = 'Enter your name using at least two characters.';
    $('#memberName').focus();
    return;
  }
  if (!/^[6-9]\d{9}$/.test(phone)) {
    err.textContent = 'Enter a valid 10-digit Indian mobile number.';
    $('#mobileNumber').focus();
    return;
  }
  saving = true;
  err.textContent = '';
  submit.disabled = true;
  submit.textContent = 'Saving…';
  const close = box.querySelector('.top button');
  close.disabled = true;
  $('#memberName').readOnly = true;
  $('#mobileNumber').readOnly = true;
  const u = new URL(leadURL);
  u.searchParams.set('name', name);
  u.searchParams.set('phone', phone);
  u.searchParams.set('_', String(Date.now()));
  const controller = new AbortController(),
    stop = setTimeout(() => controller.abort(), 35000);
  let saved = false;
  try {
    const r = await fetch(u.toString(), {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });
    saved = r.ok && (await r.text()).trim() === 'OK';
  } catch {
  } finally {
    clearTimeout(stop);
    saving = false;
    close.disabled = false;
  }
  if (!saved) {
    err.textContent =
      'We couldn’t confirm your registration. Message an admin before trying again. You don’t need to pay again.';
    submit.disabled = false;
    submit.textContent = 'Try again';
    $('#memberName').readOnly = false;
    $('#mobileNumber').readOnly = false;
    return;
  }
  welcome(name);
}
function stopRedirect() {
  clearInterval(countdown);
  const el = $('.note');
  if (el) el.textContent = 'Use the button above to open Telegram.';
}
function welcome(name, auto = true) {
  const colours = ['#09cc88', '#fc5533', '#ffbd2a', '#29b8f2', '#a458fc', '#2361fa'];
  let pieces = '';
  for (let i = 0; i < 34; i++) {
    const x = i % 2 ? 67 + ((i * 13) % 30) : 2 + ((i * 17) % 31),
      y = 8 + ((i * 43) % 83);
    pieces +=
      '<i style="--color:' +
      colours[i % colours.length] +
      ';--delay:' +
      (i % 6) * 0.044 +
      's;--x:' +
      x +
      '%;--dx:' +
      (x - 50) * 2.9 +
      'px;--y:' +
      y +
      '%;--angle:' +
      ((i * 49) % 340) +
      'deg"></i>';
  }
  show(
    'Welcome to Datespot',
    '<div class="party"><div class="burst" aria-hidden="true">' +
      pieces +
      '</div><div class="trophy"><img src="assets/logo.webp" alt=""><span><svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span></div><h2>Congratulations!</h2><h3 id="welcomeName"></h3><p class="next">Your details are saved. Tap <b>Request to Join</b> on Telegram. An admin will confirm your payment before granting access.</p><a class="cta" rel="noreferrer" onclick="stopRedirect()" href="' +
      inviteURL +
      '"><svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="19" height="19" viewBox="0 0 24 24"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/></svg> Open Telegram <svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="17" height="17" viewBox="0 0 24 24"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg></a><div class="note"><span>Opening Telegram in <b id="seconds">5</b>s</span><button onclick="stopRedirect()">Cancel</button></div>' +
      helpLink +
      '</div>',
    'pay welcome',
  );
  $('#welcomeName').textContent = 'Welcome to Datespot, ' + name.split(' ')[0] + '!';
  if (!auto) return;
  let seconds = 5;
  countdown = setInterval(() => {
    if (!box.open || !$('#seconds')) return clearInterval(countdown);
    if (--seconds > 0) {
      $('#seconds').textContent = seconds;
      return;
    }
    stopRedirect();
    window.location.assign(inviteURL);
  }, 1000);
}

try {
  if (localStorage.getItem('datespot-theme') === 'dark') theme();
} catch {}
if (matchMedia('(prefers-reduced-motion:reduce)').matches) pause();

// Pair the headline and action in one column on large screens.
const wide = matchMedia('(min-width: 801px)');
const hero = document.querySelector('.hero');
const copy = document.createElement('div');
copy.className = 'desktop-copy';
const headingBlock = hero.querySelector('.headline');
const callToAction = hero.querySelector('.heroAction');
function arrangeHero() {
  if (wide.matches) {
    hero.insertBefore(copy, hero.querySelector('.gallery'));
    copy.append(headingBlock, callToAction);
  } else if (copy.isConnected) {
    hero.insertBefore(headingBlock, copy);
    hero.append(callToAction);
    copy.remove();
  }
}
arrangeHero();
wide.addEventListener('change', arrangeHero);
