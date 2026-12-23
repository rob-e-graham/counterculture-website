/**
 * COUNTERCULTURE intake (Google Apps Script)
 *
 * 1. Builds the intake Google Form (artists + clients, with branching).
 * 2. On every response, files it into a per-person folder in Drive that the
 *    site page, Stripe payouts and Printful mockups all work from:
 *
 *    Artists/<slug>/
 *      page.json          public page data (maps to src/data/artists.ts)
 *      Page info          readable copy of page.json (Google Doc)
 *      Upload here/       shared with the artist: Photos, Logo, Merch artwork, Other
 *      Mockups/           we add Printful mockups here for the artist to approve
 *      Marketing & media/ approved assets kept for marketing: Final mockups,
 *                         Social posts, Press & photos, Video
 *      Payouts/stripe.json Stripe account ID + status only. Never bank details.
 *      History/           every earlier page.json, timestamped
 *      _private/contact.json name, email, phone. Never published or synced.
 *
 *    Clients/<slug>/  brief.json, Brief, Upload here/ (Brand assets, Other),
 *                     History/, _private/
 *
 *    Resubmitting the form with the same page address updates the same folder
 *    (old version kept in History). Stripe and mockup files are never touched
 *    by a resubmit.
 *
 * Setup (once, signed in as the FAMTEC Google account):
 *   Open the form → ⋮ → Apps Script. Paste this file over Code.gs, Save.
 *   Choose `setup` in the toolbar → Run → allow access.
 *   The log prints the form link to send to artists and clients.
 *   Running `setup` again rebuilds the questions (responses are kept).
 */

const CONFIG = {
  FORM_ID: '1kItJ5LnVKt2Z7Egx5lpQ2vpPFnqcvHuv5HSjrAxbQUk',
  ROOT_FOLDER_ID: '1qXbqMerh4ykBSEjil1Qskmbqy3txmnE5',
  TRACKER_ID: '1UNlL7FnCWRVUxWSNuffTC6NnGzsp5-q6NSSu8pikM1g',
  SITE: 'https://counterculture.vip',
  SHARE_UPLOADS: true, // share each person's "Upload here" folder with their email
  SEND_EMAIL: true,    // email them the folder link + file specs
  NOTIFY_OWNER: true,  // email the script owner on each response
  ARTIST_PDF: 'https://drive.google.com/file/d/1QMFDwRbW1WDmyaiJE17vlVYH6X_vVAuj/view', // what the site does + fees
};

const Q = {
  name: 'Name as it should appear (artist, DJ, label or business)',
  type: 'You are…',
  realName: 'Your name (private)',
  phone: 'Phone (optional, private)',
  location: 'Where are you based? (city, country)',
  genres: 'Genres or styles (up to 5, comma separated)',
  slug: 'Page address: counterculture.vip/djs/… (lowercase letters, numbers and dashes)',
  bio: 'Short bio, up to 150 words, third person',
  tagline: 'One-line tagline (up to 80 characters)',
  layout: 'Page layout',
  accent: 'Main colour for your page (colour name or hex, e.g. #e8ff3a)',
  credit: 'Photo / artwork credit (shown on your page)',
  soundcloud: 'SoundCloud',
  mixcloud: 'Mixcloud',
  bandcamp: 'Bandcamp',
  spotify: 'Spotify or Apple Music',
  youtube: 'YouTube or Vimeo',
  mixes: 'Up to 5 mixes or tracks to feature: one per line, "Title | link"',
  radio: 'Played on Counterculture Radio? Which shows?',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  website: 'Website or other link',
  shows: 'Upcoming gigs: one per line, "date | venue | city | ticket link"',
  booking: 'Booking contact to show on your page (optional, public)',
  merch: 'Selling merch through Counterculture?',
  products: 'Product names, one per line, exactly as they should show (e.g. DJ HIJACK - TEE)',
  placement: 'Print placement and shirt colours (e.g. centre chest, black tee)',
  interests: 'Also interested in',
  forSale: 'Digital music and art to sell: one per line, "Title | track / EP / album / sample pack / artwork | price in A$"',
  stripeReady: 'Payouts through Stripe',
  payouts: 'Fees and payouts',
  top10: 'Top 10: up to 10 artists, labels or crews, one per line',
  business: 'Business name and website',
  needs: 'What do you need?',
  brief: 'Details of the job',
  dates: 'Dates and deadlines',
  brandColours: 'Brand colours (hex codes if you have them)',
  budget: 'Budget range',
  rights: 'Rights',
  publish: 'Publishing',
  privacy: 'Privacy',
  updates: 'Updates',
};

