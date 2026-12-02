// Builds searchv2-exam.pptx (Danish text, Risograph Print style). Run:  NODE_PATH=<dir with pptxgenjs>/node_modules node build-deck.js
// (npm install pptxgenjs somewhere first; PPTX_SKILL_DIR points at the pptx skill that provides apply_theme.js)
// Fonts: Bebas Neue (titles) and Space Mono (captions) are free Google Fonts; install them to see the intended look.
const pptxgen = require('pptxgenjs');
const fs = require('fs');
const path = require('path');

const SKILL = process.env.PPTX_SKILL_DIR;
const { applyTheme } = require(path.join(SKILL, 'scripts/apply_theme.js'));

const SHOT = path.join(__dirname, 'screenshots') + '/';
const TERM = path.join(__dirname, 'terminal') + '/';
const UML = path.join(__dirname, '..', 'uml') + '/';
const OUT = path.join(__dirname, 'searchv2-exam.pptx');

// ---------- theme: Risograph Print (aged paper, riso red / blue / yellow, multiply overlaps) ----------
const RED = 'E8344A', BLUE = '0D5C9E', YELLOW = 'F5D020', PAPER = 'F7F2E8', INK = '25222B';
const THEME = {
  name: 'SearchV2 Exam Riso',
  headFontFace: 'Bebas Neue',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: INK, lt1: PAPER, dk2: '5B5560', lt2: 'EDE4D0',
    accent1: BLUE, accent2: YELLOW, accent3: '6E3F8F', // purple = red + blue
    accent4: '2E8B57', accent5: RED, accent6: 'EE7A2A', // green = blue + yellow, orange = red + yellow
    hlink: BLUE, folHlink: '6E3F8F',
  },
};
const HEX = THEME.colors;
const CARD = 'FCFAF4'; // lighter paper for cards and frames
const MONO = 'Space Mono';

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'SearchV2: arkitekturprincipper i praksis';
pres.author = 'Mikkel Vinther';
pres.subject = 'Eksamensoplæg, Arkitekturprincipper i praksis';
const C = pres.SchemeColor;

// ---------- riso decoration ----------
// Multiply blend is not available in PPTX, so each ink circle is semi-transparent: overlaps darken into the secondary colours.
function blob(s, x, y, d, color, transparency, name) {
  s.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color, transparency: transparency == null ? 35 : transparency }, line: { color, width: 0, transparency: 100 }, objectName: name || 'Riso circle' });
}
function rivoCluster(s, x, y, d, tr) {
  blob(s, x, y, d, RED, tr, 'Riso red');
  blob(s, x + d * 0.5, y, d, BLUE, tr, 'Riso blue');
  blob(s, x + d * 0.25, y + d * 0.45, d, YELLOW, tr, 'Riso yellow');
}
// Title with a ghost copy behind it: a red copy at 25 % shifted a few points, like a registration error.
function ghost(s, str, x, y, w, h, size, o) {
  s.addText(str, Object.assign({ x: x + 0.05, y: y + 0.05, w, h, isTextBox: true, margin: 0, fontFace: THEME.headFontFace, fontSize: size, charSpacing: 4, color: RED, transparency: 75, valign: 'middle', objectName: 'Ghost title' }, o));
}
const onFill = c => (c === C.accent2 ? C.text1 : C.background1); // text colour on a filled shape
const inkOf = c => (c === C.accent2 ? C.accent6 : c); // yellow is unreadable as text on paper

// ---------- layouts ----------
pres.defineSlideMaster({
  title: 'TITLE',
  background: { color: PAPER },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 0.55, w: 11.7, h: 1.3, fontSize: 58, charSpacing: 4, bold: false, color: C.text1, margin: 0, align: 'center', valign: 'middle' }, text: '' } },
    { placeholder: { options: { name: 'subtitle', type: 'body', x: 1.5, y: 2.05, w: 10.3, h: 0.8, fontSize: 18, color: C.text2, margin: 0, align: 'center', valign: 'top' }, text: '' } },
  ],
});
pres.defineSlideMaster({
  title: 'CLOSING',
  background: { color: PAPER },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 0.55, w: 11.7, h: 1.3, fontSize: 58, charSpacing: 4, bold: false, color: C.text1, margin: 0, align: 'left', valign: 'middle' }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 2.0, w: 8.0, h: 3.6, fontSize: 18, color: C.text1, margin: 0, align: 'left', valign: 'top' }, text: '' } },
  ],
});
pres.defineSlideMaster({
  title: 'SECTION',
  background: { color: PAPER },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.3, w: 7.0, h: 1.6, fontSize: 56, charSpacing: 4, bold: false, color: C.text1, margin: 0, align: 'left', valign: 'bottom' }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 4.2, w: 6.6, h: 1.4, fontSize: 18, color: C.text2, margin: 0, align: 'left', valign: 'top' }, text: '' } },
  ],
});
pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: PAPER },
  slideNumber: { x: 12.15, y: 7.04, w: 0.6, h: 0.3, fontSize: 9, fontFace: MONO, color: C.text2, align: 'right' },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.3, w: 10.9, h: 0.85, fontSize: 34, charSpacing: 4, bold: false, color: C.text1, margin: 0, align: 'left', valign: 'middle' }, text: '' } },
    { text: { text: 'SearchV2 · arkitekturprincipper i praksis', options: { x: 0.6, y: 7.04, w: 7, h: 0.3, fontSize: 9, fontFace: MONO, color: C.text2, margin: 0 } } },
  ],
});

// ---------- helpers ----------
function pngSize(file) {
  const d = fs.readFileSync(file);
  return { w: d.readUInt32BE(16), h: d.readUInt32BE(20) };
}

let section = null;
function newSection(title) { section = title; pres.addSection({ title }); }

function content(title, notes) {
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: section });
  rivoCluster(s, 11.8, 0.2, 0.7, 40);
  const t = title.toUpperCase();
  ghost(s, t, 0.6, 0.3, 10.9, 0.85, 34);
  s.addText(t, { placeholder: 'title' });
  if (notes) s.addNotes(notes);
  return s;
}

function divider(title, body, notes) {
  const s = pres.addSlide({ masterName: 'SECTION', sectionTitle: section });
  blob(s, 8.0, 1.0, 3.9, RED, 35, 'Riso red');
  blob(s, 10.1, 1.0, 3.9, BLUE, 35, 'Riso blue');
  blob(s, 9.05, 2.9, 3.9, YELLOW, 35, 'Riso yellow');
  const t = title.toUpperCase();
  ghost(s, t, 0.8, 2.3, 7.0, 1.6, 56, { valign: 'bottom' });
  s.addText(t, { placeholder: 'title' });
  s.addText(body, { placeholder: 'body' });
  if (notes) s.addNotes(notes);
  return s;
}

function text(s, str, o) {
  s.addText(str, Object.assign({ isTextBox: true, margin: 0, color: C.text1, fontSize: 16, valign: 'top' }, o));
}

// Bulleted list; items are strings or [boldLead, rest].
function bullets(s, items, o) {
  const runs = [];
  items.forEach((it, i) => {
    const last = i === items.length - 1;
    if (Array.isArray(it)) {
      runs.push({ text: it[0] + ' ', options: { bold: true, bullet: { indent: 18 }, breakLine: false } });
      runs.push({ text: it[1], options: { breakLine: !last } });
    } else {
      runs.push({ text: it, options: { bullet: { indent: 18 }, breakLine: !last } });
    }
  });
  text(s, runs, Object.assign({ fontSize: 16, paraSpaceAfter: 8 }, o));
}

// Picture fitted into a box, centred, on a paper frame with an offset blue "misprint" behind it.
function pic(s, file, x, y, w, h, o) {
  const { w: iw, h: ih } = pngSize(file);
  const ar = iw / ih;
  let pw = w, ph = w / ar;
  if (ph > h) { ph = h; pw = h * ar; }
  const px = x + (w - pw) / 2, py = y + (h - ph) / 2;
  s.addShape(pres.ShapeType.rect, {
    x: px - 0.05 + 0.07, y: py - 0.05 + 0.07, w: pw + 0.1, h: ph + 0.1,
    fill: { color: BLUE, transparency: 65 }, line: { color: BLUE, width: 0, transparency: 100 },
    objectName: 'Misprint: ' + path.basename(file),
  });
  s.addShape(pres.ShapeType.rect, {
    x: px - 0.05, y: py - 0.05, w: pw + 0.1, h: ph + 0.1,
    fill: { color: CARD }, line: { color: INK, width: 0.75 },
    objectName: 'Frame: ' + path.basename(file),
  });
  s.addImage(Object.assign({ path: file, x: px, y: py, w: pw, h: ph, altText: (o && o.alt) || path.basename(file) }, {}));
  return { x: px, y: py, w: pw, h: ph };
}

function caption(s, str, x, y, w) {
  text(s, str, { x, y, w, h: 0.4, fontSize: 10, fontFace: MONO, color: C.text2 });
}

function card(s, x, y, w, h, title, body, o) {
  o = o || {};
  const accent = o.accent || C.accent1;
  s.addShape(pres.ShapeType.rect, { x: x + 0.07, y: y + 0.07, w, h, fill: { color: accent, transparency: 45 }, line: { color: accent, width: 0, transparency: 100 }, objectName: 'Misprint: ' + title });
  s.addShape(pres.ShapeType.rect, {
    x, y, w, h, fill: { color: o.fill || CARD }, line: { color: INK, width: 0.75 },
    objectName: 'Card: ' + title,
  });
  s.addShape(pres.ShapeType.ellipse, { x: x + 0.2, y: y + 0.2, w: 0.22, h: 0.22, fill: { color: accent, transparency: 15 }, line: { color: accent, width: 0, transparency: 100 }, objectName: 'Dot: ' + title });
  text(s, title, { x: x + 0.55, y: y + 0.14, w: w - 0.75, h: 0.36, fontSize: 16, bold: true, valign: 'middle' });
  text(s, body, { x: x + 0.25, y: y + 0.62, w: w - 0.5, h: h - 0.75, fontSize: o.size || 14, color: C.text1 });
}

function stat(s, x, y, w, value, label, accent, size) {
  text(s, value, { x, y, w, h: 0.9, fontSize: Math.round((size || 44) * 1.2), color: inkOf(accent || C.accent1), fontFace: THEME.headFontFace, charSpacing: 2, valign: 'bottom' });
  text(s, label, { x, y: y + 0.95, w, h: 0.6, fontSize: 14, color: C.text2 });
}

function chip(s, x, y, w, str, color) {
  s.addText(str, {
    shape: pres.ShapeType.roundRect, rectRadius: 0.16, x, y, w, h: 0.38, isTextBox: true, margin: 0,
    fill: { color }, color: onFill(color), fontSize: 13, bold: true, align: 'center', valign: 'middle', objectName: 'Chip: ' + str,
  });
}

function node(s, x, y, w, h, str, o) {
  o = o || {};
  s.addText(str, {
    shape: pres.ShapeType.roundRect, rectRadius: 0.06, x, y, w, h, isTextBox: true, margin: 0.06,
    fill: { color: o.fill || CARD }, line: { color: o.line || INK, width: o.dashed ? 1 : 1.25, dashType: o.dashed ? 'dash' : 'solid' },
    color: o.color || C.text1, fontSize: o.size || 13, bold: !!o.bold, align: 'center', valign: 'middle',
    objectName: 'Node: ' + String(str).split('\n')[0],
  });
}

function zone(s, x, y, w, h, label, fill) {
  s.addShape(pres.ShapeType.rect, { x, y, w, h, fill: { color: fill || C.background2 }, line: { color: 'B9AE96', width: 0.75, dashType: 'dash' }, objectName: 'Zone: ' + label });
  text(s, label, { x: x + 0.18, y: y + 0.08, w: w - 0.36, h: 0.3, fontSize: 10, fontFace: MONO, bold: true, color: C.text2 });
}

// Arrow from (x1,y1) to (x2,y2); only horizontal or vertical, pointing right or down unless flipped.
function arrow(s, x1, y1, x2, y2, label, o) {
  o = o || {};
  const w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
  s.addShape(pres.ShapeType.line, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w, h, flipH: x2 < x1, flipV: y2 < y1,
    line: { color: o.color || INK, width: 1.75, endArrowType: 'triangle', dashType: o.dashed ? 'dash' : 'solid' },
    objectName: 'Arrow' + (label ? ': ' + label : ''),
  });
  if (label) {
    const horizontal = h < w;
    text(s, label, { x: horizontal ? Math.min(x1, x2) - 0.2 : x1 + 0.08, y: horizontal ? y1 - 0.34 : Math.min(y1, y2) + h / 2 - 0.12, w: horizontal ? w + 0.4 : 1.4, h: 0.26, fontSize: 10, fontFace: MONO, color: C.text2, align: horizontal ? 'center' : 'left' });
  }
}

function table(s, header, rows, o) {
  const hdr = header.map(h => ({ text: h, options: { bold: true, color: C.background1, fill: { color: BLUE }, fontSize: o.fontSize || 13 } }));
  const body = rows.map((r, i) => r.map((c, j) => ({
    text: c,
    options: { fill: { color: i % 2 ? CARD : HEX.lt2 }, color: C.text1, fontSize: o.fontSize || 13, bold: j === 0 && !o.noBoldFirst },
  })));
  s.addTable([hdr].concat(body), {
    x: o.x, y: o.y, w: o.w, colW: o.colW, rowH: o.rowH, valign: 'middle', margin: [0.04, 0.1, 0.04, 0.1],
    border: { type: 'solid', color: 'CFC5AD', pt: 0.75 }, autoPage: false,
  });
}

// Terminal output stays on a solid block of black ink in Courier New (monospace columns must line up on any machine).
function terminal(s, str, x, y, w, h, size) {
  s.addText(str, {
    shape: pres.ShapeType.rect, x, y, w, h, isTextBox: true, margin: 11, valign: 'top',
    fill: { color: C.text1 }, color: PAPER, fontFace: 'Courier New', fontSize: size || 12, objectName: 'Terminal',
  });
}
const termFile = f => fs.readFileSync(TERM + f, 'utf8').trimEnd();

const chartBase = {
  catAxisLabelColor: '4B4650', valAxisLabelColor: '4B4650', catAxisLabelFontSize: 12, valAxisLabelFontSize: 12,
  catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', valGridLine: { color: 'DDD3BE', size: 0.5 }, catGridLine: { style: 'none' },
  dataLabelFontSize: 12, dataLabelFontFace: '+mn-lt', dataLabelColor: INK, legendFontSize: 12, legendFontFace: '+mn-lt', legendColor: '4B4650',
  showTitle: true, titleFontSize: 14, titleColor: INK, titleFontFace: '+mn-lt',
};

// ======================================================================
// DEL 1: oplægget (5-10 minutter)
// ======================================================================
newSection('Oplæg');

