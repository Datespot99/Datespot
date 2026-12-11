/**
 * Datespot Deepavali registration and screenshot collection.
 * Private payment screenshots are stored in Drive and linked from column F.
 *
 * Deploy as Apps Script Web App: Execute as Me; Who has access: Anyone.
 * Run authorizeScreenshotStorage in the editor once to authorize Drive access.
 */
// Fresh Datespot Leads spreadsheet. Deploy this script as a Web App before switching the frontend.
const SPREADSHEET_ID = '15GfFqb3MHWjfiqDX9vDyJrm6wX1kqAMFkZR04WNp4iM';
const SHEET_NAME = 'Leads';
const TIME_ZONE = 'Asia/Kolkata';
const MAX_IMAGE_BYTES = 1900000;
// Monthly slot quota per plan. Counters reset automatically at the start of each
// calendar month (Asia/Kolkata) because the month is part of the storage key.
const PLAN_SLOTS = { monthly: 25, six: 50, year: 100 };
const PLAN_LABELS = { monthly: 'Monthly (Rs 199)', six: '6 Months (Rs 999)', year: 'One Year (Rs 1999)' };
const USED_PREFIX = 'ds_used_';
const RECEIPT_PREFIX = 'ds_receipt_';
const JOIN_PREFIX = 'ds_join2_';

function doGet(e) {
  const p = (e && e.parameter) || {};
  // Public, non-sensitive JSONP status for cross-origin browser requests.
  if (p.action === 'slots') return jsonp_(p.callback, { plans: allRemainingSlots_() });
  if (p.action === 'upload-status') {
    const id = String(p.id || '');
    if (!validReceiptId_(id)) return jsonp_(p.callback, { status: 'error', message: 'Invalid receipt' });
    const receipt = PropertiesService.getScriptProperties().getProperty(RECEIPT_PREFIX + id);
    const status = receipt === 'saved' ? 'saved' : (receipt && receipt.indexOf('error:') === 0 ? 'error' : 'pending');
    return jsonp_(p.callback, {
      status: status,
      plans: allRemainingSlots_(),
      ...(status === 'error' ? { message: receipt.slice(6) } : {}),
    });
  }
  const name = normalizeName_(p.name);
  const phone = String(p.phone || '').trim();
  if (!name || name.length > 120 || !/^[6-9]\d{9}$/.test(phone)) {
    return reply_('Invalid lead');
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = sheet_();
    const dateTime = Utilities.formatDate(new Date(), TIME_ZONE, 'dd-MM hh:mma');
    const row = nextLeadRow_(sheet);
    sheet.getRange(row, 1, 1, 3).setNumberFormat('@').setValues([[dateTime, safe_(name), phone]]);
    sheet.getRange(row, 1, 1, 6).setVerticalAlignment('middle');
    sheet.setRowHeight(row, 32);
    return reply_('OK');
  } finally {
    lock.releaseLock();
  }
}