// Everyone with a page on counterculture.vip (src/data/artists.ts), 16 Dec 2026.
// [name on the site, page address, "You are…" answer]
const SITE_ARTISTS = [
  ['SpinFX', 'dj-spinfx', 'DJ / Producer'],
  ['Jangala', 'jangala', 'DJ / Producer'],
  ['Wasp', 'mc-wasp', 'MC'],
  ['Manaki', 'mc-manaki', 'MC'],
  ['Erney D', 'erney-d', 'DJ / Producer'],
  ['Subz', 'subz', 'DJ / Producer'],
  ['Zero1', 'zero1', 'DJ / Producer'],
  ['Pacenotes', 'pacenotes', 'DJ / Producer'],
  ['Ageusic', 'ageusic', 'DJ / Producer'],
  ['DJ Lickweed', 'dj-lickweed', 'DJ / Producer'],
  ['DJ Tea Money', 'dj-tea-money', 'DJ / Producer'],
  ['DJ Hijack', 'dj-hijack', 'DJ / Producer'],
  ['Dyzlexic', 'dyzlexic', 'DJ / Producer'],
  ['Gutterhype', 'gutterhype', 'DJ / Producer'],
  ['Jnr Stax', 'jnr-stax', 'DJ / Producer'],
];

const TRACKER_COLS = ['Name', 'Type', 'Page slug', 'Email', 'Form link', 'Sent', 'Received', 'Status', 'Folder', 'Notes'];

const ARTIST_TYPES =['DJ / Producer', 'MC', 'Band / Musician', 'Visual artist', 'Label / Collective'];
const CLIENT_TYPES = ['Venue / Promoter', 'Brand / Business client'];
const LAYOUTS = ['Classic profile', 'Photo grid', 'Video first', 'Release page', 'Link in bio', 'Not sure, surprise me'];

const FILE_SPECS =
  'Photos: 2–5 press shots, at least 2000 px on the long side (JPG/PNG), plus one square profile image at least 1000 px.\n' +
  'Logo: transparent PNG or SVG.\n' +
  'Merch artwork: PNG, transparent background, 300 dpi, at least 4500 × 5400 px. Name files front / back.\n' +
  'Music to sell: WAV or FLAC (24-bit preferred) plus a square cover at least 3000 px, in For sale / Music.\n' +
  'Art to sell: full-resolution PNG, JPG or PDF, in For sale / Art.';

// ───────────────────────────── setup ─────────────────────────────

function setup() {
  const form = FormApp.openById(CONFIG.FORM_ID);
  buildForm_(form);
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'onIntakeSubmit')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('onIntakeSubmit').forForm(form).onFormSubmit().create();
  const root = DriveApp.getFolderById(CONFIG.ROOT_FOLDER_ID);
  child_(root, 'Artists');
  child_(root, 'Clients');
  Logger.log('Form link to send: ' + form.getPublishedUrl());
}