// 1 Titel
{
  const s = pres.addSlide({ masterName: 'TITLE', sectionTitle: section });
  // The three riso circles in the centre third (multiply look: overlaps turn purple, orange and green).
  const d = 2.6;
  blob(s, 4.6, 3.0, d, RED, 30, 'Riso red');
  blob(s, 6.1, 3.0, d, BLUE, 30, 'Riso blue');
  blob(s, 5.35, 4.1, d, YELLOW, 30, 'Riso yellow');
  ghost(s, 'ARKITEKTURPRINCIPPER I PRAKSIS', 0.8, 0.55, 11.7, 1.3, 58, { align: 'center' });
  s.addText('ARKITEKTURPRINCIPPER I PRAKSIS', { placeholder: 'title' });
  s.addText('SearchV2: en intern søgemaskine, der scaler ud, kører på Kubernetes og overvåger sig selv', { placeholder: 'subtitle' });
  text(s, 'SCALE OUT  ·  STATELESS  ·  ASYNCHRONOUS  ·  MONITORED  ·  DISABLED', { x: 0.8, y: 6.55, w: 11.7, h: 0.3, fontSize: 12, fontFace: MONO, bold: true, color: C.text1, align: 'center' });
  text(s, 'Eksamensoplæg · efterår 2026 · Mikkel Vinther', { x: 0.8, y: 6.95, w: 11.7, h: 0.3, fontSize: 10, fontFace: MONO, color: C.text2, align: 'center' });
  s.addNotes('Åbning (20 s). Eksamen går ud på at præsentere et selvvalgt sæt arkitekturprincipper og vise i et kørende system, hvordan de er implementeret. Jeg har valgt de fem principper fra modul 1. Jeg viser hvert af dem i det kørende system, med tal, og siger hvad det giver, og hvad det koster.');
}

// 2 Plan
{
  const s = content('Planen for de ti minutter',
    'Eksamen varer 30 minutter: et oplæg på 5-10 minutter, 15-20 minutters spørgsmål og 5 minutter til karakteren. Dette oplæg er den første blok. Hver påstand har et screenshot eller et tal bag sig, og backup-delen har detaljerne til spørgsmålene.');
  const steps = [
    ['1', 'Systemet på ét billede', '0,5 min'],
    ['2', 'Tilføjelserne: pipeline og sharded index', '1 min'],
    ['3', 'Fem principper og hvor de bor', '1 min'],
    ['4', 'Scale out og stateless: load testen', '1,5 min'],
    ['5', 'Design to be disabled: cache-flaget', '1 min'],
    ['6', 'Design to be monitored: dashboard og alerts', '1 min'],
    ['7', 'Asynchronous design: indexing-pipelinen', '1,5 min'],
    ['8', 'Database sharding: to shards, hvorfor pr. dokument', '1,5 min'],
    ['9', 'Gain mod cost, så en live demo', '1 min'],
  ];
  const stepColors = [C.accent1, C.accent5, C.accent2, C.accent1, C.accent5, C.accent2, C.accent1, C.accent5, C.accent2];
  steps.forEach((st, i) => {
    const y = 1.45 + i * 0.6;
    s.addShape(pres.ShapeType.ellipse, { x: 0.6, y, w: 0.5, h: 0.5, fill: { color: stepColors[i], transparency: 10 }, line: { color: stepColors[i], width: 0, transparency: 100 }, objectName: 'Step ' + st[0] });
    text(s, st[0], { x: 0.6, y, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: onFill(stepColors[i]), align: 'center', valign: 'middle' });
    text(s, st[1], { x: 1.3, y, w: 5.4, h: 0.5, fontSize: 16, valign: 'middle' });
    text(s, st[2], { x: 6.55, y, w: 0.95, h: 0.5, fontSize: 11, fontFace: MONO, color: C.text2, valign: 'middle', align: 'right' });
  });
  card(s, 8.0, 1.5, 4.7, 5.0, 'Hvad eksamen kræver',
    [
      { text: 'Præsentér et selvvalgt sæt principper og vis, hvordan de er implementeret i et kørende system.', options: { bullet: { indent: 16 }, breakLine: true } },
      { text: 'Vurdér den forretningsmæssige gain og cost ved hvert princip i konteksten.', options: { bullet: { indent: 16 }, breakLine: true } },
      { text: 'Form: 5-10 min oplæg, 15-20 min spørgsmål, 5 min karakter; individuelt, 7-trinsskalaen.', options: { bullet: { indent: 16 }, breakLine: true } },
      { text: 'Kursuskrav: .NET, x-scale på en container-platform, monitoring, performance tests, en z-axis-plan for databasen (her bygget, med to shards), en position om caching, UML-diagrammer.', options: { bullet: { indent: 16 } } },
    ], { size: 14 });
}

// 3 Systemoversigt: C4 container diagram in the course notation (module 11): persons, dashed software-system
// boundaries, containers with [technology] and a description, arrows labelled with the protocol.
{
  const s = content('SearchV2 på ét billede (C4)',
    'Det her er C4 container-diagrammet i samme notation som lærerens diagram fra modul 11: personer, software systems som stiplede rammer, containers med teknologi og ansvar, og pile med protokol. Søgeklienten bruger Blazor GUI\'en, som kalder search-API\'en (to stateless pods). API\'en læser og skriver Redis-cachen i Caching-systemet og læser PostgreSQL-shards i Database-systemet; hver søgning går til begge shards. Indexer-pipelinen (Job, tokenizers og writers) sender beskeder gennem RabbitMQ i Messaging-systemet og skriver til shard, der ejer dokumentet. Applikationerne sender metrics og logs med OpenTelemetry til DevOps-systemet: Prometheus scraper collectoren, Loki får logs, og Grafana forespørger begge, så DevOps-personen kan se dashboardet. Hver ramme er et Kubernetes-namespace. Farver: blå er software-containers, gul er datalagre, lilla er message bus, grøn er observability.');
  const GREY = '55505C';
  const lbl = (str, x, y, w, o) => text(s, str, Object.assign({ x, y, w, h: 0.34, fontSize: 9, color: C.text2, align: 'center', valign: 'middle' }, o));
  const maskLbl = (str, x, y, w) => lbl(str, x, y, w, { fill: { color: PAPER } });
  const system = (x, y, w, h, name, ns) => {
    s.addShape(pres.ShapeType.rect, { x, y, w, h, fill: { color: PAPER, transparency: 100 }, line: { color: '7A7380', width: 1.25, dashType: 'dash' }, objectName: 'Software System: ' + name });
    text(s, name, { x: x + 0.15, y: y + h - 0.5, w: w - 0.3, h: 0.25, fontSize: 11, bold: true, valign: 'middle' });
    text(s, '[Software System · ' + ns + ']', { x: x + 0.15, y: y + h - 0.27, w: w - 0.3, h: 0.2, fontSize: 8, color: C.text2, valign: 'middle' });
  };
  const box = (x, y, w, h, name, tech, desc, fill) => {
    s.addText([
      { text: name, options: { bold: true, fontSize: 12, breakLine: true } },
      { text: '[Container: ' + tech + ']', options: { fontSize: 8.5, breakLine: true } },
      { text: desc, options: { fontSize: 9.5 } },
    ], { shape: pres.ShapeType.roundRect, rectRadius: 0.1, x, y, w, h, isTextBox: true, margin: 5, fill: { color: fill }, line: { color: fill, width: 0 }, color: fill === YELLOW ? INK : PAPER, align: 'center', valign: 'middle', objectName: 'Container: ' + name });
  };
  const person = (x, y, name, desc) => {
    s.addShape(pres.ShapeType.ellipse, { x: x + 0.35, y, w: 0.55, h: 0.55, fill: { color: INK }, line: { color: INK, width: 0 }, objectName: 'Person head' });
    s.addText([
      { text: name, options: { bold: true, fontSize: 12, breakLine: true } },
      { text: '[Person]', options: { fontSize: 8.5, breakLine: true } },
      { text: desc, options: { fontSize: 9 } },
    ], { shape: pres.ShapeType.roundRect, rectRadius: 0.25, x, y: y + 0.5, w: 1.25, h: 1.1, isTextBox: true, margin: 4, fill: { color: INK }, line: { color: INK, width: 0 }, color: PAPER, align: 'center', valign: 'middle', objectName: 'Person: ' + name });
  };
  const seg = (x1, y1, x2, y2, arrow) => s.addShape(pres.ShapeType.line, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: x2 < x1, flipV: y2 < y1,
    line: arrow ? { color: GREY, width: 1.5, endArrowType: 'triangle' } : { color: GREY, width: 1.5 }, objectName: 'Relationship',
  });
  const route = (pts, noArrow) => pts.slice(1).forEach((p, i) => seg(pts[i][0], pts[i][1], p[0], p[1], !noArrow && i === pts.length - 2));

  // software systems (namespaces)
  system(2.5, 1.35, 4.9, 3.4, 'SearchV2 Search Engine', 'searchv2');
  system(7.9, 1.35, 2.3, 1.5, 'SearchV2 Caching', 'caching');
  system(7.9, 3.45, 2.3, 1.3, 'SearchV2 Messaging', 'messaging');
  system(10.5, 1.35, 2.25, 3.4, 'SearchV2 Database', 'database');
  system(2.5, 5.15, 10.25, 1.8, 'SearchV2 DevOps Infrastructure', 'devops');

  // persons
  person(0.4, 1.55, 'Search Client', 'Brugere af søgemaskinen');
  person(0.4, 5.25, 'DevOps', 'Overvåger logs og metrics');

  // containers
  box(2.65, 1.6, 1.75, 1.0, 'Blazor GUI', 'ASP.NET Blazor Server', 'Søge-GUI, 1 pod', BLUE);
  box(5.2, 1.6, 2.05, 1.0, 'Search API', 'ASP.NET Core, C#', 'Søger i indexet, 2 pods, stateless', BLUE);
  box(2.65, 3.05, 4.6, 1.1, 'Indexer pipeline', '.NET: Job + tokenizers ×2 + writers ×2', 'Finder, tokenizer og gemmer dokumenter; hvert trin scales for sig', BLUE);
  box(8.05, 1.5, 2.0, 0.9, 'Redis', 'Key/value cache', 'Cache-aside, 64 MB, LRU', YELLOW);
  box(8.05, 3.55, 2.0, 0.7, 'RabbitMQ', 'Message bus', 'discovered, tokenized, failed', HEX.accent3);
  box(10.65, 1.5, 1.95, 1.0, 'PostgreSQL shard 0', 'Search index', 'Dokumenter efter hash af url', YELLOW);
  box(10.65, 2.7, 1.95, 1.0, 'PostgreSQL shard 1', 'Search index', 'Index delt på z-axis', YELLOW);
  box(2.7, 5.35, 1.8, 0.85, 'Grafana', 'Visualization', 'Dashboard over metrics og logs', HEX.accent4);
  box(5.2, 5.35, 1.8, 0.85, 'Prometheus', 'Time-series DB', '9 alert rules', HEX.accent4);
  box(7.7, 5.35, 1.8, 0.85, 'OpenTelemetry Collector', 'Telemetry', 'Modtager metrics og logs', HEX.accent4);
  box(10.2, 5.35, 1.8, 0.85, 'Loki', 'Log aggregation', 'Gemmer logs', HEX.accent4);

  // relationships
  route([[1.65, 2.3], [2.65, 2.3]]); maskLbl('Bruger\n[HTTP]', 1.75, 1.93, 0.8);
  route([[4.4, 2.1], [5.2, 2.1]]); lbl('Søger\n[JSON/HTTP]', 4.4, 1.73, 0.8);
  route([[7.25, 2.0], [8.05, 2.0]]); maskLbl('Cache\n[RESP]', 7.3, 1.63, 0.7);
  // SQL: API and indexer feed one corridor between the Caching and Messaging systems, then fan out to both shards
  route([[7.25, 2.45], [7.65, 2.45], [7.65, 3.15], [10.35, 3.15], [10.65, 3.15]]);
  route([[10.35, 3.15], [10.35, 2.0], [10.65, 2.0]]);
  route([[7.25, 3.3], [7.65, 3.3], [7.65, 3.15]], true);
  lbl('SQL, alle shards [Npgsql]', 8.0, 2.87, 2.2);
  route([[7.25, 3.85], [8.05, 3.85]]); maskLbl('Beskeder\n[AMQP]', 7.3, 3.48, 0.7);
  route([[7.1, 4.75], [7.1, 4.95], [8.6, 4.95], [8.6, 5.35]]); lbl('Metrics + logs [OTLP/gRPC]', 7.2, 4.78, 2.4, { h: 0.16, align: 'left' });
  route([[1.65, 5.9], [2.7, 5.9]]); maskLbl('Besøger\n[HTTP]', 1.75, 5.53, 0.8);
  route([[4.5, 5.78], [5.2, 5.78]]); lbl('Queries\n[PromQL]', 4.5, 5.4, 0.7);
  route([[7.0, 5.78], [7.7, 5.78]]); lbl('Scraper\n[HTTP]', 7.0, 5.4, 0.7);
  route([[9.5, 5.78], [10.2, 5.78]]); lbl('Logs\n[OTLP]', 9.5, 5.4, 0.7);
  route([[3.6, 6.2], [3.6, 6.4], [11.1, 6.4], [11.1, 6.2]]); lbl('Queries logs [LogQL]', 6.0, 6.42, 2.4, { h: 0.18 });
}