function doPost(e) {
  let payload;
  try { payload = JSON.parse(e.postData.contents); }
  catch (err) { return reply_('Invalid JSON'); }
  if (payload.action !== 'screenshot') return reply_('Unknown action');

  // Accept previously open website tabs using the older upload payload.
  // New website clients provide a UUID so they can poll a receipt.
  const providedId = String(payload.uploadId || '');
  const id = validReceiptId_(providedId) ? providedId : Utilities.getUuid();
  const name = normalizeName_(payload.name);
  const phone = String(payload.phone || '').trim();
  const plan = String(payload.plan || '');
  if (!PLAN_SLOTS.hasOwnProperty(plan)) return rejectUpload_(id, 'Invalid plan');
  if (!name || !/^[6-9]\d{9}$/.test(phone)) return rejectUpload_(id, 'Invalid member');
  if (payload.mimeType !== 'image/jpeg') return rejectUpload_(id, 'Unsupported image');
  const encoded = String(payload.image || '');
  if (!encoded || encoded.length > 2600000) return rejectUpload_(id, 'Image too large');
  let bytes;
  try { bytes = Utilities.base64Decode(encoded); }
  catch (err) { return rejectUpload_(id, 'Invalid image'); }
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) return rejectUpload_(id, 'Image exceeds 1.9 MB');

  // Serialize uploads, retries and count updates across all visitors.
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const props = PropertiesService.getScriptProperties();
    const receiptKey = RECEIPT_PREFIX + id;
    if (props.getProperty(receiptKey) === 'saved') return reply_('OK');
    const sheet = sheet_();
    const month = monthKey_();
    const joinedKey = JOIN_PREFIX + plan + '_' + month + '_' + phoneHash_(phone);
    const alreadyJoined = !!props.getProperty(joinedKey);

    // Never accept a new joining once this plan's monthly quota is used up.
    if (!alreadyJoined && remainingSlots_(plan) <= 0) {
      return rejectUpload_(id, 'This plan just sold out for the month. Please contact support on Telegram.');
    }

    // A successful screenshot submission is itself a signup. Reuse the sign-up row of
    // this person only if it has no screenshot yet; otherwise add a new row so one
    // person can buy more than one plan and every payment keeps its own screenshot.
    let row = matchingRow_(sheet, name, phone);
    if (row >= 2 && sheet.getRange(row, 6).getDisplayValue() === 'View Screenshot') row = -1;
    if (row < 2) {
      row = nextLeadRow_(sheet);
      const dateTime = Utilities.formatDate(new Date(), TIME_ZONE, 'dd-MM hh:mma');
      sheet.getRange(row, 1, 1, 3).setNumberFormat('@').setValues([[dateTime, safe_(name), phone]]);
    }
    sheet.getRange(row, 1, 1, 7).setVerticalAlignment('middle');
    sheet.getRange(row, 7).setValue(PLAN_LABELS[plan]);
    const cell = sheet.getRange(row, 6);

    const timestamp = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyyMMdd_HHmmss');
    const filename = 'datespot_payment_' + plan + '_' + timestamp + '_row_' + row + '.jpg';
    const blob = Utilities.newBlob(bytes, 'image/jpeg', filename);
    const file = getProofFolder_().createFile(blob);
    const fileUrl = file.getUrl();
    setScreenshotLink_(cell, fileUrl);
    cell.setNote('Private screenshot: ' + fileUrl);
    sheet.setRowHeight(row, 32);
    SpreadsheetApp.flush();

    // Only after the screenshot is stored and linked, take one slot from THIS plan's
    // monthly quota. A repeat upload by the same phone for the same plan and month
    // does not take another slot. The count cannot go below zero.
    const updates = {};
    updates[receiptKey] = 'saved';
    if (!alreadyJoined) {
      updates[joinedKey] = '1';
      updates[usedKey_(plan)] = String(PLAN_SLOTS[plan] - Math.max(0, remainingSlots_(plan) - 1));
    }
    props.setProperties(updates, false);
    return reply_('OK');
  } catch (err) {
    console.error('Screenshot upload error: ' + err);
    // The short technical cause is stored with the receipt so the site can show it.
    return rejectUpload_(id, 'Upload failed (' + String(err && err.message || err).slice(0, 120) + ')');
  } finally { lock.releaseLock(); }
}

function validReceiptId_(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function monthKey_() {
  return Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM');
}

function usedKey_(plan) {
  return USED_PREFIX + plan + '_' + monthKey_();
}

function remainingSlots_(plan) {
  const cap = PLAN_SLOTS[plan];
  const stored = PropertiesService.getScriptProperties().getProperty(usedKey_(plan));
  // Never initialize the value on a GET: concurrent reads cannot reset a deduction.
  const used = stored === null ? 0 : Math.max(0, Math.floor(Number(stored)) || 0);
  return Math.max(0, cap - used);
}

function allRemainingSlots_() {
  return { monthly: remainingSlots_('monthly'), six: remainingSlots_('six'), year: remainingSlots_('year') };
}

function phoneHash_(phone) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, phone)
    .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}

function rejectUpload_(id, reason) {
  if (validReceiptId_(id)) {
    const key = RECEIPT_PREFIX + id;
    const props = PropertiesService.getScriptProperties();
    if (props.getProperty(key) !== 'saved') props.setProperty(key, 'error:' + reason);
  }
  return reply_(reason);
}