function buildForm_(form) {
  form.getItems().forEach((item) => form.deleteItem(item));
  form
    .setTitle('COUNTERCULTURE: join / work with us')
    .setDescription(
      'Artists get a free page on counterculture.vip: music, mixes, merch, gigs and links in one place. ' +
        'Venues, promoters and brands can send a brief. About 10 minutes. ' +
        "We send a preview to approve before anything goes live. Your contact details stay private. " +
        "Please don't send bank details or ID documents. Fill it in again any time with the same page address to update your page."
    )
    .setCollectEmail(true)
    .setAllowResponseEdits(true)
    .setConfirmationMessage(
      "Thanks! Check your email: we've sent you a private upload folder for your photos, logo and artwork. " +
        "We'll build your page and send a preview to approve, usually within a week."
    );

  const text = (title, required, help) => {
    const i = form.addTextItem().setTitle(title).setRequired(!!required);
    if (help) i.setHelpText(help);
    return i;
  };
  const para = (title, required, help) => {
    const i = form.addParagraphTextItem().setTitle(title).setRequired(!!required);
    if (help) i.setHelpText(help);
    return i;
  };
  const tick = (title, label, required, help) => {
    const i = form.addCheckboxItem().setTitle(title).setRequired(!!required);
    i.setChoiceValues([label]);
    if (help) i.setHelpText(help);
    return i;
  };

  // 1. About you
  text(Q.name, true);
  const typeItem = form.addMultipleChoiceItem().setTitle(Q.type).setRequired(true);
  text(Q.realName, true);
  text(Q.phone);
  text(Q.location);

  // 2. Artist page
  const artistPage = form.addPageBreakItem().setTitle('Your page');
  text(Q.genres);
  text(Q.slug, true, 'Use the same address every time you update.').setValidation(
    FormApp.createTextValidation()
      .requireTextMatchesPattern('^[a-z0-9]+(-[a-z0-9]+)*$')
      .setHelpText('Lowercase letters, numbers and dashes only, e.g. dj-hijack')
      .build()
  );
  para(Q.bio, true);
  text(Q.tagline).setValidation(
    FormApp.createTextValidation().requireTextLengthLessThanOrEqualTo(80).build()
  );
  form.addMultipleChoiceItem().setTitle(Q.layout).setChoiceValues(LAYOUTS);
  text(Q.accent);
  form
    .addSectionHeaderItem()
    .setTitle('Photos, logo and artwork')
    .setHelpText("After you submit we email you a private upload folder. Have these ready:\n" + FILE_SPECS);
  text(Q.credit);

  // 3. Music, socials, gigs
  form.addPageBreakItem().setTitle('Music, socials and gigs');
  text(Q.soundcloud);
  text(Q.mixcloud);
  text(Q.bandcamp);
  text(Q.spotify);
  text(Q.youtube);
  para(Q.mixes, false, 'SoundCloud, Mixcloud and YouTube links play right on your page.');
  text(Q.radio);
  text(Q.instagram);
  text(Q.tiktok);
  text(Q.website);
  para(Q.shows);
  text(Q.booking);

  // 4. Merch
  form.addPageBreakItem().setTitle('Merch');
  form
    .addMultipleChoiceItem()
    .setTitle(Q.merch)
    .setChoiceValues(['Yes, designs ready', 'Yes, need design help', 'Maybe later', 'No']);
  para(Q.products);
  text(Q.placement);
  form
    .addCheckboxItem()
    .setTitle(Q.interests)
    .setChoiceValues(['Dubplates', 'Vinyl preorder', 'Cassette mixtapes', 'Digital downloads', 'VIP fan subscriptions']);
  para(
    Q.forSale,
    false,
    'Digital sales: 0% COUNTERCULTURE commission, just the Stripe card fee. 5GB of hosting free. ' +
      'Upload the files to For sale in your private folder after you submit.'
  );
  form
    .addMultipleChoiceItem()
    .setTitle(Q.stripeReady)
    .setHelpText(
      "Sales are paid straight to you through Stripe. We'll email you a secure Stripe link to connect your payout account. " +
        'Never put bank details in this form.'
    )
    .setChoiceValues(['I already have a Stripe account', "I'll set one up from your link", 'Not selling yet']);
  tick(
    Q.payouts,
    'Understood',
    false,
    'Digital music and art: 0% COUNTERCULTURE commission, just the Stripe card fee. ' +
      'Hosting: 5GB free per artist; optional upgrade to 50GB for A$5/month, only if you opt in. ' +
      'Physical products: we split the profit 50/50 after agreed direct costs (production, postage and packaging, transaction fees, refunds, sales tax). ' +
      'Dubplates and cassettes: register interest for now. ' +
      'Payouts go straight to you through Stripe: ' +
      "we'll email you a secure Stripe link to set up. Don't put bank details in this form."
  );
  para(Q.top10);

  // 5. Clients (artists skip this section)
  const clientPage = form.addPageBreakItem().setTitle('Your brief');
  text(Q.business, true);
  form
    .addCheckboxItem()
    .setTitle(Q.needs)
    .setChoiceValues(['Event listing', 'Promo mix / radio spot', 'Merch run', 'Artwork / design', 'Artist booking', 'Other']);
  para(Q.brief, true);
  text(Q.dates);
  text(Q.brandColours);
  form
    .addMultipleChoiceItem()
    .setTitle(Q.budget)
    .setChoiceValues(['Under A$500', 'A$500–2,000', 'A$2,000–5,000', 'A$5,000+', 'Not sure']);

  // 6. Permission (everyone)
  const permPage = form.addPageBreakItem().setTitle('Permission');
  tick(Q.rights, "I own or have permission to use everything I've supplied, and the credits are correct.", true);
  tick(
    Q.publish,
    'Counterculture can publish my public details (name, bio, images, links, location, genres) on counterculture.vip, socials and merch. I can ask for changes or removal any time.',
    true
  );
  tick(Q.privacy, 'I understand my name, email and phone stay private.', true);
  tick(Q.updates, 'Keep me updated about Counterculture launch, radio and opportunities.', false);

  // Branching: artists → "Your page", clients → "Your brief".
  // After the artist Merch section, jump past the client section.
  typeItem.setChoices(
    ARTIST_TYPES.map((c) => typeItem.createChoice(c, artistPage)).concat(
      CLIENT_TYPES.map((c) => typeItem.createChoice(c, clientPage))
    )
  );
  clientPage.setGoToPage(permPage);
}