// 3b Hvad jeg har tilføjet
{
  const s = content('Hvad jeg har tilføjet til projektet',
    'Det her er det slide, resten af oplægget hænger på. Ud over kursets grundlag, som er den klonede API, cachen, monitoring og flaget, har jeg tilføjet to ting, som eksamensbeskrivelsen peger på. For det første indexing som en pipeline over en message bus. Indexeren var før én proces, der nummererede dokumenter fra tællere i hukommelsen, så den kunne ikke scales. Nu er den tre trin forbundet af RabbitMQ-køer: et coordinator-Job, tokenizers og writers, som hver scales og fejler for sig. Jeg har målt det: 24,6 sekunder med én tokenizer og én writer, 8,4 med otte og otte, og writers er flaskehalsen. Ovenpå det har jeg lavet en måde at opdatere ét dokument uden fuld reindex. For det andet er databasen sharded på z-axis: indexet ligger i to PostgreSQL-databaser, et dokument går til den shard, dets url hasher til, og API\'en sender hver søgning til begge og merger. Eksamen kræver kun en plan for det; jeg har bygget det. Det er korrekt: de samme dokumenter i én database og i tre shards giver identiske resultater, og på clusteret er søgetotalerne lig summen af shards. Den ærlige cost er, at en fuld reindex er 1,3 til 2,2 gange langsommere. De næste slides tager dem én ad gangen.');
  card(s, 0.6, 1.4, 4.0, 5.4, '1. Indexing-pipeline',
    [
      { text: 'Før: én proces, ids fra hukommelsen, kan ikke scales.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Nu: coordinator, tokenizers, writers over RabbitMQ; hvert trin scales for sig; dårlige beskeder dead-letteres.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Bevis: med én database 24,6 s (1+1 workers) ned til 8,4 s (8+8); dræbte workers, identisk index.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Cost: en broker at drive; writes skal være idempotente.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Hvor: indexer/, k8s/indexer.yaml, rabbitmq.yaml', options: { bullet: { indent: 14 } } },
    ], { accent: HEX.accent6, size: 13 });
  card(s, 4.85, 1.4, 3.6, 5.4, '2. Opdatering af ét dokument',
    [
      { text: 'Før: enhver ændring betød fuld reindex og et tomt index, mens det fyldtes.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Nu: submit <path> publicerer én besked eller fjerner en slettet fil; andre dokumenter kan stadig søges.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Bevis: unit tests og en PostgreSQL-test, der redigerer og fjerner et dokument.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Hvor: DocumentSubmitter.cs, k8s/submit-document.sh', options: { bullet: { indent: 14 } } },
    ], { accent: HEX.accent2, size: 13 });
  card(s, 8.7, 1.4, 4.03, 5.4, '3. Sharded index (z-axis)',
    [
      { text: 'Før: én PostgreSQL-pod.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Nu: to shards; et dokument ligger på den shard, dets url hasher til; hver søgning går til begge og merges.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Bevis: 1 database og 3 shards giver identiske resultater; live totaler = sum af shards (9 = 4+5).', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Cost: fuld reindex 1,3 til 2,2 gange langsommere; hver søgning rammer hver shard.', options: { bullet: { indent: 14 }, breakLine: true } },
      { text: 'Hvor: ShardedDocumentWriter.cs, ShardedDocumentIndex.cs, ShardRouter.cs', options: { bullet: { indent: 14 } } },
    ], { accent: HEX.accent3, size: 13 });
}

// 4 Principtabel
{
  const s = content('Fem principper, og beviset jeg viser',
    'Det er de fem principper fra modul 1, plus z-axis, som kurset også kræver. For hvert siger jeg, hvor det bor i systemet, og hvilket bevis jeg har. De næste slides tager dem i den rækkefølge: scale out og stateless sammen, så disabled, monitored og til sidst asynchronous design og det sharded index, som er de to ting, jeg har tilføjet.');
  table(s, ['Princip', 'Hvor det bor', 'Bevis i det kørende system'], [
    ['1  Scale out, not up', '2 search-api replicas bag en Service; indexing-workers ×N', 'Load test: 556 req/s ved 16 workers, 0 fejl; reindex 51 s med 1+1 workers, 14 s med 4+4 (to shards)'],
    ['2  Stateless systems', 'API\'en gemmer ingen state: Redis og PostgreSQL gør, så enhver pod kan svare', 'X-Served-By viser, at begge pods svarer; dræbte pods mister intet'],
    ['3  Design to be disabled', 'SearchCache feature flag i en ConfigMap', 'Flag vendt uden restart: cache hits faldt til nul'],
    ['4  Design to be monitored', 'OpenTelemetry til Prometheus, Loki, Grafana; 9 alert rules', 'Dashboard under load; SearchCacheFailing udløst, da Redis blev taget ned'],
    ['5  Asynchronous design', 'Indexing: tre trin over RabbitMQ. Søgning forbliver synkron.', 'Worker dræbt midt i en kørsel giver identisk index; en dårlig besked dead-letteres'],
    ['+  Z-axis: del data', 'Indexet i to PostgreSQL-shards, en router i API\'en (eksamen kræver en plan; det her er bygget)', '1 database og 3 shards giver identiske resultater; 1.461 + 1.573 dokumenter; dashboard-tal pr. shard'],
  ], { x: 0.6, y: 1.45, w: 12.13, colW: [2.5, 4.5, 5.13], rowH: [0.45, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8], fontSize: 14 });
}

// 5 Scale out
{
  const s = content('Princip 1: scale out, not up',
    'Search-API\'en er klonet: to identiske pods bag en Kubernetes Service. Jeg kørte en load test med 2, 8 og 16 samtidige workers i to og et halvt minut, sendt til begge pods. Throughput voksede fra 192 til 556 requests i sekundet med 0 fejl, og 95. percentil holdt sig under 45 ms. Antallet af requests i Prometheus passede med det, klienten sendte, så metrikken kan stoles på. Requests blev fordelt jævnt mellem pods. Cost: den delte database bliver grænsen; det opdagede jeg senere (slidet om, hvad tallene lærte mig).');
  stat(s, 0.6, 1.4, 3.8, '2 → N', 'identiske search-api-pods bag én Service (Kubernetes er load balanceren)');
  stat(s, 4.7, 1.4, 3.8, '556 req/s', 'ved 16 workers, cache on, begge pods i brug');
  stat(s, 8.8, 1.4, 3.9, '0 fejl', 'i 68.325 requests; Prometheus talte 68.303');
  s.addChart(pres.charts.BAR, [{ name: 'Requests pr. sekund', labels: ['2 workers', '8 workers', '16 workers'], values: [191.9, 486.0, 556.0] }],
    Object.assign({}, chartBase, { x: 0.6, y: 3.2, w: 5.9, h: 3.5, barDir: 'col', chartColors: [BLUE], showLegend: false, showValue: true, dataLabelPosition: 'outEnd', title: 'Throughput (requests pr. sekund)', valAxisMinVal: 0 }));
  s.addChart(pres.charts.BAR, [{ name: '95. percentil (ms)', labels: ['2 workers', '8 workers', '16 workers'], values: [14.9, 24.1, 41.9] }],
    Object.assign({}, chartBase, { x: 6.8, y: 3.2, w: 5.9, h: 3.5, barDir: 'col', chartColors: [RED], showLegend: false, showValue: true, dataLabelPosition: 'outEnd', title: '95. percentil latency (ms)', valAxisMinVal: 0 }));
}

// 6 Stateless
{
  const s = content('Princip 2: stateless, så enhver pod kan svare',
    'Search-API\'en gemmer intet mellem requests: resultater kommer fra PostgreSQL, cachede resultater fra Redis, og feature-flaget fra en mountet fil. Så enhver pod kan svare på enhver request, og en pod kan dø eller blive erstattet uden at miste noget. GUI\'en viser, hvilken pod der svarede. Her ramte de to curl-kald forskellige pods. Den ærlige undtagelse er Blazor-GUI\'en: Blazor Server holder en circuit pr. bruger i hukommelsen, så den kører som én replica.');
  pic(s, SHOT + 'gui-results-zoom.png', 0.6, 1.45, 7.3, 3.0);
  pic(s, SHOT + 'gui-route-zoom.png', 0.6, 4.75, 7.3, 1.3);
  caption(s, 'Zoom: GUI\'en viser, hvor mange records der matchede, Fetch-tiden og den pod, der svarede (Route).', 0.6, 6.2, 7.3);
  terminal(s, termFile('x-served-by.txt'), 8.2, 1.45, 4.5, 2.45, 11);
  bullets(s, [
    ['State bor andre steder:', 'Redis (cache) og PostgreSQL (index).'],
    ['Undtagelse:', 'Blazor-GUI\'en holder en circuit pr. bruger, så den kører som én replica.'],
  ], { x: 8.2, y: 4.15, w: 4.5, h: 2.4, fontSize: 14 });
}

// 7 Disabled
{
  const s = content('Princip 3: design to be disabled',
    'Et feature flag i en ConfigMap slår cachen fra uden rollback, nyt image eller restart. Flaget når pods på et til to minutter. Jeg beviste det med load testen: med flaget on var der 55.233 cache hits og 13.951 misses, en hit ratio på 80 procent; med flaget off nul af begge. Det ærlige fund er, at cachen, når databasen var rettet, kun gav omkring 7 procent mere throughput i den her skala. Så flaget er billig forsikring, og cachen fortjener sin plads ved at beskytte databasen, ikke ved at være hurtig.');
  terminal(s, termFile('feature-flag-off.txt'), 0.6, 1.45, 6.3, 2.5, 12);
  text(s, [
    { text: 'Ingen release, ingen restart. ', options: { bold: true } },
    { text: 'Flaget er en fil i en mountet ConfigMap; API\'en holder øje med den. I load testen leverede cachen 55.233 hits og 13.951 misses (80 %) med flaget on, og 0 af begge med det off.', options: {} },
  ], { x: 0.6, y: 4.2, w: 6.3, h: 1.4, fontSize: 15 });
  card(s, 0.6, 5.65, 6.3, 1.15, 'Cost', 'Flere code paths at teste, flag der bliver hængende, og 1-2 minutters forsinkelse, før det når pods.', { accent: HEX.accent5, size: 13 });
  s.addChart(pres.charts.BAR, [
    { name: 'Før: database begrænset til 150m CPU (26. nov)', labels: ['Cache on', 'Cache off'], values: [135, 40] },
    { name: 'Efter: ingen CPU-limit på databasen (27. nov)', labels: ['Cache on', 'Cache off'], values: [556, 521] },
  ], Object.assign({}, chartBase, { x: 7.2, y: 1.4, w: 5.5, h: 4.3, barDir: 'col', barGrouping: 'clustered', chartColors: [YELLOW, BLUE], showLegend: true, legendPos: 'b', showValue: true, dataLabelPosition: 'outEnd', title: 'Requests pr. sekund ved 16 workers', valAxisMinVal: 0 }));
  text(s, 'Cachen så 3,4× hurtigere ud, indtil database-limiten blev rettet. Nu er den omkring 7 % hurtigere og tager 80 % af forespørgslerne væk fra PostgreSQL.', { x: 7.2, y: 5.85, w: 5.5, h: 0.95, fontSize: 14, color: C.text2 });
}

// 10 Monitored
{
  const s = content('Princip 4: design to be monitored',
    'Begge applikationer sender metrics og logs med OpenTelemetry til én collector; Prometheus gemmer metrics, Loki logs, Grafana viser dem. Dashboardet til venstre blev optaget under load testen: requests i sekundet, 95. percentil, fejl, CPU og hukommelse pr. pod. Ni alert rules holder øje med de kritiske ting, og Prometheus alert-siden til højre blev taget, mens Redis var nede: SearchCacheFailing er firing, og SearchLatencyHigh er pending. Cost: instrumenteringsarbejde og storage, og der er ingen Alertmanager, så intet bliver sendt til et menneske; nogen skal kigge.');
  pic(s, SHOT + 'grafana-load-cache-on.png', 0.6, 1.4, 7.4, 5.0);
  caption(s, 'Grafana under load testen: throughput, p95, fejl, CPU og hukommelse pr. pod.', 0.6, 6.5, 7.4);
  pic(s, SHOT + 'prometheus-alerts-crop.png', 8.2, 1.4, 4.55, 2.25);
  caption(s, 'Prometheus under et Redis-udfald.', 8.2, 3.75, 4.55);
  bullets(s, [
    ['Indsamlet:', 'requests, latency, fejl, cache, databasetid, PostgreSQL-helbred, kødybde, logs.'],
    ['Alerts:', '9 rules, fx API down, 5xx-rate, p95 over 500 ms, cache failing, dead letters.'],
    ['Grænse:', 'ingen Alertmanager, så ingen bliver underrettet.'],
  ], { x: 8.2, y: 4.15, w: 4.55, h: 2.7, fontSize: 14 });
}

// 8 Asynkron
{
  const s = content('Princip 5: asynchronous design til indexing',
    'Indexing var før én proces, der ikke kunne scales, fordi den delte ids ud fra tællere i hukommelsen. Nu er det tre trin forbundet af RabbitMQ-køer: et Job, der finder filerne og publicerer én besked pr. fil, tokenizer-workers, der læser og tokenizer, og writer-workers, der gemmer i PostgreSQL. Hvert trin scales for sig. En besked bliver først acknowledged efter database-commit, så en crashet worker betyder redelivery, og derfor er writes idempotente. En besked, der fejler to gange, går i en dead-letter queue i stedet for at stoppe kørslen. Søgning forbliver synkron med vilje: brugeren venter.');
  zone(s, 0.6, 1.4, 12.13, 2.6, 'Ét image, fem roller: batch (den gamle indexer), pipeline, tokenizer, writer, submit (ét dokument)');
  node(s, 0.85, 1.95, 1.9, 1.5, 'indexer Job\nlister filerne,\npublicerer én\nbesked pr. fil', { line: HEX.accent6, bold: true, size: 13 });
  node(s, 3.2, 2.3, 1.7, 0.8, 'queue\ndiscovered', { fill: C.background2 });
  node(s, 5.35, 1.95, 1.9, 1.5, 'tokenizers (×N)\nlæser filen,\nudtrækker ordene', { line: HEX.accent6, bold: true, size: 13 });
  node(s, 7.7, 2.3, 1.7, 0.8, 'queue\ntokenized', { fill: C.background2 });
  node(s, 9.85, 1.95, 2.6, 1.5, 'writers (×N)\nén transaction\npr. dokument', { line: HEX.accent6, bold: true, size: 13 });
  arrow(s, 2.75, 2.7, 3.2, 2.7); arrow(s, 4.9, 2.7, 5.35, 2.7); arrow(s, 7.25, 2.7, 7.7, 2.7); arrow(s, 9.4, 2.7, 9.85, 2.7);
  node(s, 3.2, 3.35, 6.2, 0.5, 'dead-letter queue: dokumenter, der fejlede to gange', { dashed: true, line: RED, size: 12 });
  card(s, 0.6, 4.2, 3.9, 2.6, 'Hvorfor det virker', 'Hver shard nummererer sine egne dokumenter, og et word-id er en hash af ordet, så writers kører parallelt, og shards er enige. Writes er idempotente, så en gentaget besked er harmløs. Ord indsættes i fast rækkefølge, så writers ikke deadlocker.', { accent: HEX.accent6, size: 13 });
  card(s, 4.7, 4.2, 3.9, 2.6, 'Gain', 'Hvert trin scales for sig. En crashet worker mister intet. Ét ødelagt dokument stopper ikke kørslen. Målt: 24,6 s ned til 8,4 s med én database; 51 s ned til 14 s (1+1 til 4+4 workers) med to shards.', { accent: HEX.accent4, size: 13 });
  card(s, 8.8, 4.2, 3.93, 2.6, 'Cost', 'En broker at drive og monitorere. At-least-once delivery tvinger idempotente writes. Under reindex er søgeresultater ufuldstændige, så API\'en stoppes først.', { accent: HEX.accent5, size: 13 });
}

{
  const s = content('Hvorfor shard pr. dokument, ikke pr. ord',
    'Valget vurderes på reads, fordi det er en read-tung søgemaskine: hver brugersøgning er en read, og indexet skrives af et batch-job, ingen venter på. Det, der gør en read langsom, er et almindeligt ord, fordi dets posting list er meget lang, og lærerens reference-tider vokser med størrelsen på occurrence-tabellen: 51 ms, 600 ms, 100 sekunder. Med document sharding scanner hver shard omkring en over N af den liste parallelt og returnerer færdige counts, så merget er en sortering. Med word sharding ligger et almindeligt ord på én shard, som stadig scanner hele listen alene, så flere shards forkorter ikke den langsomste forespørgsel, og routeren skal flytte og lægge store delvise lister sammen. Ordfrekvens er også skæv, så én shard ville blive hot. Sekundære, tekniske grunde: et dokument bliver på én shard, så at skrive, erstatte eller fjerne et dokument er én transaction på én shard. Hvad jeg indrømmer: hver søgning rammer hver shard, så en billig forespørgsel med et sjældent ord betaler for ekstra round trips, og throughput vokser ikke med antallet af shards; word sharding ville være hurtigere til korte forespørgsler med sjældne ord. Cachen fjerner gentagne forespørgsler, og read replicas på hver shard giver throughput. Jeg har ikke benchmarket alternativet; valget hviler på arbejdsbyrdens form og kursets tal.');
  card(s, 0.6, 1.4, 5.9, 2.5, 'Pr. dokument (valgt)', 'Hver shard scanner omkring 1/N af en lang ordliste, parallelt. Merge = sortering. Jævn load. Et dokument er én transaction på én shard.', { accent: HEX.accent4, size: 14 });
  card(s, 6.83, 1.4, 5.9, 2.5, 'Pr. ord (ikke valgt)', 'Et almindeligt ord ligger på én shard, som scanner hele sin liste alene, så flere shards ikke fremskynder den langsomste forespørgsel. Routeren skal lægge store delvise lister sammen. Hot shard.', { accent: HEX.accent5, size: 14 });
  card(s, 0.6, 4.1, 5.9, 2.7, 'Det afgørende argument', 'Reads dominerer, og „instant“ handler om de langsomme forespørgsler. De langsomme er dem med almindelige ord, og kun document sharding deler dem ud over shards.', { accent: BLUE, size: 14 });
  card(s, 6.83, 4.1, 5.9, 2.7, 'Hvad det koster, ærligt', 'Hver søgning går til hver shard, så billige forespørgsler betaler ekstra round trips, og throughput vokser ikke med shards. Cache og read replicas dækker det. Ikke benchmarket mod word sharding.', { accent: HEX.accent3, size: 14 });
}

{
  const s = content('Sharding på dashboardet: tallene',
    'Det her er rigtige screenshots af Grafana-dashboardet, taget på clusteret med to shards. Øverst til venstre: de dokumenter, hver shard holder, 1.461 og 1.573, så hashen fordeler dem jævnt, 48 og 52 procent. Øverst til højre: hvad en write koster. En dokument-write på dens egen shard tager omkring 10 til 12 millisekunder, og den ekstra write med kun ord på den anden shard omkring 4 til 5. Sammen er det de 15 til 16 millisekunder, writeren bruger pr. dokument, mod omkring 9,6 med én database, og derfor er en fuld reindex langsommere. Nederst: søgninger. Hver shard svarer på omkring et millisekund i gennemsnit og 2,3 til 2,8 ved 95. percentil, og de to shards er næsten ens, hvilket viser, at load er balanceret. En søgning er så langsom som den langsomste shard, fordi begge spørges samtidig. Det er taget ved omkring 370 søgninger i sekundet uden fejl. Jeg har ikke målt en enkelt database til søgninger, så jeg påstår ikke, at søgninger blev hurtigere.');
  pic(s, SHOT + 'grafana-shards-documents.png', 0.6, 1.35, 5.95, 2.4);
  pic(s, SHOT + 'grafana-shards-write-time.png', 6.78, 1.35, 5.95, 2.4);
  pic(s, SHOT + 'grafana-shards-search-avg.png', 0.6, 4.0, 5.95, 2.4);
  pic(s, SHOT + 'grafana-shards-search-p95.png', 6.78, 4.0, 5.95, 2.4);
  caption(s, 'Grafana, dashboard SearchV2, sektionen „Performance and sharding“ (paneler 23, 27, 28, 29). Reindex 2+2 workers, derefter 370 søgninger/s.', 0.6, 6.55, 12.1);
}

// 11 Gain mod cost
{
  const s = content('Forretningsmæssig gain mod cost',
    'Læringsmålene beder mig vurdere gain og cost ved et princip i en kontekst. Det her er opsummeringen. Mønsteret er det samme for dem alle: man får fleksibilitet og robusthed, og man betaler i bevægelige dele, i disciplin og i ting, man nu skal passe. Sidste række er det sharded index: gainen er, at indexet ikke længere er begrænset til én database, og prisen er målt, en langsommere fuld reindex.');
  table(s, ['Princip', 'Gain', 'Cost og risiko'], [
    ['1  Scale out', 'Kapacitet tilføjes på minutter med små, billige pods; intet køb af en stor maskine', 'Flere bevægelige dele; kræver et stateless design; den delte database bliver grænsen (det gjorde den)'],
    ['2  Stateless', 'Enhver pod kan servere, dø eller blive erstattet; rolling updates og rollback er sikre', 'State skal bo et sted (Redis, PostgreSQL); Blazor-GUI\'en er undtagelsen'],
    ['3  Disabled', 'En risikabel feature er slukket på cirka to minutter uden en release', 'Ekstra code paths at teste; flag kan blive hængende; en forsinkelse, før ændringen når frem'],
    ['4  Monitored', 'Problemer ses på minutter, og hver performance-påstand har tal bag sig', 'Instrumenteringsarbejde og storage; alerts, ingen læser, er støj'],
    ['5  Asynchronous', 'Trin scales og fejler uafhængigt; ét dårligt dokument stopper ikke kørslen', 'En broker at drive; at-least-once delivery tvinger idempotente writes; delvise resultater under reindex'],
    ['+  Sharded index (z)', 'Indexet er ikke begrænset til én database; de langsomme søgninger med almindelige ord deles ud over shards', 'En fuld reindex er 1,3 til 2,2 gange langsommere; hver søgning rammer hver shard; en router og word-ids, der skal holdes konsistente'],
  ], { x: 0.6, y: 1.45, w: 12.13, colW: [2.2, 5.0, 4.93], rowH: [0.45, 0.82, 0.82, 0.82, 0.82, 0.82, 0.9], fontSize: 14 });
}

// 12 Demoplan
{
  const s = content('Live demo: hvad jeg viser',
    'Vælg tre eller fire af dem alt efter tiden; de to shards (5) og ét dokument (6) er det nye arbejde. Alt kører fra ./k8s/start.sh (cirka tre minutter fra kold start). Reindex-trinnet erstatter indexet, så API\'en stoppes først; gør det til sidst. Port-forwards: GUI på 5080, Grafana på 3000, RabbitMQ på 15672.');
  const items = [
    ['1  Søg', 'Åbn GUI\'en på localhost:5080, søg „kitchen music“. Peg på Route (hvilken pod) og Fetch (ms).'],
    ['2  Scale out', 'kubectl scale deploy/search-api --replicas=3, se en tredje pod dukke op i Grafana.'],
    ['3  Disable', 'Patch SearchCache-flaget til false. Ingen restart; hit ratio-panelet falder.'],
    ['4  Bryd det', 'Scale Redis til 0: søgninger svarer stadig, langsommere, og cache-alerten udløses.'],
    ['5  To shards', 'kubectl -n database get pods viser to PostgreSQL-pods. Grafana, sektionen „Performance and sharding“: 1.461 og 1.573 dokumenter, tid pr. write, søgetid pr. shard.'],
    ['6  Ét dokument', 'Tilføj en fil på noden, kør ./k8s/submit-document.sh <path>: den lander på én shard, og en søgning finder den. Slet den og submit igen.'],
    ['7  Reindex', 'Stop API\'en, kør ./k8s/pipeline-scaling.sh 1:1 4:4 (cirka 51 s og 14 s med to shards), se køerne og bar-panelerne.'],
    ['8  Rollback', 'Kør k8s/rollback-demo.sh: et dårligt image bliver aldrig Ready, og de gamle pods bliver ved med at servere.'],
  ];
  const itemColors = [BLUE, HEX.accent3, YELLOW, RED, HEX.accent4, HEX.accent6, BLUE, HEX.accent3];
  items.forEach((it, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    card(s, 0.6 + col * 3.07, 1.5 + row * 2.6, 2.95, 2.45, it[0], it[1], { accent: itemColors[i], size: 12 });
  });
  text(s, 'Start alt med ./k8s/start.sh (cirka 3 minutter). Tag reindex til sidst: den erstatter indexet.', { x: 0.6, y: 6.6, w: 12, h: 0.35, fontSize: 10, fontFace: MONO, color: C.text2 });
}

// 13 Konklusion
{
  const s = pres.addSlide({ masterName: 'CLOSING', sectionTitle: section });
  blob(s, 9.0, 3.4, 2.4, RED, 30, 'Riso red');
  blob(s, 10.4, 3.4, 2.4, BLUE, 30, 'Riso blue');
  blob(s, 9.7, 4.45, 2.4, YELLOW, 30, 'Riso yellow');
  ghost(s, 'HVAD JEG TAGER MED', 0.8, 0.55, 11.7, 1.3, 58, { align: 'left' });
  s.addText('HVAD JEG TAGER MED', { placeholder: 'title' });
  s.addText([
    { text: 'Mål, før du tror på det: cachen så 3,4× hurtigere ud, indtil en database-limit blev rettet.', options: { bullet: { indent: 18 }, breakLine: true } },
    { text: 'Hvert princip har en pris: en broker, idempotente writes, flag, instrumentering.', options: { bullet: { indent: 18 }, breakLine: true } },
    { text: 'Monitoring betalte sig selv: den afslørede den throttlede database og de langsomme writers.', options: { bullet: { indent: 18 }, breakLine: true } },
    { text: 'Hvad jeg tilføjede: indexing som pipeline og et sharded index, hver med sin pris: en langsommere fuld reindex, en broker, en router.', options: { bullet: { indent: 18 } } },
  ], { placeholder: 'body', paraSpaceAfter: 10 });
  text(s, 'Spørgsmål?', { x: 0.8, y: 6.2, w: 7, h: 0.9, fontSize: 48, color: RED, fontFace: THEME.headFontFace, charSpacing: 4, valign: 'middle' });
  s.addNotes('Afslut med tre sætninger. Det stærkeste punkt for censor er, at tallene ændrede min egen konklusion: det er det, man måler for. Tag så spørgsmål; backup-sektionen har beviset for hvert område.');
}

// ======================================================================
// DEL 2: demo-storyboard
// ======================================================================
newSection('Demo-storyboard');
divider('Demo-storyboard', 'Skærme og kommandoer til live demoen, i den rækkefølge jeg ville vise dem.', 'Backup-sektion: hvad publikum ser ved hvert trin af demoen.');

{
  const s = content('1. Søge-GUI\'en',
    'GUI\'en er en Blazor Server-app (Aperture). Søg på to ord; resultatlisten viser, hvor mange af ordene hvert dokument indeholder, hvilke ord der mangler, og hvornår det blev indekseret. Headeren viser, hvor mange records der matchede, hvor lang tid søgningen tog, og hvilken API-pod der svarede.');
  pic(s, SHOT + 'gui-home.png', 0.6, 1.4, 5.9, 4.1);
  pic(s, SHOT + 'gui-results-zoom.png', 6.8, 1.4, 5.9, 4.1);
  caption(s, 'Forsiden.', 0.6, 5.6, 5.9);
  caption(s, 'Resultat for „kitchen music“: 96 records på 5,43 ms fra search-api-c7f4d65c7-nks5c.', 6.8, 5.6, 5.9);
  text(s, 'Søgning er et POST til /api/Search med ordene og et flag for case-sensitivitet; svaret indeholder hits pr. dokument og de ord, der ikke blev fundet.', { x: 0.6, y: 6.1, w: 12, h: 0.7, fontSize: 14 });
}

{
  const s = content('2. Clusteret, der kører',
    'Fem namespaces: searchv2 (GUI, API, indexing), caching (Redis), messaging (RabbitMQ), database (to PostgreSQL-shards) og devops (observability). Alt er Running; indexer-Jobbet er completed.');
  terminal(s, termFile('pods.txt'), 0.6, 1.4, 7.2, 4.1, 12);
  terminal(s, termFile('deploy-helm-flag.txt'), 8.0, 1.4, 4.73, 4.1, 11);
  text(s, 'Fem namespaces, alle pods Running; indexer-Jobbet er completed. PostgreSQL er to Helm releases, én pr. shard; feature-flaget er en ConfigMap.', { x: 0.6, y: 5.75, w: 12.1, h: 0.8, fontSize: 15, color: C.text2 });
}

{
  const s = content('3. Bryd Redis: søgninger svarer stadig',
    'Jeg tog Redis ned under en load test med fire workers. Alle 217 søgninger svarede stadig, uden fejl, men hver tog omkring fire sekunder, fordi API\'en prøver Redis to gange, før den falder tilbage til PostgreSQL. Cache-panelet viser fejlene, og efter to-minutters-vinduet udløses SearchCacheFailing. Det er den failure mode, jeg har dokumenteret: cachen kan ikke tage søgning ned, men den kan gøre den langsommere. En circuit breaker ville fjerne forsinkelsen; den er ikke bygget.');
  pic(s, SHOT + 'grafana-outage-cache.png', 0.6, 1.4, 12.1, 1.9);
  pic(s, SHOT + 'grafana-outage-alerts.png', 0.6, 3.45, 6.0, 1.0);
  caption(s, 'Grafana-panelet „Firing alerts“, mens Redis var nede.', 0.6, 4.5, 6.0);
  terminal(s, termFile('redis-outage-load.txt'), 6.9, 3.45, 5.83, 1.55, 11);
  bullets(s, [
    ['Resultat:', '217 requests, 0 % fejl, p50 3,5 s, p95 4,0 s: langsomt, ikke ødelagt.'],
    ['Hvorfor 4 s:', 'hver request prøver Redis to gange (1 s timeouts), før den falder tilbage til PostgreSQL.'],
    ['Ikke bygget:', 'en circuit breaker, der springer Redis over efter gentagne fejl.'],
  ], { x: 0.6, y: 5.2, w: 12.1, h: 1.6, fontSize: 14 });
}

{
  const s = content('4. Alerts: Prometheus opdagede det',
    'Prometheus evaluerer ni rules. Under udfaldet gik SearchCacheFailing til pending og så til firing efter sit to-minutters-vindue, og SearchLatencyHigh gik til pending. De andre syv forblev inaktive. Tidligere så jeg også SearchApiDown og SearchApiReplicaMissing udløses, da API\'en blev scalet til nul under en reindex, og IndexingMessagesFailed udløses, da en dårlig besked landede i dead-letter queue\'en.');
  pic(s, SHOT + 'prometheus-alerts-crop.png', 0.6, 1.4, 6.6, 4.0);
  terminal(s, termFile('alert-rules.txt'), 7.45, 1.4, 5.28, 2.7, 11);
  bullets(s, [
    ['Udløst for alvor:', 'SearchCacheFailing (Redis nede), SearchApiDown (API scalet til 0), IndexingMessagesFailed (dårlig besked).'],
    ['Ikke afprøvet:', 'MetricsPipelineDown og ServerErrorRateHigh er kun tjekket for at blive loadet og evalueret.'],
  ], { x: 0.6, y: 5.55, w: 12.1, h: 1.3, fontSize: 14 });
}

{
  const s = content('5. Reindex gennem pipelinen',
    'For at reindexe: stop API\'en, kør Jobbet, og workers klarer resten. RabbitMQ viser køerne, mens det kører; Grafana viser det samme fra Prometheus. Begge kommer fra de samme kørsler: én tokenizer og én writer, derefter fire og fire, med indexet i to shards.');
  pic(s, SHOT + 'rabbitmq-queues-crop.png', 0.6, 1.4, 6.3, 2.2);
  caption(s, 'RabbitMQ management UI under en kørsel.', 0.6, 3.7, 6.3);
  pic(s, SHOT + 'grafana-perf-queues.png', 7.1, 1.4, 5.63, 2.2);
  caption(s, 'Kødybde og tilsluttede workers i Grafana.', 7.1, 3.7, 5.63);
  terminal(s, '$ ./k8s/pipeline-scaling.sh 1:1 4:4   (two shards)\ntokenizers  writers     seconds    docs/s\n1           1              51.0        59\n4           4              14.5       209', 0.6, 4.1, 6.3, 1.3, 12);
  bullets(s, [
    ['Rækkefølge:', 'stop API\'en, kør Jobbet (workers skal køre), genstart Redis, start API\'en.'],
    ['Hvorfor stoppe API\'en:', 'indexet er tomt og fyldes så op; en søgning under kørslen er ufuldstændig.'],
  ], { x: 7.1, y: 4.3, w: 5.63, h: 1.5, fontSize: 14 });
  pic(s, SHOT + 'grafana-perf-reindex-time.png', 0.6, 5.5, 4.2, 1.4);
  caption(s, 'Seneste reindex-tid pr. antal workers, fra Jobbet (to shards).', 5.1, 6.05, 7.6);
}

{
  const s = content('6. To shards og ét dokument',
    'To ting at vise live. Først er indexet delt: to PostgreSQL-pods i database-namespacet, og Jobbet rapporterer, hvor mange dokumenter hver shard holder, 1.461 og 1.573. Grafana-sektionen Performance and sharding viser det samme, plus prisen for en write og søgetiden pr. shard. Dernæst opdatering af ét dokument uden fuld reindex: jeg tilføjer en fil på noden, kører submit-document.sh, og jobbet siger, at det har sat filen i kø; en tokenizer og en writer gemmer den på den shard, dens url hasher til, og en søgning finder den. Forsigtig: en søgning, jeg lavede før submit, havde cachet et tomt svar, så brug en forespørgsel, der ikke er lavet før, eller vent op til fem minutter. Så sletter jeg filen og submitter igen: jobbet rapporterer, at det har fjernet den fra indexet, og shard-tallene er tilbage på 1.461 og 1.573.');
  terminal(s, '$ kubectl -n database get pods\nNAME                   READY   STATUS\npostgresql-db-0        2/2     Running    (shard 0)\npostgresql-shard-1-0   2/2     Running    (shard 1)\n\ndocuments per shard (select count(*) from document):\nshard 0: 1461      shard 1: 1573\n\n$ ./k8s/submit-document.sh zz-submit-test/probe.txt\nQueued /data/docs/zz-submit-test/probe.txt; a tokenizer\nand a writer will update the index.\n(stored on shard 1 only; a new search finds it)\n\n$ ./k8s/submit-document.sh zz-submit-test/probe.txt   # file deleted\n/data/docs/zz-submit-test/probe.txt no longer exists;\nremoved it from the index.', 0.6, 1.4, 6.6, 5.3, 11);
  pic(s, SHOT + 'grafana-shards-documents.png', 7.45, 1.4, 5.28, 2.2);
  pic(s, SHOT + 'grafana-shards-write-time.png', 7.45, 3.8, 5.28, 2.2);
  caption(s, 'Grafana, sektionen „Performance and sharding“.', 7.45, 6.1, 5.28);
}

// ======================================================================
// DEL 3: arkitektur og diagrammer
// ======================================================================
newSection('Arkitektur og diagrammer');
divider('Arkitektur og diagrammer', 'Deployment, de UML-diagrammer eksamen kræver, og indexerens design.', 'Backup-sektion: diagrammer.');

{
  const s = content('Kubernetes deployment: fem namespaces',
    'Ét namespace pr. softwaresystem, efter lærerens C4-diagram. searchv2 rummer applikationerne og indexing-workers; caching rummer Redis; messaging rummer RabbitMQ; database rummer PostgreSQL fra Bitnami Helm-chartet; devops rummer observability-stakken. Der er ingen NetworkPolicies, så et namespace er en organiserende grænse, ikke en sikkerhedsgrænse.');
  const ns = [
    ['searchv2', BLUE, 'blazor ×1\nsearch-api ×2\nindexer Job\nindexer-tokenizer ×2\nindexer-writer ×2\nDokumenter: hostPath, read-only'],
    ['caching', YELLOW, 'redis ×1\n64 MB, allkeys-lru\nintet volume (kun cache)\nSecret: redis-credentials'],
    ['messaging', HEX.accent3, 'rabbitmq ×1\nqueues: discovered, tokenized, failed\nemptyDir (afledte data)\nSecret: rabbitmq-credentials'],
    ['database', RED, 'postgresql-db-0 og\npostgresql-shard-1-0\n(to shards)\nPVC 2 GiB hver'],
    ['devops', HEX.accent4, 'otel-collector\nprometheus (24 t)\nloki\ngrafana (provisioned dashboard)'],
  ];
  ns.forEach((n, i) => {
    const x = 0.6 + i * 2.45;
    s.addShape(pres.ShapeType.rect, { x, y: 1.5, w: 2.3, h: 0.55, fill: { color: n[1], transparency: 10 }, line: { color: n[1], width: 0, transparency: 100 }, objectName: 'Namespace: ' + n[0] });
    text(s, n[0], { x, y: 1.5, w: 2.3, h: 0.55, fontSize: 16, bold: true, color: n[1] === YELLOW ? INK : PAPER, align: 'center', valign: 'middle' });
    s.addText(n[2], { shape: pres.ShapeType.rect, x, y: 2.15, w: 2.3, h: 3.2, isTextBox: true, margin: 9, fill: { color: CARD }, line: { color: INK, width: 0.75 }, fontSize: 14, color: C.text1, valign: 'top', objectName: 'Pods: ' + n[0] });
  });
  bullets(s, [
    ['Images:', 'bygget lokalt med Docker og loadet ind i Minikube (imagePullPolicy: Never); start.sh gør det hele.'],
    ['Secrets:', 'genereret af start.sh, aldrig i git; en kopi af hvert password ligger i det namespace, der har brug for det.'],
    ['Netværk:', 'Services og cluster-DNS; kun GUI, Grafana og RabbitMQ UI forwardes til laptoppen.'],
  ], { x: 0.6, y: 5.55, w: 12.1, h: 1.4, fontSize: 14 });
}

{
  const s = content('UML deployment diagram',
    'Deployment-diagrammet i modul 7-notationen, renderet fra uml/deployment-diagram.puml. Det viser de fem namespaces: searchv2 med GUI, API, indexer-Jobbet og tokenizer- og writer-pods; caching med Redis; messaging med RabbitMQ; database med PostgreSQL og dets volume; devops med observability-stakken. Forbindelser viser protokol og port, stiplede linjer er mounts, secrets og image loads. Det er meget detaljeret, så til spørgsmål åbn uml/deployment-diagram.svg og zoom.');
  pic(s, UML + 'deployment-diagram.png', 0.6, 1.35, 12.1, 5.2);
  caption(s, 'Renderet fra uml/deployment-diagram.puml, inklusive RabbitMQ og pipeline-workers. Fuld størrelse: uml/deployment-diagram.svg.', 0.6, 6.6, 12.1);
}

{
  const s = content('UML class diagram: GUI, API og delt model',
    'Class-diagrammet følger modul 2 version 2: Blazor-klienten, SearchAPI med onion-lagene, Redis-cachen og feature-flaget og den delte SearchUtilities-model. SearchController afhænger af ISearchService, IDistributedCache og IFeatureManager, aldrig af konkrete klasser, så cachen eller databasen kan udskiftes.');
  pic(s, UML + 'class-diagram.png', 0.6, 1.35, 12.1, 5.4);
}

{
  const s = content('Indexer-design: ports and adapters',
    'Indexeren følger den samme onion-struktur som API\'en: application-laget afhænger kun af ports i Core. Pipelinen tilføjer to ports, IMessageQueue og IDocumentWriter, med RabbitMQ- og PostgreSQL-adapters. Én Program.cs vælger rollen. Beskederne er simple records. Det ældre PlantUML class-diagram viser batch-tilstanden; dette slide viser den nuværende struktur.');
  zone(s, 0.6, 1.4, 12.13, 5.4, 'Indexer (ét image, fem roller valgt af Program.cs)');
  node(s, 0.85, 1.95, 2.3, 0.8, 'Program\n(rolle: batch | pipeline |\ntokenizer | writer | submit)', { size: 12, bold: true });
  node(s, 3.55, 1.95, 2.2, 0.8, 'IndexingService\n(batch)', { size: 12 });
  node(s, 6.0, 1.95, 2.2, 0.8, 'IndexingPipeline\n(trin 1, coordinator)', { size: 12 });
  node(s, 8.45, 1.95, 2.0, 0.8, 'TokenizerWorker\n(trin 2)', { size: 12 });
  node(s, 10.7, 1.95, 1.8, 0.8, 'WriterWorker\n(trin 3)', { size: 12 });
  text(s, 'Application-lag: use cases, afhænger kun af Core', { x: 0.85, y: 2.85, w: 8, h: 0.3, fontSize: 10, fontFace: MONO, color: C.text2 });
  node(s, 0.85, 3.45, 2.3, 0.8, 'IDocumentSource\nlist · read', { fill: C.background2, size: 12 });
  node(s, 3.45, 3.45, 2.3, 0.8, 'IIndexStore\n(batch writes)', { fill: C.background2, size: 12 });
  node(s, 6.05, 3.45, 2.3, 0.8, 'IMessageQueue\npublish · consume · count', { fill: C.background2, size: 12 });
  node(s, 8.65, 3.45, 2.3, 0.8, 'IDocumentWriter\nreset · write · count', { fill: C.background2, size: 12 });
  node(s, 11.1, 3.45, 1.45, 0.8, 'Messages\n(records)', { fill: C.background2, size: 12 });
  text(s, 'Core: ports og entities', { x: 0.85, y: 4.35, w: 8, h: 0.3, fontSize: 10, fontFace: MONO, color: C.text2 });
  node(s, 0.85, 4.95, 2.3, 0.8, 'FileSystemDocumentSource', { line: HEX.accent3, size: 12 });
  node(s, 3.45, 4.95, 2.3, 0.8, 'PostgresIndexStore', { line: HEX.accent3, size: 12 });
  node(s, 6.05, 4.95, 2.3, 0.8, 'RabbitMqQueue', { line: HEX.accent3, size: 12 });
  node(s, 8.65, 4.95, 2.3, 0.8, 'PostgresDocumentWriter', { line: HEX.accent3, size: 12 });
  text(s, 'Infrastructure: adapters, kun koblet sammen i Program.cs', { x: 0.85, y: 5.85, w: 8, h: 0.3, fontSize: 10, fontFace: MONO, color: C.text2 });
  text(s, 'DocumentDiscovered(Url, CreatedAt) · DocumentTokenized(Url, CreatedAt, Words)', { x: 0.85, y: 6.25, w: 11.5, h: 0.4, fontSize: 13 });
}

{
  const s = content('UML class diagram: indexeren',
    'Det renderede class-diagram for indexeren: application services (den gamle batch-service og de tre pipeline-trin), ports i Core, beskederne og infrastructure-adapters, med RabbitMQ-køerne, dokumentkorpusset og PostgreSQL-indexet som eksterne ting. Sammenlign det med den tegnede version på det forrige slide.');
  pic(s, UML + 'class-diagram-indexer.png', 0.6, 1.35, 12.1, 5.2);
  caption(s, 'Renderet fra uml/class-diagram-indexer.puml (2026-11-27). Fuld størrelse: uml/class-diagram-indexer.svg.', 0.6, 6.6, 12.1);
}

{
  const s = content('Indexing før: én proces',
    'Før pipelinen var indexeren én proces: den droppede tabellerne, læste, tokenizede og samlede så hver fil efter hinanden og skrev resultatet. Ids kom fra tællere i dens egen hukommelse, så en anden instans ville have delt de samme ids ud, og den kunne ikke scales. Enhver ændring, selv til én fil, betød at køre det hele igen, og indexet var tomt, mens det fyldtes.');
  pic(s, UML + 'indexing-before.png', 0.6, 1.35, 7.6, 5.3);
  card(s, 8.5, 1.4, 4.23, 2.4, 'Begrænsninger', 'Én proces, ét dokument ad gangen. Ids fra hukommelsen, så den kan ikke scales. Én dårlig fil kan stoppe kørslen.', { accent: HEX.accent5, size: 14 });
  card(s, 8.5, 4.0, 4.23, 2.6, 'Hver ændring = fuld rebuild', 'At redigere én fil betød at droppe tabellerne og indexere alle 3.034 dokumenter igen, med delvise søgeresultater imens.', { accent: HEX.accent5, size: 14 });
  caption(s, 'uml/indexing-before.puml', 0.6, 6.7, 7.6);
}

{
  const s = content('Indexing nu: tre trin og køer',
    'Nu er det samme arbejde tre trin forbundet af RabbitMQ-køer. Coordinator-Jobbet publicerer én lille besked pr. fil. Tokenizers læser filen og publicerer ordene; writers gemmer ét dokument pr. transaction. Hvert trin scales og fejler for sig, en besked, der fejler to gange, dead-letteres, og coordinatoren er færdig, når gemte dokumenter plus dead letters er lig publicerede dokumenter. Writen er idempotent, fordi delivery er at-least-once.');
  pic(s, UML + 'indexing-after.png', 0.6, 1.35, 12.1, 5.2);
  caption(s, 'uml/indexing-after.puml. Fuld reindex med én database: 24,6 s med 1+1 workers, 8,4 s med 8+8; med to shards 51 s og cirka 14 s med 4+4.', 0.6, 6.6, 12.1);
}

{
  const s = content('Indexing af ét ændret dokument',
    'Den nye feature: når ét dokument tilføjes, ændres eller slettes, opdateres indexet uden fuld reindex. En one-shot submit-rolle (k8s/submit-document.sh) slår filen op. Findes den, publicerer den den samme DocumentDiscovered-besked, en fuld kørsel bruger, uden purge og uden schema reset, og den normale tokenizer og writer håndterer den. Writeren erstatter allerede et dokument efter dets url og bytter dets occurrences i én transaction, så en ny, en ændret og en uændret fil håndteres ens, og alle andre dokumenter kan stadig søges. Er filen væk, sletter submitteren dokumentet og dets occurrences i én transaction. Ord, ingen dokumenter bruger mere, bliver i ord-tabellen: at slette dem kunne løbe i race med en writer, der linker et andet dokument til det samme ord, og et ord uden dokumenter finder intet; en fuld reindex rydder dem. Cachen kan vise det gamle resultat i op til 5 minutter. Testet med unit tests og, mod en rigtig PostgreSQL, en test der redigerer et dokument og fjerner et.');
  pic(s, UML + 'indexing-single-document.png', 0.6, 1.35, 12.1, 4.9);
  caption(s, 'uml/indexing-single-document.puml. Kør: ./k8s/submit-document.sh <sti i dokumentmappen>.', 0.6, 6.4, 12.1);
}

{
  const s = content('Sharding i det kørende system',
    'Hvad der er bygget. To PostgreSQL-releases i database-namespacet, shard 0 og shard 1. Et dokument går til den shard, dets URL hasher til: SHA-256 af url\'en, modulo 64 buckets, modulo antallet af shards. Writeren sender dokumentet og dets occurrences til den shard i én transaction, og kun ordene til den anden shard, så hver shard har hele ordlisten. Word-ids er en hash af ordet, så et ord har det samme id på hver shard; en database-tæller ville give hver shard forskellige ids, og søgningen ville bruge de forkerte ord. I SearchAPI implementerer en ShardedDocumentIndex det samme IDocumentIndex-interface, så controlleren og search-servicen ikke ændrede sig: den sender søgningen til hver shard parallelt, tagger hvert dokument-id med dets shard-nummer og merger efter count. Fejler en shard, fejler søgningen, fordi et delvist svar ville se komplet ud. Tests: en test gemmer de samme 120 dokumenter i én database og i tre shards og tjekker, at hver forespørgsel giver de samme resultater. Grænser: faste 64 buckets mappet round-robin, så en ny shard betyder at ændre shard-listen og reindexe; batch-indexeren forbliver single-database.');
  pic(s, UML + 'sharding.png', 0.6, 1.35, 7.4, 5.3);
  card(s, 8.3, 1.4, 4.43, 2.5, 'Ids på tværs af shards', 'Dokument-id = shard << 24 | lokalt id. Word-id = 64-bit hash af ordet, det samme på hver shard.', { accent: BLUE, size: 14 });
  card(s, 8.3, 4.1, 4.43, 2.7, 'Bevis', 'De samme 120 dokumenter i 1 database og i 3 shards: identiske hits, counts og manglende ord. En shard, der fejler, får søgningen til at fejle.', { accent: HEX.accent4, size: 14 });
  caption(s, 'uml/sharding.puml', 0.6, 6.7, 7.4);
}

{
  const s = content('UML object diagram: én søgning',
    'Et øjebliksbillede af de objekter, der er i live, mens search-api-1 svarer på én søgning efter „apple“: requesten, controlleren, cache-entry\'en i Redis og feature-flaget. Det er en cache miss, så controlleren kalder search-servicen og gemmer resultatet.');
  pic(s, UML + 'object-diagram.png', 0.6, 1.35, 12.1, 5.4);
}

// ======================================================================
// DEL 4: bevis
// ======================================================================
newSection('Bevis');
divider('Bevis', 'Performance test, caching, indexeren og databasen, med tallene og screenshots.', 'Backup-sektion: målingerne bag hver påstand.');

{
  const s = content('Performance test: hvad der blev målt, og hvorfor',
    'Modul 9 beder om metrics begrundet pr. kategori. Jeg måler de brugersynlige requests (rate, p95, fejl), ressourcerne (CPU og hukommelse pr. pod), database-stien (tid pr. operation) og brugeroplevelsen i browseren. Load-scriptet bruger kun Pythons standardbibliotek og fordeler requests over begge API-pods. 80 procent af forespørgslerne gentages fra en pulje på 50; 20 procent er engangsforespørgsler.');
  table(s, ['Kategori', 'Metric', 'Hvorfor den'], [
    ['API requests', 'requests/s, p95, 5xx-rate', 'Det brugeren mærker; p95, fordi de langsomste requests er dem, brugerne lægger mærke til'],
    ['Ressourcer', 'CPU og hukommelse pr. pod', 'En pod ved sin CPU-limit forklarer latency uden andre symptomer'],
    ['Database', 'tid pr. operation, connections, buffer cache hit ratio', 'Viser, om API\'en eller databasen er flaskehalsen'],
    ['Cache', 'hits, misses, fejl, hit ratio', 'Fortæller, om cachen betaler sig, og hvornår den fejler'],
    ['Indexing', 'kødybde, workers, tid pr. dokument, kørselstid', 'Finder det langsomme pipeline-trin'],
    ['Brugeroplevelse', 'søgetid i browseren', 'Et gab til API-p95 peger på GUI\'en eller netværket'],
  ], { x: 0.6, y: 1.45, w: 12.13, colW: [2.2, 4.4, 5.53], rowH: [0.45, 0.72, 0.72, 0.72, 0.72, 0.72, 0.72], fontSize: 14 });
  text(s, 'Mål: p95 under 500 ms med cachen on. Script: k8s/load-test.py (trin med 2, 8, 16 workers, 30/60/60 s).', { x: 0.6, y: 6.4, w: 12.1, h: 0.4, fontSize: 10, fontFace: MONO, color: C.text2 });
}

{
  const s = content('Load test, cache on',
    'Cache on, begge API-pods, 27. november. Throughput 192, 486 og 556 requests i sekundet ved 2, 8 og 16 workers, p95 15, 24 og 42 ms, nul fejl. Dashboardet til venstre blev optaget under kørslen. Kontrollinjen: klienten sendte 68.325 requests, og Prometheus talte 68.303.');
  pic(s, SHOT + 'grafana-load-cache-on.png', 0.6, 1.4, 7.3, 5.0);
  table(s, ['Workers', 'req/s', 'p50', 'p95', 'p99', 'Fejl'], [
    ['2', '192', '8,9 ms', '14,9 ms', '25,8 ms', '0'],
    ['8', '486', '14,6 ms', '24,1 ms', '34,6 ms', '0'],
    ['16', '556', '26,8 ms', '41,9 ms', '57,9 ms', '0'],
  ], { x: 8.0, y: 1.5, w: 4.73, colW: [0.9, 0.65, 0.8, 0.8, 0.8, 0.78], rowH: [0.4, 0.45, 0.45, 0.45], fontSize: 12 });
  caption(s, 'Trin: 2 workers 30 s, 8 workers 60 s, 16 workers 60 s; requests fordelt over begge API-pods.', 0.6, 6.5, 7.3);
  bullets(s, [
    ['Begge pods brugt:', '16.523 og 16.852 requests ved 16 workers.'],
    ['CPU:', 'hver API-pod toppede ved cirka 1 core.'],
    ['Kontrol:', 'klienten sendte 68.325, Prometheus talte 68.303.'],
    ['Cache:', '55.233 hits, 13.951 misses (80 %).'],
  ], { x: 8.0, y: 3.5, w: 4.73, h: 3.2, fontSize: 14 });
}

{
  const s = content('Load test, cache off',
    'Den samme test med SearchCache-flaget slået fra, efter to minutters ventetid, så flaget nåede pods. Jeg bekræftede i Prometheus, at der var nul cache hits og nul misses under kørslen. Throughput 195, 454 og 521 requests i sekundet. Det er inden for 7 procent af kørslen med cache on, hvilket var en overraskelse og førte til det næste slide.');
  pic(s, SHOT + 'grafana-load-cache-off.png', 0.6, 1.4, 7.3, 5.0);
  table(s, ['Workers', 'req/s', 'p50', 'p95', 'p99', 'Fejl'], [
    ['2', '195', '9,4 ms', '13,7 ms', '28,6 ms', '0'],
    ['8', '454', '16,2 ms', '24,7 ms', '45,6 ms', '0'],
    ['16', '521', '28,8 ms', '44,0 ms', '71,9 ms', '0'],
  ], { x: 8.0, y: 1.5, w: 4.73, colW: [0.9, 0.65, 0.8, 0.8, 0.8, 0.78], rowH: [0.4, 0.45, 0.45, 0.45], fontSize: 12 });
  caption(s, 'Samme trin og de samme to API-pods, med SearchCache-flaget off i to minutter på forhånd.', 0.6, 6.5, 7.3);
  bullets(s, [
    ['Bekræftet off:', 'Prometheus viser 0 hits og 0 misses under kørslen.'],
    ['Tælletjek:', 'klienten sendte 64.374, Prometheus talte 64.374.'],
    ['Resultat:', 'inden for 7 % af cache on ved 16 workers (521 mod 556 req/s).'],
  ], { x: 8.0, y: 3.5, w: 4.73, h: 3.2, fontSize: 14 });
}

{
  const s = content('Hvad tallene lærte mig',
    'Den 26. november gav den samme test 135 requests i sekundet med cachen on og 40 med den off, så cachen så 3,4 gange hurtigere ud. Årsagen var, at PostgreSQL-poden havde en meget lille CPU-limit: først chartets standard på 150 millicores, så en limit på 1 core, jeg selv satte. Uden limit er database-stien hurtig, og cachen giver omkring 7 procent. Cachen fjerner stadig 80 procent af forespørgslerne fra PostgreSQL, så dens værdi er at beskytte databasen, når load eller data vokser. Den samme limit begrænsede også indexing-pipelinen: med 1 CPU tog én og fire workers lige lang tid. Lektie: tjek resource limits, før du tror på en flaskehals.');
  s.addChart(pres.charts.LINE, [
    { name: 'Database begrænset til 1 CPU', labels: ['1 + 1', '2 + 2', '4 + 4'], values: [21.4, 16.8, 20.1] },
    { name: 'Ingen CPU-limit på databasen', labels: ['1 + 1', '2 + 2', '4 + 4'], values: [24.6, 12.7, 10.4] },
  ], Object.assign({}, chartBase, { x: 0.6, y: 1.4, w: 6.1, h: 3.9, chartColors: [RED, BLUE], lineSize: 3, lineDataSymbolSize: 9, showLegend: true, legendPos: 'b', showValue: true, dataLabelPosition: 't', title: 'Reindex-tid i sekunder, tokenizers + writers', valAxisMinVal: 0 }));
  bullets(s, [
    ['Cache:', 'så 3,4× hurtigere ud (135 mod 40 req/s). Uden database-limiten er den 7 % hurtigere (556 mod 521).'],
    ['Pipeline:', 'med en database-limit på 1 CPU tog 1 og 4 workers lige lang tid; uden den faldt 24,6 s til 10,4 s.'],
    ['Bevis:', 'poden var throttlet i 884 af 4.045 scheduling-perioder (135 s i alt).'],
    ['Stadig sandt:', 'cachen tager 80 % af forespørgslerne væk fra PostgreSQL, så den beskytter databasen, når load eller data vokser.'],
  ], { x: 7.0, y: 1.4, w: 5.7, h: 5.2, fontSize: 16, paraSpaceAfter: 12 });
  text(s, 'Rettelse: CPU-limiten på PostgreSQL er fjernet (memory-limiten bliver), ligesom i de andre manifests.', { x: 0.6, y: 5.55, w: 6.1, h: 0.9, fontSize: 14, color: C.text2 });
}

{
  const s = content('Caching: position og design',
    'Eksamen kræver en position om caching. Cache-aside i API\'en: slå en SHA-256-nøgle af requesten op, returnér ved et hit, ellers søg og gem. En sliding expiry på ét minut holder populære forespørgsler varme; en absolut grænse på fem minutter forhindrer, at en gentaget forespørgsel serveres med det samme resultat for evigt. Redis er begrænset til 64 MB med allkeys-lru, fordi hver nøgle er et lige værdifuldt cachet resultat, og kører under container-limiten, så den evicter i stedet for at blive dræbt. Fejler Redis, falder API\'en tilbage til PostgreSQL og tæller fejlen.');
  bullets(s, [
    ['Mønster:', 'cache-aside i API\'en; nøglen er en SHA-256 af requesten.'],
    ['Expiry:', '1 minut sliding plus 5 minutter absolut, så resultater ikke kan blive forældede for evigt.'],
    ['Hukommelse:', 'Redis begrænset til 64 MB med allkeys-lru; eviction i stedet for en out-of-memory-kill.'],
    ['Fejl:', 'ved en Redis-fejl svarer API\'en fra PostgreSQL og tæller den (searchv2.cache_errors).'],
    ['Position:', 'én Redis-pod er nok; cachen rummer kun data, der kan genberegnes. Den scales med replicas, så Redis Cluster.'],
  ], { x: 0.6, y: 1.4, w: 5.8, h: 5.3, fontSize: 15 });
  pic(s, SHOT + 'grafana-cache-both.png', 6.7, 1.45, 6.03, 1.6);
  caption(s, 'Hit ratio omkring 80 % i kørsel A; slet ingenting, da flaget var off (kørsel B).', 6.7, 3.1, 6.03);
  pic(s, SHOT + 'grafana-outage-cache.png', 6.7, 3.65, 6.03, 1.6);
  caption(s, 'Under Redis-udfaldet: fejl talt, svar stadig returneret.', 6.7, 5.3, 6.03);
}

{
  const s = content('Indexeren på dashboardet (én database)',
    'De seks paneler blev tilføjet til pipelinen. Øverst: kødybde og tilsluttede workers. I midten: reindex-tid og throughput pr. worker-kombination, rapporteret af Jobbet selv, når det er færdigt, og gemt i 24 timer i Prometheus. Nederst: throughput og tid pr. dokument for hvert trin, rapporteret af workers. 1+1-kørslen tog 21,4 s og 4+4-kørslen 8,9 s; nederst til højre bruger writeren omkring ti gange længere pr. dokument end tokenizeren.');
  pic(s, SHOT + 'grafana-indexing-all.png', 0.6, 1.35, 8.0, 5.3);
  bullets(s, [
    ['Kørselspaneler:', 'varighed og dokumenter pr. sekund, mærket med antal workers.'],
    ['Trinpaneler:', 'dokumenter pr. sekund og tid pr. dokument, pr. trin.'],
    ['Hvordan:', 'System.Diagnostics.Metrics i koden, OpenTelemetry-exporter i Program.cs, samme collector som API\'en.'],
  ], { x: 8.9, y: 1.4, w: 3.85, h: 5.3, fontSize: 14 });
}

{
  const s = content('Indexing-performance på dashboardet (to shards)',
    'Det samme dashboard for indexing-siden, målt med to database-shards. Øverst til venstre: hvor lang tid den seneste fulde reindex tog for hvert antal workers, én søjle pr. kombination: én tokenizer og én writer 51 sekunder, to og to cirka 25, fire og fire cirka 14. Øverst til højre: den tid, hvert trin bruger pr. dokument: tokenizeren cirka 1,5 millisekunder, writeren cirka 15 til 16, så writers er stadig flaskehalsen. Nederst: hvad database-shards gør under en reindex. Rækker indsat pr. sekund er næsten ens på begge shards, cirka 8 til 10 tusind hver, så arbejdet deles jævnt. Transactions pr. sekund omfatter søgningerne fra load testen, og derfor er søgepuklen meget større end reindex-puklen. Én ting rettede jeg undervejs: de to tokenizer-pods plejede at eksportere identiske metric labels, så Prometheus blandede deres tællere, og rater pr. trin var forkerte; hver pod har nu sit eget instance-id.');
  pic(s, SHOT + 'grafana-perf-reindex-time.png', 0.6, 1.35, 5.95, 2.4);
  pic(s, SHOT + 'grafana-perf-stage-time.png', 6.78, 1.35, 5.95, 2.4);
  pic(s, SHOT + 'grafana-shards-inserts.png', 0.6, 4.0, 5.95, 2.4);
  pic(s, SHOT + 'grafana-shards-transactions.png', 6.78, 4.0, 5.95, 2.4);
  caption(s, 'Grafana, dashboard SearchV2 (paneler 18, 21, 26, 25). Worker-antal er tokenizers + writers.', 0.6, 6.55, 12.1);
}

{
  const s = content('Pipeline: fejl og tid pr. trin (én database)',
    'To fejltests på det levende cluster. Først blev en writer-pod og en tokenizer-pod force-deleted midt i en kørsel: kørslen blev stadig færdig, på 13,5 sekunder i stedet for 12,7, og indexet var identisk med en ren kørsel. Dernæst en besked, tokenizeren ikke kan behandle, en sti uden for dokumentmappen: den blev logget, forsøgt igen én gang og så dead-lettered med sin historik, mens pipelinen blev ved, og IndexingMessagesFailed-alerten udløstes efter et minut. Diagrammet til højre er den gennemsnitlige tid pr. dokument pr. trin.');
  table(s, ['Test', 'Hvad der skete'], [
    ['Writer-pod og tokenizer-pod force-deleted midt i kørslen', 'Kørslen blev færdig: 3.034 dokumenter, 0 fejlede, 13,5 s (12,7 s normalt). Index identisk med en ren kørsel: 25.258 ord, 462.828 occurrences, ingen dubletter.'],
    ['Besked tokenizeren ikke kan behandle (sti uden for dokumentmappen)', 'Loggede „will retry“, forsøgte igen én gang, loggede „giving up“, landede i failed-køen med sin historik. Pipelinen blev ved. IndexingMessagesFailed udløstes efter 1 minut.'],
    ['Otte parallelle writers på overlappende ord (integrationstest)', 'Ingen deadlock, ingen dublerede ord; redelivery af den samme besked er harmløs.'],
  ], { x: 0.6, y: 1.45, w: 7.4, colW: [2.9, 4.5], rowH: [0.4, 1.35, 1.35, 1.0], fontSize: 13 });
  s.addChart(pres.charts.BAR, [{ name: 'ms pr. dokument', labels: ['Tokenizer', 'Writer'], values: [1.3, 9.6] }],
    Object.assign({}, chartBase, { x: 8.3, y: 1.4, w: 4.4, h: 3.6, barDir: 'col', chartColors: [HEX.accent3], showLegend: false, showValue: true, dataLabelPosition: 'outEnd', title: 'Gennemsnitlig tid pr. dokument (ms)', valAxisMinVal: 0 }));
  text(s, 'Writeren er cirka syv gange langsommere pr. dokument end tokenizeren, og derfor er det at tilføje writers, der hjælper.', { x: 8.3, y: 5.15, w: 4.4, h: 1.4, fontSize: 14, color: C.text2 });
}

// 9 Async-bevis
{
  const s = content('Asynchronous design: hvor tiden går (én database)',
    'Til venstre: en fuld reindex af 3.034 dokumenter med forskellige worker-antal, tokenizers:writers. To af hver er dobbelt så hurtigt som én; otte af hver cirka tre gange. De interessante rækker er de to sidste: én tokenizer med fire writers er næsten lige så hurtig som fire og fire, mens fire tokenizers med én writer ikke er hurtigere end én og én. Så writers er flaskehalsen. Til højre: RabbitMQ under en kørsel: 2.656 beskeder venter på writers, mens køen foran tokenizers er tom. Dashboardet bekræfter det: en tokenizer tager cirka 1,3 ms pr. dokument, en writer 9,6 ms.');
  s.addChart(pres.charts.BAR, [{ name: 'Sekunder for en fuld reindex', labels: ['1:1', '2:2', '4:4', '8:8', '1:4', '4:1'], values: [24.6, 12.7, 10.4, 8.4, 9.5, 23.5] }],
    Object.assign({}, chartBase, { x: 0.6, y: 1.4, w: 6.3, h: 3.2, barDir: 'col', chartColors: [HEX.accent3], showLegend: false, showValue: true, dataLabelPosition: 'outEnd', title: 'Fuld reindex, én database, 3.034 dokumenter (sekunder), tokenizers:writers', valAxisMinVal: 0 }));
  bullets(s, [
    ['Writers er det langsomme trin:', '9,6 ms pr. dokument mod 1,3 ms for en tokenizer.'],
    ['Så tilføj writers, ikke tokenizers:', '1 tokenizer + 4 writers (9,5 s) er næsten lige så hurtig som 4 + 4, mens 4 tokenizers + 1 writer (23,5 s) ikke er hurtigere end 1 + 1.'],
    ['Fejltest:', 'en writer-pod og en tokenizer-pod blev force-deleted midt i en kørsel; indexet blev identisk med en ren kørsel (3.034 dokumenter, 25.258 ord, 462.828 occurrences).'],
  ], { x: 7.2, y: 1.45, w: 5.5, h: 3.9, fontSize: 15 });
  pic(s, SHOT + 'rabbitmq-queues-crop.png', 0.6, 4.7, 7.0, 2.15);
  caption(s, 'RabbitMQ midt i en kørsel: 2.656 beskeder venter på writers (486/s kommer ind, 118/s håndteres).', 7.9, 5.4, 4.8);
}

{
  const s = content('PostgreSQL i Kubernetes',
    'PostgreSQL kører i clusteret, installeret med Bitnami Helm-chartet: en StatefulSet-pod med et volume på 2 GiB, der overlever udskiftning af poden. Image-tagget flyder, fordi Bitnami ikke længere udgiver versionerede tags, hvilket er en risiko, jeg har skrevet ned: et major-versionsspring mod et eksisterende volume ville kræve dump og restore, men indexet er afledte data, så reindexing er recovery. Resources er nu eksplicitte, uden CPU-limit. Metrics-exporteren fylder de to paneler nedenfor. I produktion ville jeg bruge en managed PostgreSQL.');
  bullets(s, [
    ['Hvorfor i clusteret:', 'eksamensmiljøet er én laptop, så en managed database ville kræve en konto og en netværkssti; at holde den inde lader også load testen måle den.'],
    ['Cost:', 'vi ejer opgraderinger, backups og failover; performance deles med alle andre pods.'],
    ['Hardening:', 'eksplicitte requests (250m CPU, 256 MiB), memory-limit 512 MiB, ingen CPU-limit, metrics-exporter.'],
    ['Backup:', 'indexet er afledte data; recovery er at køre indexeren igen.'],
    ['Produktion:', 'en managed PostgreSQL eller en operator, pinnede images, rigtige backups.'],
  ], { x: 0.6, y: 1.4, w: 6.3, h: 5.3, fontSize: 15 });
  pic(s, SHOT + 'grafana-postgres.png', 7.1, 1.5, 5.63, 1.5);
  caption(s, 'Connections og buffer cache hit ratio fra postgres-exporteren.', 7.1, 3.05, 5.63);
  card(s, 7.1, 3.6, 5.63, 2.9, 'Z-axis og read replicas', 'Sharding pr. dokument er bygget: to PostgreSQL-shards på clusteret (de næste slides). Read replicas er dokumenteret som en beslutning og ikke valgt: de giver read-throughput, ikke kapacitet, og cachen absorberer allerede gentagne forespørgsler.', { accent: HEX.accent3, size: 14 });
}

{
  const s = content('Z-axis: sharding af indexet pr. dokument',
    'Eksamen kræver, at man viser, hvordan en database scaler på z-axis. Det er bygget og kører med to shards; diagrammet viser det design, det følger. Indexet deles pr. dokument: en hash af url\'en giver én af 64 buckets, og en bucket hører til en shard (bucket modulo antallet af shards). En router i API\'en (ShardedDocumentIndex bag det samme IDocumentIndex-interface) sender hver forespørgsel til hver shard, en scatter-gather, og merger resultaterne efter score, hvilket kun er en sortering. Ord-tabellen er replikeret til hver shard. Ids kræver omtanke: hver shard har sine egne dokument-ids, så routeren tagger et dokument-id med dets shard-nummer, og word-ids udledes af en hash af ordet, så hver shard giver det samme ord det samme id; et database-tildelt id ville være forskelligt pr. shard, og søgningen ville bruge de forkerte ord. Jeg valgte sharding pr. dokument frem for pr. ord, fordi scoren er en count pr. dokument, så hver shard kan køre den eksisterende SQL uændret; sharding pr. ord kræver en distribueret sum.');
  node(s, 0.9, 3.2, 2.3, 1.1, 'search-api\nShardedDocumentIndex\n(reception / router)', { line: BLUE, bold: true, size: 13 });
  node(s, 4.6, 2.3, 2.6, 1.1, 'Shard 0 (postgresql-db)\nlige buckets: bucket % 2 = 0\n+ ord (hash-ids)', { line: HEX.accent3, size: 12 });
  node(s, 4.6, 4.1, 2.6, 1.1, 'Shard 1 (postgresql-shard-1)\nulige buckets\n+ ord (hash-ids)', { line: HEX.accent3, size: 12 });
  arrow(s, 3.2, 3.5, 4.6, 2.85, 'scatter'); arrow(s, 3.2, 4.0, 4.6, 4.65);
  node(s, 0.9, 5.0, 2.3, 0.9, 'indexer writers\nhash(url) → 1 af 64 buckets → shard', { size: 12, line: HEX.accent6 });
  card(s, 7.7, 1.5, 5.03, 2.3, 'Gain', 'Kapaciteten vokser med antallet af shards; hver forespørgsel kører den eksisterende SQL på hver shard; merget er blot en sortering efter score. Dokument-ids er tagget med deres shard; word-ids er en hash af ordet, så de passer på hver shard.', { accent: HEX.accent4, size: 14 });
  card(s, 7.7, 4.0, 5.03, 2.8, 'Cost og ulemper', 'Hver forespørgsel rammer hver shard; resharding betyder at flytte buckets; word-ids er 64-bit hashes (bigint); flere databaser at tage backup af og monitorere.', { accent: HEX.accent5, size: 14 });
}

{
  const s = content('Rolling updates og rollback',
    'Rolling updates bruger maxSurge 1 og maxUnavailable 0 med readiness probes, så de gamle pods bliver ved med at servere, mens en ny starter. revisionHistoryLimit er 5, og hver release er annoteret med en change cause. Demoen releaser et image-tag, der ikke findes: den nye pod bliver aldrig Ready, de gamle pods bliver i Servicen, 253 af 253 requests under den dårlige release gav 200, og én kommando rullede tilbage. Schema-noten: indexeren dropper og genskaber tabellerne, så hvis en release ændrede schemaet, så rul API\'en tilbage og kør indexeren igen.');
  const text1 = [
    '=== 1. Bad release: image tag that does not exist',
    'search-api-854b459d86-dbdkc   0/1   ErrImageNeverPull',
    'search-api-d947c8b47-p6j99    1/1   Running',
    'search-api-d947c8b47-xsg24    1/1   Running',
    'As expected: the rollout does not complete.',
    '',
    '=== 2. Did users notice?   253 requests: 253 x 200',
    '',
    '=== 3. Roll back:  deployment.apps/search-api rolled back',
    '',
    '=== 4. History (change causes)',
    'REVISION  CHANGE-CAUSE',
    '9         demo: release ...:does-not-exist (broken on purpose)',
    '10        rollback: back to ...:1.0.1',
  ].join('\n');
  terminal(s, text1, 0.6, 1.4, 7.4, 5.3, 12);
  bullets(s, [
    ['Strategi:', 'RollingUpdate, maxSurge 1, maxUnavailable 0, readiness probes på /healthz.'],
    ['Historik:', 'revisionHistoryLimit 5, change-cause på hver release.'],
    ['Barriere:', 'en pod, der ikke er Ready, får aldrig trafik.'],
    ['Schema:', 'rul API\'en tilbage og kør indexeren igen sammen.'],
    ['Grænse:', 'ikke testet under rigtig brugertrafik; kan ikke fange en release, der starter men er forkert (det dækker flaget).'],
  ], { x: 8.3, y: 1.4, w: 4.43, h: 5.3, fontSize: 14 });
}

// ======================================================================
// DEL 5: beslutninger, grænser, spørgsmål
// ======================================================================
newSection('Beslutninger og spørgsmål');
divider('Beslutninger, grænser og spørgsmål', 'Valgene bag systemet, hvad der ikke er gjort, og de spørgsmål, jeg skal være klar til.', 'Backup-sektion: forbered de 15-20 minutters spørgsmål.');

{
  const s = content('Beslutninger og hvorfor',
    'Hver beslutning har en grund, en cost og et produktionsalternativ; den fulde tekst står i k8s/DECISIONS.md. Læs grundene igennem før eksamen og ret dem, du ikke selv ville sige, for du skal forsvare dem.');
  table(s, ['Beslutning', 'Hvorfor', 'I produktion'], [
    ['PostgreSQL i clusteret', 'Én laptop; selvstændig demo; load testen kan måle den', 'En managed PostgreSQL, pinnede images, rigtige backups'],
    ['Plain manifests + OpenTelemetry, ikke guidens Helm-charts', 'Én collector, så backends kan skiftes; fire små manifests er lette at forklare', 'Chartsene, plus Alertmanager og længere retention'],
    ['hostPath-volume til dokumenterne', 'Det simpleste volume, begge pods kan læse på én node', 'Object storage eller et delt volume'],
    ['RabbitMQ til pipelinen', 'Nævnt i eksamen; competing consumers og dead letters passer til opgaven', 'En klynget broker med persistente queues'],
    ['Søgning synkron, indexing asynkron', 'En bruger venter på søgning; ingen venter på ét dokument', 'Det samme; søgeagenter kunne være endnu en consumer'],
    ['Ingen CPU-limit på PostgreSQL', 'En limit på 1 CPU throttlede den og skjulte pipeline-scalingen', 'Limits sat ud fra målinger, med headroom'],
    ['Shard indexet pr. dokument; word-ids fra en hash', 'Reads dominerer, og de langsomme forespørgsler er almindelige ord, som kun document sharding deler; en hash giver et ord det samme id på hver shard', 'En bucket-tabel til at flytte buckets, read replicas pr. shard, shard-aware alerts'],
  ], { x: 0.6, y: 1.45, w: 12.13, colW: [3.5, 5.0, 3.63], rowH: [0.4, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.8], fontSize: 13 });
}

{
  const s = content('Scaling cube anvendt',
    'X er kloning, Y er at splitte kode eller data efter funktion, Z er at splitte efter request eller efter data af samme type. API\'en er klonet (x). Indexing er splittet i services (y), og hvert trin er klonet (x). Database-z-axis er kun et design.');
  table(s, ['Akse', 'Search API', 'Indexing', 'Data'], [
    ['X: klon', '2 identiske pods bag en Service', 'Tokenizers og writers klones uafhængigt', 'Read replicas dokumenteret, ikke valgt'],
    ['Y: split efter funktion', 'GUI og API er separate services', 'Crawler, tokenizer, writer er separate services forbundet af køer', '(ikke relevant)'],
    ['Z: split efter data', 'Ikke anvendt', 'Ikke anvendt', 'Sharding pr. dokument: to PostgreSQL-shards, router i API\'en'],
  ], { x: 0.6, y: 1.5, w: 12.13, colW: [2.2, 3.1, 3.7, 3.13], rowH: [0.45, 1.1, 1.1, 1.1], fontSize: 14 });
  text(s, 'Modul 3 y-scale-køreplan: interface og factory, kopiér koden bag en API, proxy den. Søgelogikken ligger bag ISearchService, og GUI\'en kalder den over HTTP, så de første trin er på plads; pipeline-trinnene bruger beskeder i stedet for en API og en proxy.', { x: 0.6, y: 5.9, w: 12.1, h: 1.0, fontSize: 15 });
}

{
  const s = content('Hvad der ikke er gjort',
    'Vær ærlig om hullerne; censor finder dem. Hvert har en grund og et næste skridt.');
  bullets(s, [
    ['Sharding:', 'bygget med to shards og faste buckets; en ny shard betyder at ændre shard-listen og reindexe, og database-metrics har endnu ikke et shard-label.'],
    ['Alertmanager:', 'alerts vises på Prometheus-siden og dashboardet; ingen bliver underrettet.'],
    ['RabbitMQ:', 'én pod, ingen persistence; en genstart under en kørsel er ikke testet (Jobbet ville stoppe efter to minutter uden fremdrift).'],
    ['Automatisk trigger for ét dokument:', 'opdateringen startes i hånden (submit-document.sh); intet overvåger mappen, og dokumentet sammenlignes ikke med den gemte version først.'],
    ['Søgning under en reindex:', 'ufuldstændig, så API\'en stoppes først; et rigtigt system ville bytte et nyt sæt tabeller ind.'],
    ['Redis-udfald:', 'hver søgning tager cirka 4 s, fordi Redis prøves to gange; en circuit breaker er ikke bygget.'],
    ['Autoscaling:', 'worker-antal sættes i hånden; scaling efter kølængde (KEDA) er næste skridt.'],
    ['Alerts afprøvet:', 'MetricsPipelineDown og ServerErrorRateHigh blev kun tjekket for at loade, ikke bragt til at udløse.'],
    ['Søgeagenter, snippets, score, termnet:', 'fravalgt med vilje.'],
  ], { x: 0.6, y: 1.4, w: 12.1, h: 5.4, fontSize: 16, paraSpaceAfter: 10 });
}

{
  const s = content('Sandsynlige spørgsmål, og hvor svarene er',
    'Brug det som en repetitionsliste. Svar-kolonnen er den korte version; de nævnte filer har detaljerne.');
  table(s, ['Spørgsmål', 'Kort svar', 'Hvor'], [
    ['Hvorfor Redis, hvad caches, og hvad sker der, når den dør?', 'Cache-aside, 1 min sliding + 5 min absolut, 64 MB LRU; ved fejl falder API\'en tilbage til PostgreSQL (langsommere, ikke ødelagt)', 'k8s/CACHING.md'],
    ['Hvad var flaskehalsen, og hvordan ved du det?', 'Database-stien; og en CPU-limit på databasen throttlede den (884 af 4.045 perioder)', 'k8s/PERFORMANCE-TEST.md'],
    ['Hvordan scaler databasen på z-axis, og hvorfor pr. dokument?', 'Bygget: to shards, et dokument går til den shard, dets url hasher til; hver søgning fanner ud og merges. Pr. dokument, fordi de langsomme forespørgsler er almindelige ord, og kun det deler dem', 'k8s/DATABASE-SCALING.md'],
    ['Hvorfor en message bus, og hvorfor RabbitMQ?', 'Afkobler trin, scaler dem hver for sig, overlever worker-crashes; RabbitMQ er nævnt i eksamen', 'k8s/INDEXING-PIPELINE.md'],
    ['Hvad hvis en worker dør, eller en besked er dårlig?', 'Redelivery plus idempotente writes; ét retry så dead-letter; testet live', 'k8s/INDEXING-PIPELINE.md'],
    ['Secrets mod ConfigMaps?', 'Secrets er base64, ikke krypteret; genereret af start.sh, aldrig i git', 'c4reference/ decision log'],
    ['Hvorfor er dokumentvolumet en hostPath?', 'Det simpleste på én node; produktion ville bruge object storage eller et delt volume', 'k8s/DECISIONS.md'],
    ['Hvordan ved du, at noget er galt?', '9 alert rules, Grafana-dashboard; ingen Alertmanager, så ingen underrettes', 'k8s/README.md, Alerting'],
  ], { x: 0.6, y: 1.4, w: 12.13, colW: [3.9, 6.0, 2.23], rowH: [0.38, 0.56, 0.56, 0.56, 0.56, 0.56, 0.56, 0.56, 0.56], fontSize: 12 });
}

{
  const s = content('Tal at huske',
    'Et snydeark. Vid, hvor hvert tal kommer fra.');
  const stats = [
    ['556', 'req/s ved 16 workers, cache on (p95 42 ms)'],
    ['0', 'fejl i 68.325 requests'],
    ['80 %', 'cache hit ratio (55.233 hits, 13.951 misses)'],
    ['+7 %', 'throughput fra cachen, når databasen er sund'],
    ['24,6 → 8,4 s', 'fuld reindex med 1+1 mod 8+8 workers (én database; to shards: 51 → 14 s med 1+1 mod 4+4)'],
    ['1,5 mod 15 ms', 'pr. dokument: tokenizer mod writer, to shards (writer 9,6 ms med én database)'],
    ['1.461 + 1.573', 'dokumenter på shard 0 + shard 1 (3.034; 462.828 occurrences)'],
    ['4 s', 'pr. søgning med Redis nede (og stadig ingen fejl)'],
  ];
  const accents = [C.accent1, C.accent4, C.accent6, C.accent5, C.accent3, C.accent1, C.accent5, C.accent4];
  stats.forEach((st, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    stat(s, 0.6 + col * 3.07, 1.6 + row * 2.6, 2.9, st[0], st[1], accents[i], i >= 4 ? 30 : 44);
  });
}

{
  const s = content('Hvor alting er',
    'Syv repositories under github.com/searchv2. searchv2-repositoriet rummer deployment, dokumentationen og dette deck; hvert projekt har sit eget repository med sine tests under tests/.');
  table(s, ['Repository / mappe', 'Indhold'], [
    ['searchv2', 'k8s/ (manifests, start.sh, docs), uml/, c4reference/, BACKLOG.md, presentation/'],
    ['search-api', 'ASP.NET Core search API (Core, Application, Infrastructure, Api) og tests/SearchAPI.Tests'],
    ['blazor-client-gui', 'Blazor Server-GUI og tests/BlazorClientGui.Tests'],
    ['indexer', 'Indexeren: batch-tilstand og pipeline-rollerne, med tests/Indexer.Tests'],
    ['load-balancer', 'Egen load balancer (kun docker compose) og dens tests'],
    ['search-utilities, console-search', 'Delt søgemodel og tokenizer; konsolklient (uden for scope)'],
  ], { x: 0.6, y: 1.45, w: 12.13, colW: [3.5, 8.63], rowH: [0.4, 0.65, 0.65, 0.65, 0.65, 0.65, 0.65], fontSize: 14 });
  text(s, [
    { text: 'Start: ', options: { bold: true } },
    { text: './k8s/start.sh   ', options: {} },
    { text: 'Tests: ', options: { bold: true } },
    { text: 'python3 k8s/test-start.py · python3 k8s/smoke-test.py · dotnet test i hvert repository', options: {} },
  ], { x: 0.6, y: 6.1, w: 12.1, h: 0.6, fontSize: 14 });
}

{
  const s = content('Find det: kopier, scaling og rollouts',
    'Lærerne vil spørge, hvor noget er defineret. Dette slide og de næste to svarer på det, med filen og linjerne. Linjerne blev læst den 28. november 2026 og flytter sig, hvis en fil redigeres, så hver række nævner også den nøgle, man kan søge efter. To kopier af search-API\'en: apps.yaml, replicas 2 på linje 7, bag en ClusterIP Service på linje 99 til 109. Rolling update uden nedetid: strategy, linje 92 til 96, maxSurge 1 og maxUnavailable 0. De tre probes er på linje 31 til 44. Hver pod har requests og en memory-limit og med vilje ingen CPU-limit på PostgreSQL og workers. To tokenizers og to writers er replicas 2 i indexer.yaml, linje 84 og 149; shard-hostene er variablen SEARCH_DB_SHARD_HOSTS i tre filer, og start.sh installerer én Helm release pr. shard på linje 93 til 96.');
  table(s, ['Hvad du bliver spurgt om', 'Fil', 'Linjer og nøglen at søge efter'], [
    ['To kopier af search-API\'en', 'k8s/apps.yaml', '7  replicas: 2 (Deployment search-api, 2-96); Service 99-109'],
    ['Rolling update, ingen nedetid', 'k8s/apps.yaml', '92-96  strategy: RollingUpdate, maxSurge 1, maxUnavailable 0'],
    ['Health checks', 'k8s/apps.yaml', '31-44  readiness, liveness, startup probes (blazor: 142-155)'],
    ['CPU- og memory-requests, limits', 'k8s/apps.yaml, indexer.yaml, redis.yaml, rabbitmq.yaml, postgresql/custom-values.yaml', 'apps 24-29; indexer 61, 136, 199; redis 26-31; rabbitmq 52-57; postgresql 34-39'],
    ['2 tokenizers og 2 writers', 'k8s/indexer.yaml', '84 og 149  replicas: 2; Jobbet (trin 1) er 6-11'],
    ['To database-shards', 'k8s/start.sh, apps.yaml, indexer.yaml', 'start.sh 93-96 (én release pr. shard); SEARCH_DB_SHARD_HOSTS: apps 68, indexer 31 og 167'],
    ['Redis og RabbitMQ: én pod hver', 'k8s/redis.yaml, rabbitmq.yaml', 'redis 7, rabbitmq 20  replicas: 1 (ikke scalet ud: DECISIONS.md 128)'],
    ['Scale et trin i hånden', 'k8s/INDEXING-PIPELINE.md', '77  „Run it“: kubectl scale deployment/indexer-writer --replicas=4'],
    ['Selve clusteret', 'k8s/start.sh', '33  minikube start: 4 CPUs, 6 GiB, én node'],
  ], { x: 0.6, y: 1.4, w: 12.13, colW: [3.1, 3.6, 5.43], rowH: [0.34, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], fontSize: 11 });
  caption(s, 'Linjer læst 2026-11-28. Er en fil flyttet, så søg efter nøglen i sidste kolonne.', 0.6, 6.78, 12.1);
}

{
  const s = content('Find det: volumes, config, secrets og porte',
    'Hvor de mountede volumes og konfigurationen er. Dokumentmappen er et hostPath-volume: apps.yaml mounter det read-only ind i API\'en på linje 47 til 50 og definerer det på linje 84 til 88, peget på slash data slash searchv2-docs på noden; indexer-Jobbet og tokenizeren gør det samme i indexer.yaml; writeren behøver ingen filer. start.sh kopierer dokumenterne over på noden på linje 107 og 108. Hvorfor en hostPath, og hvad produktion ville bruge, står i DECISIONS.md linje 101. PostgreSQL får en PersistentVolumeClaim på 2 GiB fra Helm-værdierne, linje 28 og 29, så data overlever en pod-udskiftning. Redis og RabbitMQ har med vilje ingen persistence: Redis er kun en cache, og RabbitMQ-køerne ligger på en emptyDir, linje 75 og 76, som jeg anfører som en grænse. Feature-flaget er en ConfigMap mountet som en fil på slash config, så det kan ændres uden restart. Passwords er Secrets oprettet af start.sh og læst med secretKeyRef; de er ikke i repositoriet.');
  table(s, ['Hvad du bliver spurgt om', 'Fil', 'Linjer og nøglen at søge efter'], [
    ['Dokumentmappe, mountet read-only', 'k8s/apps.yaml, indexer.yaml', 'apps 47-50 mount, 84-88 volume (hostPath /data/searchv2-docs); indexer 21-24, 59-60 (Job), 96-99, 134-135 (tokenizer); writeren har ingen'],
    ['Hvorfor hostPath, og produktionssvaret', 'k8s/DECISIONS.md', '101  „The document volume is a hostPath“'],
    ['Kopiering af dokumenterne over på noden', 'k8s/start.sh', '107-108  minikube cp, så tar ind i /data/searchv2-docs'],
    ['Database-storage, der overlever genstart', 'k8s/postgresql/custom-values.yaml', '28-29  persistence.size: 2Gi (en PVC); installeret pr. shard i start.sh 93-96'],
    ['Ingen persistence, med vilje', 'k8s/redis.yaml, rabbitmq.yaml', 'redis 22  --save "" --appendonly no; rabbitmq 75-76  emptyDir'],
    ['Feature flag mountet som en fil', 'k8s/feature-flags.yaml, apps.yaml', 'flags 1-9 (hvordan man skifter); apps 52-54 mount på /config, 89-91 volume'],
    ['Secrets (passwords)', 'k8s/start.sh, postgresql/custom-values.yaml', 'oprettet: grafana 49, redis 58, rabbitmq 68, postgresql 75 og 83; brugt: secretKeyRef (apps 72, 79), existingSecret (values 12)'],
    ['Namespaces, services, porte', 'k8s/namespaces.yaml, apps.yaml, start.sh', 'namespaces 1-29; search-api ClusterIP 99-109; blazor NodePort 174-184; port-forwards start.sh 131-136'],
    ['Alerts og scrape targets', 'k8s/observability/alerts.yaml, prometheus.yaml', 'alerts: ni rules, 9-67; scrape targets: prometheus 9-13 (to PostgreSQL-shards); dashboard: observability/searchv2.json, paneler 22-30 er shard-sektionen'],
  ], { x: 0.6, y: 1.3, w: 12.13, colW: [3.0, 3.1, 6.03], rowH: [0.34, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], fontSize: 11 });
  caption(s, 'Linjer læst 2026-11-28. Er en fil flyttet, så søg efter nøglen i sidste kolonne.', 0.6, 6.78, 12.1);
}

{
  const s = content('Find det: kode og dokumenter',
    'Koden og dokumenterne bag påstandene. Sharding: reglerne ligger i search-utilities, ShardRouter og WordId, fordi indexeren og API\'en skal være enige. Writeren router et dokument til dets shard i ShardedDocumentWriter, linje 31 til 42, og API\'en fanner en søgning ud i ShardedDocumentIndex, linje 32 til 41. Den idempotente write, som gør en gentaget besked harmløs, er PostgresDocumentWriter linje 35 til 76: slå dokumentet op på url, slet dets gamle occurrences, indsæt igen. Rollerne i indexer-imaget er case-grenene i Program.cs. Cache-levetiden, et minut sliding og fem minutter absolut, står i SearchController linje 28 og 29. For grundene bag et valg, dokumenterne: DECISIONS.md har ét afsnit pr. beslutning, DATABASE-SCALING.md sharding, INDEXING-PIPELINE.md pipelinen, og k8s-README\'en procedurerne.');
  table(s, ['Hvad du bliver spurgt om', 'Fil', 'Linjer og nøglen at søge efter'], [
    ['Hvordan et dokument vælger en shard; ids', 'search-utilities/ShardRouter.cs, WordId.cs', 'ShardRouter 17-49 (ShardFor, TagDocumentId); WordId 16'],
    ['Writes går til den shard, der ejer dem', 'indexer/Infrastructure/Persistence/ShardedDocumentWriter.cs', '31-42  Write; registreret i Infrastructure/DependencyInjection.cs 26'],
    ['En søgning går til hver shard', 'SearchAPI/Infrastructure/Persistence/ShardedDocumentIndex.cs', '32-41  GetDocuments, FanOut 66; registreret i Infrastructure/DependencyInjection.cs 16-20'],
    ['At gentage en besked er harmløst', 'indexer/Infrastructure/Persistence/PostgresDocumentWriter.cs', '35-76  Write: ON CONFLICT (url) ved 47, slet gamle occurrences ved 58'],
    ['Indexer-rollerne', 'indexer/Program.cs', '51-78  case batch, pipeline, tokenizer, writer, submit'],
    ['Cache-levetid, flag til at slå den fra', 'SearchAPI/Api/Controllers/SearchController.cs; k8s/feature-flags.yaml', 'controller 28-29 (1 min sliding, 5 min absolut); flags 1-5'],
    ['Grundene til hver beslutning', 'k8s/DECISIONS.md', 'afsnit ved 12, 27, 61, 80, 101, 115, 128 (principper, database, async, manifests, volume, build vs buy, Redis)'],
    ['Sharding og pipelinen i dybden', 'k8s/DATABASE-SCALING.md, INDEXING-PIPELINE.md', 'scaling: z-axis 33, dashboard-tal 122, opsummering 156; pipeline: beslutninger 43, kørsel 77, to-shard-resultater 132, ét dokument 166, metrics 204, fejl 232'],
    ['Procedurer: reindex, rollback, alerts', 'k8s/README.md', 'Alerting 539, Reindex safely 563, Updates and rollback 597, Troubleshooting 694'],
  ], { x: 0.6, y: 1.4, w: 12.13, colW: [3.0, 4.1, 5.03], rowH: [0.34, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], fontSize: 11 });
  caption(s, 'Linjer læst 2026-11-28. Er en fil flyttet, så søg efter nøglen i sidste kolonne.', 0.6, 6.78, 12.1);
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT);
})();