function jsonp_(callback, payload) {
  const name = String(callback || '');
  if (!/^[A-Za-z_$][\w$]{0,99}$/.test(name)) return reply_('Invalid callback');
  return ContentService.createTextOutput(name + '(' + JSON.stringify(payload) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function normalizeName_(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function matchingRow_(sheet, name, phone) {
  const last = sheet.getLastRow();
  if (last < 2) return -1;
  const first = Math.max(2, last - 999);
  const entries = sheet.getRange(first, 1, last - first + 1, 3).getDisplayValues();
  for (let i = entries.length - 1; i >= 0; i--) {
    if (entries[i][1] === name && entries[i][2] === phone) {
      return first + i;
    }
  }
  return -1;
}

function setScreenshotLink_(cell, url) {
  const richText = SpreadsheetApp.newRichTextValue()
    .setText('View Screenshot')
    .setLinkUrl(url)
    .build();
  cell.setRichTextValue(richText);
  cell.setVerticalAlignment('middle');
}

/**
 * Run this to authorize Google Drive access before updating the deployment.
 * Folder and files remain private unless you choose to share them.
 */
function authorizeScreenshotStorage() {
  const folder = getProofFolder_();
  console.log('Private screenshot folder ready: ' + folder.getName());
}

/**
 * Run this in the editor (select diagnoseUpload, press Run) to find out why uploads fail.
 * It tests every step the upload uses and prints PASS or FAIL for each in the log.
 */
function diagnoseUpload() {
  const steps = [
    ['Open the Leads sheet', function () { return sheet_().getName(); }],
    ['Script properties', function () { PropertiesService.getScriptProperties().setProperty('diag_test', '1'); return 'ok'; }],
    ['Lock service', function () { const l = LockService.getScriptLock(); l.waitLock(5000); l.releaseLock(); return 'ok'; }],
    ['Open or create the Drive folder', function () { return getProofFolder_().getName(); }],
    ['Create and delete a test file in Drive', function () {
      const f = getProofFolder_().createFile(Utilities.newBlob('test', 'text/plain', 'diag.txt'));
      f.setTrashed(true);
      return 'ok';
    }],
    ['Write a clickable link into the sheet', function () {
      const cell = sheet_().getRange(1, 20);
      setScreenshotLink_(cell, 'https://example.com');
      cell.clear();
      return 'ok';
    }]
  ];
  let failed = 0;
  steps.forEach(function (step) {
    try { console.log('PASS - ' + step[0] + ': ' + step[1]()); }
    catch (err) { failed++; console.log('FAIL - ' + step[0] + ': ' + err); }
  });
  console.log(failed ? failed + ' step(s) FAILED. Fix the first FAIL above.' : 'All steps passed. Uploads should work.');
}

/**
 * Run once to convert old note-based Drive backups into clickable links.
 * Screenshots with no saved Drive backup cannot be recovered automatically.
 */
function restoreExistingScreenshotLinks() {
  const sheet = sheet_();
  const last = sheet.getLastRow();
  if (last < 2) return 'No rows to repair';
  const notes = sheet.getRange(2, 6, last - 1, 1).getNotes();
  let linked = 0;
  for (let i = 0; i < notes.length; i++) {
    const note = notes[i] || '';
    const match = note.match(/(?:Private backup:|Private screenshot:)\s*(https:\/\/drive\.google\.com\/file\/d\/[^\s]+)/);
    if (!match) continue;
    const row = i + 2;
    setScreenshotLink_(sheet.getRange(row, 6), match[1]);
    sheet.setRowHeight(row, 32);
    sheet.getImages().filter(img => {
      const a = img.getAnchorCell();
      return a.getRow() === row && a.getColumn() === 6;
    }).forEach(img => img.remove());
    linked++;
  }
  SpreadsheetApp.flush();
  console.log('Restored screenshot links: ' + linked);
  return 'Restored ' + linked + ' screenshot links';
}

function getProofFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('proofFolderId');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (err) {}
  }
  const folder = DriveApp.createFolder('Datespot Deepavali Payment Screenshots');
  props.setProperty('proofFolderId', folder.getId());
  return folder;
}

function safe_(value) {
  return /^[=+@-]/.test(value) ? "'" + value : value;
}

function sheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, 7).setValues([['Date', 'Full Name', 'Phone Number', 'Status', 'Notes', 'Payment Screenshot', 'Plan']]);
    sheet.setFrozenRows(1);
  }
  // Older sheets were created with six columns; add the Plan header once.
  if (!sheet.getRange(1, 7).getValue()) sheet.getRange(1, 7).setValue('Plan');
  return sheet;
}

// Never use getLastRow() alone: date-only rows may exist below actual leads.
function nextLeadRow_(sheet) {
  const last = sheet.getLastRow();
  if (last < 2) return 2;
  const values = sheet.getRange(2, 2, last - 1, 2).getDisplayValues();
  for (let i = values.length - 1; i >= 0; i--) {
    if (values[i][0] || values[i][1]) return i + 3;
  }
  return 2;
}

function reply_(message) {
  return ContentService.createTextOutput(message);
}