// ─────────────────────────── on submit ───────────────────────────

function onIntakeSubmit(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    fileResponse_(e.response);
  } finally {
    lock.releaseLock();
  }
}

function fileResponse_(response) {
  const a = answers_(response);
  const email = (response.getRespondentEmail() || '').trim().toLowerCase();
  const isClient = CLIENT_TYPES.indexOf(a[Q.type]) >= 0;
  const now = new Date().toISOString();
  const notes = [];

  const root = DriveApp.getFolderById(CONFIG.ROOT_FOLDER_ID);
  const group = child_(root, isClient ? 'Clients' : 'Artists');
  let slug = slugify_(isClient ? a[Q.business] || a[Q.name] : a[Q.slug] || a[Q.name]);

  // Someone else already owns this address? File separately and flag it.
  const existing = group.getFoldersByName(slug);
  if (existing.hasNext()) {
    const owner = readJson_(child_(existing.next(), '_private'), 'contact.json');
    if (owner && owner.email && email && owner.email !== email) {
      slug = slug + '-check-' + Utilities.getUuid().slice(0, 4);
      notes.push('Page address already used by someone else: filed as ' + slug + ', check before merging');
    }
  }

  const folder = child_(group, slug);
  const isUpdate = !!file_(folder, isClient ? 'brief.json' : 'page.json');
  const uploads = child_(folder, 'Upload here');
  (isClient ? ['Brand assets', 'Other'] : ['Photos', 'Logo', 'Merch artwork', 'For sale', 'Other']).forEach((n) =>
    child_(uploads, n)
  );
  if (!isClient) ['Music', 'Art'].forEach((n) => child_(child_(uploads, 'For sale'), n));
  const history = child_(folder, 'History');
  const priv = child_(folder, '_private');

  let data;
  if (isClient) {
    data = clientJson_(a, slug, now);
    archiveAndWrite_(folder, history, 'brief.json', data, now);
    writeDoc_(folder, 'Brief', data);
  } else {
    data = pageJson_(a, slug, now, isUpdate);
    archiveAndWrite_(folder, history, 'page.json', data, now);
    writeDoc_(folder, 'Page info', data);
    child_(folder, 'Mockups');
    const media = child_(folder, 'Marketing & media');
    ['Final mockups', 'Social posts', 'Press & photos', 'Video'].forEach((n) => child_(media, n));
    const payouts = child_(folder, 'Payouts');
    if (!file_(payouts, 'stripe.json')) {
      writeJson_(payouts, 'stripe.json', {
        schema: 'counterculture.stripe/1',
        slug: slug,
        accountId: null,
        status: 'not_started', // not_started → link_sent → onboarding → active
        feePercent: { digital: 0 }, // % of sale, founding artist terms, 21 Dec 2026
        profitSharePercent: { physical: 50 }, // COUNTERCULTURE share of profit after agreed direct costs
        storage: { freeGb: 5, upgradeGb: 50, upgradeAudPerMonth: 5, upgraded: false }, // opt-in only
        currency: 'aud',
        updatedAt: now,
        note: 'Stripe Connect account ID and status only. Never store bank details here.',
      });
    }
  }

  writeJson_(priv, 'contact.json', {
    name: a[Q.realName] || '',
    email: email,
    phone: a[Q.phone] || '',
    updatedAt: now,
  });

  let shared = false;
  if (CONFIG.SHARE_UPLOADS && email) {
    try {
      uploads.addEditor(email);
      shared = true;
    } catch (err) {
      notes.push('Could not share upload folder with ' + email + ' (not a Google account?)');
    }
  }

  if (CONFIG.SEND_EMAIL && email) sendWelcome_(email, a[Q.name], uploads, shared, isUpdate);
  updateTracker_(slug, a, isClient, folder, isUpdate, notes);
  if (CONFIG.NOTIFY_OWNER) {
    MailApp.sendEmail(
      Session.getEffectiveUser().getEmail(),
      'Intake ' + (isUpdate ? 'update' : 'new') + ': ' + (a[Q.name] || slug),
      [a[Q.type] || '', folder.getUrl()].concat(notes).join('\n')
    );
  }
}

// ─────────────────────────── page data ───────────────────────────

function pageJson_(a, slug, now, isUpdate) {
  return {
    schema: 'counterculture.page/1',
    slug: slug,
    name: a[Q.name] || '',
    role: a[Q.type] || '',
    location: a[Q.location] || '',
    genres: list_(a[Q.genres]).slice(0, 5),
    tagline: (a[Q.tagline] || '').slice(0, 80),
    bio: a[Q.bio] || '',
    layout: a[Q.layout] || '',
    accent: a[Q.accent] || '',
    imageCredit: a[Q.credit] || '',
    links: {
      soundcloud: a[Q.soundcloud] || '',
      mixcloud: a[Q.mixcloud] || '',
      bandcamp: a[Q.bandcamp] || '',
      spotify: a[Q.spotify] || '',
      youtube: a[Q.youtube] || '',
      instagram: a[Q.instagram] || '',
      tiktok: a[Q.tiktok] || '',
      website: a[Q.website] || '',
    },
    mixes: lines_(a[Q.mixes]).slice(0, 5).map(parseMix_),
    shows: lines_(a[Q.shows]).map((line) => {
      const p = line.split('|').map((s) => s.trim());
      return { date: p[0] || '', venue: p[1] || '', city: p[2] || '', tickets: p[3] || '' };
    }),
    booking: a[Q.booking] || '',
    radio: a[Q.radio] || '',
    merch: {
      status: a[Q.merch] || '',
      products: lines_(a[Q.products]),
      placement: a[Q.placement] || '',
      interests: arr_(a[Q.interests]),
      forSale: lines_(a[Q.forSale]).map((line) => {
        const p = line.split('|').map((x) => x.trim());
        const price = parseFloat(String(p[2] || '').replace(/[^0-9.]/g, ''));
        return { title: p[0] || '', kind: p[1] || '', priceAud: isNaN(price) ? null : price };
      }),
      stripe: a[Q.stripeReady] || '',
      payoutsUnderstood: arr_(a[Q.payouts]).length > 0,
    },
    top10: lines_(a[Q.top10]).slice(0, 10),
    consent: {
      rights: arr_(a[Q.rights]).length > 0,
      publish: arr_(a[Q.publish]).length > 0,
      updates: arr_(a[Q.updates]).length > 0,
    },
    status: isUpdate ? 'updated' : 'received', // received/updated → preview_sent → approved → live
    updatedAt: now,
  };
}

function clientJson_(a, slug, now) {
  return {
    schema: 'counterculture.brief/1',
    slug: slug,
    name: a[Q.name] || '',
    type: a[Q.type] || '',
    location: a[Q.location] || '',
    business: a[Q.business] || '',
    needs: arr_(a[Q.needs]),
    brief: a[Q.brief] || '',
    dates: a[Q.dates] || '',
    brandColours: a[Q.brandColours] || '',
    budget: a[Q.budget] || '',
    consent: {
      rights: arr_(a[Q.rights]).length > 0,
      publish: arr_(a[Q.publish]).length > 0,
      updates: arr_(a[Q.updates]).length > 0,
    },
    status: 'received',
    updatedAt: now,
  };
}

function parseMix_(line) {
  const url = (line.match(/https?:\/\/\S+/) || [''])[0];
  const title = line.replace(url, '').replace(/\|/g, '').trim();
  return { title: title, url: url };
}

// ─────────────────────────── emails, tracker ───────────────────────────

function sendWelcome_(email, name, uploads, shared, isUpdate) {
  const hello = 'Hi ' + (name || 'there') + ',';
  const body = shared
    ? [
        hello,
        '',
        isUpdate ? "Thanks, we've got your update." : "Thanks for joining COUNTERCULTURE.",
        'Your private upload folder (only you and us can see it):',
        uploads.getUrl(),
        '',
        'Put your files in the matching folders:',
        FILE_SPECS,
        '',
        "We'll build your page and send a preview to approve. To change anything later, fill in the form again with the same page address.",
        '',
        'COUNTERCULTURE',
      ]
    : [
        hello,
        '',
        "Thanks, we've got your details.",
        "We couldn't share an upload folder with this email address. Reply with a Google Drive or Dropbox link to your files:",
        FILE_SPECS,
        '',
        'COUNTERCULTURE',
      ];
  MailApp.sendEmail(email, 'COUNTERCULTURE: your upload folder', body.join('\n'));
}

function tracker_() {
  const sheet = SpreadsheetApp.openById(CONFIG.TRACKER_ID).getSheets()[0];
  const headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(String);
  TRACKER_COLS.forEach((h) => {
    if (headers.indexOf(h) < 0) {
      if (headers.length === 1 && headers[0] === '') headers.length = 0;
      headers.push(h);
      sheet.getRange(1, headers.length).setValue(h);
    }
  });
  const col = (h) => headers.indexOf(h) + 1;
  const rowFor = (slug) => {
    const n = sheet.getLastRow() - 1;
    const slugs = n > 0 ? sheet.getRange(2, col('Page slug'), n, 1).getValues().map((r) => String(r[0]).trim()) : [];
    const i = slugs.indexOf(slug);
    return i >= 0 ? i + 2 : 0;
  };
  return { sheet: sheet, col: col, rowFor: rowFor };
}

// ─────────────────────────── invites ───────────────────────────

/**
 * Run after `setup`. Adds everyone on the site to the tracker and writes each
 * a pre-filled form link (their name, type and page address already filled
 * in, so their folder matches their page). Add rows by hand for anyone else
 * (e.g. Ophelia) with a Page slug, and run again: they get a link too.
 */
/** One click after setup: opens the form to responses and writes everyone's links. */
function finish() {
  makeInviteLinks();
}

function openForm_(form) {
  // Forms made through the Drive API start unpublished; publish so people can respond.
  if (typeof form.setPublished === 'function' && typeof form.isPublished === 'function' && !form.isPublished()) {
    form.setPublished(true);
  }
  form.setAcceptingResponses(true);
}

function makeInviteLinks() {
  const form = FormApp.openById(CONFIG.FORM_ID);
  openForm_(form);
  const items = {};
  form.getItems().forEach((i) => (items[i.getTitle()] = i));
  if (!items[Q.slug]) throw new Error('The form has no questions yet: run setup first.');
  const t = tracker_();

  SITE_ARTISTS.forEach(([name, slug, type]) => {
    if (t.rowFor(slug)) return;
    const row = t.sheet.getLastRow() + 1;
    t.sheet.getRange(row, t.col('Name')).setValue(name);
    t.sheet.getRange(row, t.col('Type')).setValue(type);
    t.sheet.getRange(row, t.col('Page slug')).setValue(slug);
  });

  const n = t.sheet.getLastRow() - 1;
  let made = 0;
  for (let row = 2; row <= n + 1; row++) {
    const slug = String(t.sheet.getRange(row, t.col('Page slug')).getValue()).trim();
    if (!slug) continue;
    const name = String(t.sheet.getRange(row, t.col('Name')).getValue()).trim();
    const listed = SITE_ARTISTS.filter((x) => x[1] === slug)[0];
    const type = listed ? listed[2] : ARTIST_TYPES.indexOf(String(t.sheet.getRange(row, t.col('Type')).getValue())) >= 0
      ? String(t.sheet.getRange(row, t.col('Type')).getValue())
      : 'DJ / Producer';
    const link = form
      .createResponse()
      .withItemResponse(items[Q.name].asTextItem().createResponse(name))
      .withItemResponse(items[Q.type].asMultipleChoiceItem().createResponse(type))
      .withItemResponse(items[Q.slug].asTextItem().createResponse(slug))
      .toPrefilledUrl();
    t.sheet.getRange(row, t.col('Form link')).setValue(link);
    made++;
  }
  Logger.log(made + ' pre-filled links written to the tracker.');
  Logger.log('Plain link for new artists and clients: ' + form.getPublishedUrl());
}

/**
 * Emails the form link to every tracker row that has an Email and a Form link
 * but no Sent date, then fills in Sent. Safe to run again: nobody is emailed
 * twice. Clear someone's Sent cell to send them a reminder.
 */
function sendInvites() {
  const t = tracker_();
  const last = t.sheet.getLastRow();
  let sent = 0;
  const skipped = [];
  for (let row = 2; row <= last; row++) {
    const get = (h) => String(t.sheet.getRange(row, t.col(h)).getValue()).trim();
    const email = get('Email');
    const link = get('Form link');
    if (!email || !link || get('Sent')) continue;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      skipped.push(get('Name') + ' (email looks wrong)');
      continue;
    }
    if (MailApp.getRemainingDailyQuota() < 1) {
      skipped.push('daily email limit reached: run again tomorrow');
      break;
    }
    const name = get('Name') || 'there';
    MailApp.sendEmail(
      email,
      'Your COUNTERCULTURE artist page',
      [
        'Hi ' + name + ',',
        '',
        "We're rebuilding counterculture.vip with a proper page for every artist: your mixes, merch, gigs and links in one place.",
        '',
        'It takes about 10 minutes. Your name and page address are already filled in:',
        link,
        '',
        "After you submit, you'll get a private upload folder for your photos, logo and merch artwork. " +
          "We'll send a preview to approve before anything goes live.",
        '',
        'Digital music and art: 0% COUNTERCULTURE commission, just the Stripe card fee. ' +
          'Hosting: 5GB free per artist; optional upgrade to 50GB for A$5/month, only if you opt in. ' +
          'Physical products: we split the profit 50/50 after agreed direct costs (production, postage and packaging, transaction fees, refunds, sales tax). ' +
          'Dubplates and cassettes: register interest for now.',
        'Artist pack (what to send and how it works): ' + CONFIG.ARTIST_PDF,
        '',
        "Your contact details stay private. Please don't send bank details: payouts are set up separately through Stripe.",
        '',
        'Cheers,',
        'COUNTERCULTURE',
      ].join('\n')
    );
    t.sheet.getRange(row, t.col('Sent')).setValue(new Date());
    sent++;
  }
  Logger.log(sent + ' invites sent.' + (skipped.length ? ' Skipped: ' + skipped.join('; ') : ''));
}

function updateTracker_(slug, a, isClient, folder, isUpdate, notes) {
  const t = tracker_();
  const sheet = t.sheet;
  const col = t.col;
  let row = t.rowFor(slug);
  if (!row) row = sheet.getLastRow() + 1;
  const set = (h, v) => sheet.getRange(row, col(h)).setValue(v);
  set('Name', a[Q.name] || '');
  set('Type', isClient ? 'Client' : 'Artist');
  set('Page slug', slug);
  set('Received', new Date());
  set('Status', isUpdate ? 'updated' : 'received');
  set('Folder', folder.getUrl());
  if (notes.length) set('Notes', notes.join('; '));
}

// ─────────────────────────── helpers ───────────────────────────

function answers_(response) {
  const out = {};
  response.getItemResponses().forEach((ir) => {
    out[ir.getItem().getTitle()] = ir.getResponse();
  });
  return out;
}

function child_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function file_(folder, name) {
  const it = folder.getFilesByName(name);
  return it.hasNext() ? it.next() : null;
}

function readJson_(folder, name) {
  const f = file_(folder, name);
  if (!f) return null;
  try {
    return JSON.parse(f.getBlob().getDataAsString());
  } catch (err) {
    return null;
  }
}

function writeJson_(folder, name, data) {
  const text = JSON.stringify(data, null, 2);
  const f = file_(folder, name);
  if (f) f.setContent(text);
  else folder.createFile(name, text, 'application/json');
}

function archiveAndWrite_(folder, history, name, data, now) {
  const prev = file_(folder, name);
  if (prev) prev.makeCopy(name.replace('.json', '') + ' ' + now.replace(/[:.]/g, '-') + '.json', history);
  writeJson_(folder, name, data);
}

function writeDoc_(folder, title, data) {
  let file = file_(folder, title);
  let doc;
  if (file) {
    doc = DocumentApp.openById(file.getId());
  } else {
    doc = DocumentApp.create(title);
    DriveApp.getFileById(doc.getId()).moveTo(folder);
  }
  const body = doc.getBody();
  body.clear();
  body.appendParagraph(data.name || data.business || data.slug).setHeading(DocumentApp.ParagraphHeading.HEADING1);
  body.appendParagraph('Updated ' + data.updatedAt + ' · status: ' + data.status);
  Object.keys(data).forEach((k) => {
    if (['schema', 'name', 'updatedAt', 'status'].indexOf(k) >= 0) return;
    const v = data[k];
    if (v === '' || (Array.isArray(v) && !v.length)) return;
    body.appendParagraph(k).setHeading(DocumentApp.ParagraphHeading.HEADING3);
    body.appendParagraph(typeof v === 'string' ? v : JSON.stringify(v, null, 2));
  });
  doc.saveAndClose();
}

function slugify_(s) {
  const slug = String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'unnamed-' + Date.now();
}

function lines_(s) {
  return String(s || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

function list_(s) {
  return String(s || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

function arr_(v) {
  if (Array.isArray(v)) return v;
  return v ? [v] : [];
}
