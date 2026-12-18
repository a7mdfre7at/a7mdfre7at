#!/usr/bin/env node
// Builds the artwork for the profile README: every SVG in assets/ and the
// library card grid in README.md.
//
//   node tools/build.mjs            rebuild from the saved snapshots
//   node tools/build.mjs --refresh  pull fresh numbers from NuGet and GitHub
//                                   first (GitHub needs the `gh` CLI, signed in)

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = join(ROOT, 'assets');
const NUGET_SNAPSHOT = join(ROOT, 'tools', 'nuget-snapshot.json');
const GITHUB_SNAPSHOT = join(ROOT, 'tools', 'github-snapshot.json');
const README = join(ROOT, 'README.md');

const OWNER = 'a7mdfre7at';
const W = 880;
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,'Cascadia Code','SF Mono',SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";

const C = {
  bg: '#0D0D1A', panel: '#15152A', line: '#2A2A45',
  text: '#EDEDF7', soft: '#C3C7E3', mute: '#8E93B5',
  indigo: '#818CF8', violet: '#C084FC', pink: '#F472B6',
  cyan: '#22D3EE', green: '#34D399', amber: '#FBBF24',
};

// ───────────────────────────── content ─────────────────────────────

const TYPED = [
  'Building scalable enterprise solutions',
  'Crafting clean & maintainable code',
  'Passionate about distributed systems',
];

const FOCUS = [
  { icon: '🔭', title: 'Exploring', color: C.cyan, items: ['Model Context Protocol (MCP)', 'Microservices patterns', 'Distributed caching'] },
  { icon: '🛠️', title: 'Building', color: C.violet, items: ['NightShift background jobs', 'Docker best practices', 'Open-source libraries'] },
  { icon: '📚', title: 'Learning', color: C.pink, items: ['AI / ML with .NET', 'Cloud-native architecture', 'Event-driven systems'] },
];

const STACK = [
  { icon: '💜', title: 'Primary stack', items: [['C# 15', '#A78BFA'], ['.NET 11', '#8B7BFF'], ['ASP.NET Core', '#8B7BFF'], ['Roslyn', '#C084FC']] },
  { icon: '🗄️', title: 'Data & persistence', items: [['PostgreSQL', '#5B9BF0'], ['SQL Server', '#F26B6B'], ['Redis', '#FF6B5E'], ['MongoDB', '#5BC27A'], ['EF Core', '#A78BFA']] },
  { icon: '📨', title: 'Messaging & APIs', items: [['RabbitMQ', '#FF9447'], ['GraphQL', '#F45DB5'], ['gRPC', '#5CC3CF'], ['REST API', '#2DD4BF']] },
  { icon: '🐳', title: 'DevOps & cloud', items: [['Docker', '#45AEF7'], ['GitHub Actions', '#6AA8FF'], ['Azure', '#3BA5FF'], ['Linux', '#FCC624'], ['Nginx', '#3CCB7F']] },
  { icon: '🧪', title: 'Testing & quality', items: [['xUnit', '#A78BFA'], ['SonarQube', '#6FC1EE']] },
];

// One card per library family. `id` is the core NuGet package; every package
// whose id starts with `id.` is counted into the same family.
const FAMILIES = [
  { id: 'Masterly.NonEmptyList', glyph: '[1+]', colors: ['#6366F1', '#22D3EE'], blurb: 'Proof-carrying collections: a list the type system guarantees has at least one element.' },
  { id: 'Masterly.BusinessRules', glyph: 'if', colors: ['#F59E0B', '#EF4444'], blurb: 'A clean, composable business rule engine: sync and async rules, rule groups and explain trees.' },
  { id: 'Masterly.FluentRegex', glyph: '.*', colors: ['#EC4899', '#8B5CF6'], blurb: 'A fluent, immutable API for building, proving and testing regular expressions.' },
  { id: 'Masterly.Hash', glyph: '#', colors: ['#10B981', '#06B6D4'], blurb: "Password hashing you can't get wrong: Argon2id, upgrade-on-login and peppers with key rotation." },
  { id: 'Masterly.NightShift', glyph: '🌙', colors: ['#4338CA', '#A855F7'], blurb: 'Background jobs that work the night shift: fire-and-forget, delayed and recurring, with a dashboard.' },
  { id: 'Masterly.Specification', glyph: '&&', colors: ['#0EA5E9', '#6366F1'], blurb: 'The specification pattern: named, reusable, combinable and testable filters.' },
  { id: 'Masterly.Extensions.Core', glyph: '++', colors: ['#F472B6', '#FB923C'], blurb: 'Dependency-free extension methods for strings, collections, dates, tasks and more.' },
  { id: 'Masterly.AssembliesScanner', glyph: 'dll', colors: ['#14B8A6', '#84CC16'], blurb: 'Find, inspect and check .NET assemblies from metadata, without loading them first.' },
  { id: 'Masterly.Autofac.DependenciesScanner', glyph: 'DI', colors: ['#A855F7', '#EC4899'], blurb: 'Assembly scanning and decoration extensions for Autofac.' },
  { id: 'Masterly.DependencyInjection.Abstraction', glyph: 'I<>', colors: ['#64748B', '#38BDF8'], blurb: 'Marker interfaces for the Autofac assembly scanner.' },
];

const PRINCIPLES = [
  ['✨', 'Clean', 'Architecture', C.indigo],
  ['🔷', 'SOLID', 'Principles', C.cyan],
  ['🧪', 'Test-Driven', 'Development', C.green],
  ['📦', 'Domain-Driven', 'Design', C.violet],
  ['⚡', 'Async / Await', 'Patterns', C.amber],
  ['🔄', 'CQRS &', 'Event Sourcing', C.pink],
  ['📝', 'Self-Documenting', 'Code', C.cyan],
  ['🎨', 'Composition', 'over Inheritance', C.violet],
];

const FUN_FACT = ['When I play sniper games, I keep myself silent', "so the enemy soldiers can't hear me. 🎮🤫"];

// ───────────────────────────── helpers ─────────────────────────────

const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (value) => Math.round(value * 100) / 100;
const compact = (value) => (value >= 1000 ? `${(value / 1000).toFixed(1)}K` : String(value));
const grouped = (value) => value.toLocaleString('en');
const slugOf = (id) => id.replace('Masterly.', '').replace(/\./g, '-').toLowerCase();

// Rough advance width of a string in a system sans font, for laying out pills.
function textWidth(text, size) {
  let em = 0;
  for (const ch of text) {
    if (ch.codePointAt(0) > 0x2190) em += 1.3;
    else if (" .,:;'|il·!/".includes(ch)) em += 0.31;
    else if ('mwMW'.includes(ch)) em += 0.86;
    else if (/[A-Z0-9#&]/.test(ch)) em += 0.67;
    else em += 0.55;
  }
  return em * size;
}

function wrap(text, limit) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const current = lines[lines.length - 1];
    if (current && current.length + word.length + 1 > limit) lines.push(word);
    else lines[lines.length - 1] = current ? `${current} ${word}` : word;
  }
  return lines;
}

const BASE_CSS = `
text{font-family:${SANS};fill:${C.text}}
.mono{font-family:${MONO}}
.soft{fill:${C.soft}}.mute{fill:${C.mute}}
.up{animation:up .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

const AURORA = `<linearGradient id="aurora" x1="0" x2="1"><stop offset="0" stop-color="${C.indigo}"/><stop offset=".55" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.pink}"/></linearGradient>`;

function svg({ width = W, height, label, body, css = '', defs = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<style>${BASE_CSS}${css}</style>
<defs>${AURORA}${defs}</defs>
${body}
</svg>
`;
}

const shell = (width, height, radius = 20) =>
  `<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="${C.bg}" stroke="${C.line}"/>`;

// A glowing, slowly drifting colour field clipped to a rounded card.
function auroraField(width, height, blobs, radius = 24) {
  const defs = `<clipPath id="card"><rect width="${width}" height="${height}" rx="${radius}"/></clipPath>
<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="62"/></filter>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.2" fill="#fff" fill-opacity=".07"/></pattern>
<linearGradient id="shade" x1="0" x2="1"><stop offset="0" stop-color="${C.bg}" stop-opacity=".82"/><stop offset=".7" stop-color="${C.bg}" stop-opacity=".15"/></linearGradient>`;
  const body = `<g clip-path="url(#card)">
<rect width="${width}" height="${height}" fill="${C.bg}"/>
<g filter="url(#blur)">${blobs.map(([cx, cy, r, color, opacity], i) =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="${opacity}" class="blob b${i % 4}"/>`).join('')}</g>
<rect width="${width}" height="${height}" fill="url(#dots)"/>
<rect width="${width}" height="${height}" fill="url(#shade)"/>
</g>
<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="none" stroke="#fff" stroke-opacity=".12"/>`;
  const css = `
.blob{animation:drift 16s ease-in-out infinite alternate}
.b1{animation-duration:21s;animation-direction:alternate-reverse}.b2{animation-duration:26s}.b3{animation-duration:19s;animation-direction:alternate-reverse}
@keyframes drift{from{transform:translate(-26px,-14px)}to{transform:translate(34px,22px)}}`;
  return { defs, body, css };
}

// A row of glass pills; returns the markup for labels laid out left to right.
function glassPills(labels, x, y) {
  let cursor = x;
  return labels.map((label) => {
    const width = Math.round(textWidth(label, 13) + 30);
    const pill = `<rect x="${cursor}" y="${y}" width="${width}" height="30" rx="15" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".16"/>
<text x="${cursor + width / 2}" y="${y + 20}" text-anchor="middle" font-size="13" font-weight="600" class="soft">${esc(label)}</text>`;
    cursor += width + 10;
    return pill;
  }).join('');
}

// ───────────────────────────── hero ─────────────────────────────

const TYPE_CELL = 10.2; // width of one typed character, enforced with textLength
const TYPE_SLOT = 5; // seconds each phrase owns: type, hold, erase

function typedLine(x, y) {
  const total = TYPED.length * TYPE_SLOT;
  const at = (seconds) => n(seconds / total).toFixed(4);
  return TYPED.map((phrase, index) => {
    const count = [...phrase].length;
    const start = index * TYPE_SLOT;
    const steps = index ? [[0, 0]] : [];
    for (let i = 0; i <= count; i++) steps.push([start + (i / count) * 1.6, i]);
    for (let i = count - 1; i >= 0; i--) steps.push([start + 4 + ((count - i) / count) * 0.6, i]);
    const keyTimes = steps.map(([seconds]) => (seconds / total).toFixed(4)).join(';');
    const widths = steps.map(([, chars]) => n(chars * TYPE_CELL)).join(';');
    const carets = steps.map(([, chars]) => n(x + chars * TYPE_CELL + 3)).join(';');
    const shown = index
      ? `values="0;1;0" keyTimes="0;${at(start)};${at(start + TYPE_SLOT)}"`
      : `values="1;0" keyTimes="0;${at(TYPE_SLOT)}"`;
    const loop = `dur="${total}s" repeatCount="indefinite" calcMode="discrete"`;
    return `<clipPath id="type${index}"><rect x="${x}" y="${y - 17}" width="${index ? 0 : n(count * TYPE_CELL)}" height="24"><animate attributeName="width" values="${widths}" keyTimes="${keyTimes}" ${loop}/></rect></clipPath>
<g opacity="${index ? 0 : 1}"><animate attributeName="opacity" ${shown} ${loop}/>
<text x="${x}" y="${y}" class="mono" font-size="17" fill="#A5F3FC" textLength="${n(count * TYPE_CELL)}" lengthAdjust="spacing" clip-path="url(#type${index})">${esc(phrase)}</text>
<rect x="${n(x + count * TYPE_CELL + 3)}" y="${y - 15}" width="9" height="19" rx="1.5" fill="${C.pink}" class="caret"><animate attributeName="x" values="${carets}" keyTimes="${keyTimes}" ${loop}/></rect>
</g>`;
  }).join('');
}

function orbit(cx, cy) {
  const tilt = 18;
  const rings = [[72, 32], [100, 46], [126, 60]];
  const planets = [
    { ring: 0, label: 'C#', color: C.violet, seconds: 8, begin: 0 },
    { ring: 1, label: 'DDD', color: C.cyan, seconds: 13, begin: 0 },
    { ring: 1, label: 'OSS', color: C.pink, seconds: 13, begin: -6.5 },
    { ring: 2, label: 'AI', color: C.amber, seconds: 19, begin: 0 },
    { ring: 2, label: 'MCP', color: C.green, seconds: 19, begin: -9.5 },
  ];
  const track = ([rx, ry]) => `M${-rx} 0a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
  return `<circle cx="${cx}" cy="${cy}" r="52" fill="${C.violet}" opacity=".28" filter="url(#glow)"/>
<g transform="translate(${cx} ${cy}) rotate(${-tilt})">
${rings.map((ring) => `<path d="${track(ring)}" fill="none" stroke="#fff" stroke-opacity=".2" stroke-dasharray="2 6" stroke-linecap="round"/>`).join('')}
</g>
<circle cx="${cx}" cy="${cy}" r="28" fill="url(#core)" stroke="#fff" stroke-opacity=".35"/>
<text x="${cx}" y="${cy + 5.5}" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">.NET</text>
<g transform="translate(${cx} ${cy}) rotate(${-tilt})">
${planets.map((planet) => `<g><g transform="rotate(${tilt})">
<circle r="13.5" fill="${C.panel}" stroke="${planet.color}" stroke-width="1.6"/>
<text y="3.4" text-anchor="middle" font-size="9.5" font-weight="700" fill="${planet.color}">${planet.label}</text>
</g><animateMotion dur="${planet.seconds}s" begin="${planet.begin}s" repeatCount="indefinite" path="${track(rings[planet.ring])}"/></g>`).join('')}
</g>`;
}

function hero(nuget) {
  const height = 330;
  const field = auroraField(W, height, [
    [110, 30, 180, '#4F46E5', 0.6],
    [690, 320, 190, '#DB2777', 0.42],
    [830, 10, 150, '#7C3AED', 0.6],
    [400, 370, 150, '#0891B2', 0.36],
  ]);
  const downloads = nuget.packages.reduce((sum, p) => sum + p.downloads, 0);
  const body = `${field.body}
<g class="up">
<rect x="56" y="44" width="150" height="30" rx="15" fill="#fff" fill-opacity=".08" stroke="#fff" stroke-opacity=".18"/>
<text x="131" y="64" text-anchor="middle" font-size="13" font-weight="600" class="soft">👋  Hello, I'm</text>
</g>
<text x="56" y="138" font-size="58" font-weight="800" letter-spacing="-1.4" class="up" style="animation-delay:.12s"><tspan fill="#fff">Ahmad </tspan><tspan fill="url(#name)">Al-Freihat</tspan></text>
<text x="58" y="174" font-size="17" font-weight="500" class="soft up" style="animation-delay:.24s">.NET Software Engineer  ·  Solution Architect  ·  Open Source Enthusiast</text>
<g class="up" style="animation-delay:.36s">
<text x="58" y="222" class="mono" font-size="17" font-weight="700" fill="${C.pink}">&gt;</text>
${typedLine(80, 222)}
</g>
<g class="up" style="animation-delay:.48s">${glassPills(['📍 Jordan', '💜 C# 15 · .NET 11', `📦 ${nuget.packages.length} NuGet packages`, `⬇️ ${compact(downloads)} downloads`], 56, 256)}</g>
<g class="up" style="animation-delay:.3s">${orbit(752, 146)}</g>`;

  const defs = `${field.defs}
<linearGradient id="name" gradientUnits="userSpaceOnUse" x1="255" x2="575"><stop offset="0" stop-color="${C.indigo}"/><stop offset=".5" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.pink}"/></linearGradient>
<radialGradient id="core" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#C4B5FD"/><stop offset=".6" stop-color="#7C3AED"/><stop offset="1" stop-color="#4C1D95"/></radialGradient>
<filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="16"/></filter>`;
  const css = `${field.css}
.caret{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}`;
  return svg({
    height, body, defs, css,
    label: 'Ahmad Al-Freihat — .NET software engineer, solution architect and open-source enthusiast from Jordan. Building scalable enterprise solutions, crafting clean and maintainable code, passionate about distributed systems.',
  });
}

// ───────────────────────────── about: code card ─────────────────────────────

const INK = {
  comment: '#6B7299', type: '#2AC3DE', keyword: '#BB9AF7', string: '#9ECE6A',
  mark: '#89DDFF', local: '#E0AF68', member: '#C0CAF5', method: '#7AA2F7',
};
const strings = (values) => values.flatMap((value, i) => [
  ...(i ? [['mark', ', ']] : []),
  ['string', `"${value}"`],
]);
const property = (name, ...value) => [['member', `    ${name.padEnd(9)}`], ['mark', '= '], ...value, ['mark', ',']];

const CODE = [
  [['comment', '// about me: strongly typed, explicit as always']],
  [['type', 'Engineer'], ['local', ' ahmad'], ['mark', ' = '], ['keyword', 'new'], ['mark', '()']],
  [['mark', '{']],
  property('Name', ['string', '"Ahmad Al-Freihat"']),
  property('Location', ['string', '"Jordan"']),
  property('Roles', ['mark', '['], ...strings(['Software Engineer', 'Solution Architect', 'Open Source Contributor']), ['mark', ']']),
  property('Life', ['mark', '['], ...strings(['Husband', 'Father', 'Lifelong Learner']), ['mark', ']']),
  property('Mission', ['string', '"Building robust, scalable systems that make developers\' lives easier"']),
  [['mark', '};']],
  [],
  [['keyword', 'await'], ['local', ' ahmad'], ['mark', '.'], ['method', 'BuildSomethingAmazingAsync'], ['mark', '('], ['member', 'cancellationToken'], ['mark', ');']],
];

function aboutCard() {
  const lineHeight = 23;
  const first = 76;
  const height = first + CODE.length * lineHeight + 46;
  const barY = height - 32;
  const lastLine = CODE[CODE.length - 1].reduce((sum, [, text]) => sum + text.length, 0);
  const rows = CODE.map((spans, i) => {
    const y = first + i * lineHeight;
    return `<text x="44" y="${y}" text-anchor="end" class="mono" font-size="12" fill="#4A4F73">${i + 1}</text>
<text x="64" y="${y}" class="mono code" font-size="13.5" xml:space="preserve">${spans.map(([ink, text]) =>
    `<tspan fill="${INK[ink]}"${ink === 'comment' ? ' font-style="italic"' : ''}>${esc(text)}</tspan>`).join('')}</text>`;
  });
  const caretY = first + (CODE.length - 1) * lineHeight;
  const body = `${shell(W, height)}
<path d="M1 44H${W - 1}" stroke="${C.line}"/>
<circle cx="26" cy="22" r="6" fill="#FF5F57"/><circle cx="46" cy="22" r="6" fill="#FEBC2E"/><circle cx="66" cy="22" r="6" fill="#28C840"/>
<rect x="96" y="8" width="118" height="36" fill="${C.panel}"/>
<rect x="96" y="8" width="118" height="2.5" fill="url(#aurora)"/>
<text x="155" y="31" text-anchor="middle" class="mono" font-size="12.5">Ahmad.cs</text>
<text x="${W - 24}" y="27" text-anchor="end" class="mono mute" font-size="12">C# 15 · .NET 11</text>
${rows.join('')}
<rect x="${n(64 + lastLine * 8.13 + 3)}" y="${caretY - 13}" width="8" height="17" rx="1.5" fill="${C.pink}" class="caret"/>
<path d="M1 ${barY}H${W - 1}" stroke="${C.line}"/>
<circle cx="26" cy="${barY + 16}" r="4" fill="${C.green}"/>
<text x="38" y="${barY + 20.5}" class="mono soft" font-size="11.5">0 errors · 0 warnings</text>
<text x="${W - 24}" y="${barY + 20.5}" text-anchor="end" class="mono mute" font-size="11.5">master · UTF-8 · Ln ${CODE.length}</text>`;
  const css = `
.code{white-space:pre}
.caret{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}`;
  return svg({
    height, body, css,
    label: 'About me, written as C#: name Ahmad Al-Freihat; location Jordan; roles software engineer, solution architect, open source contributor; life husband, father, lifelong learner; mission building robust, scalable systems that make developers’ lives easier.',
  });
}

// ───────────────────────────── focus ─────────────────────────────

function focusCards() {
  const height = 196;
  const width = 280;
  const cards = FOCUS.map((group, i) => {
    const x = i * (width + 20);
    return `<g class="up" style="animation-delay:${n(i * 0.12)}s">
<rect x="${x + 0.5}" y=".5" width="${width - 1}" height="${height - 1}" rx="18" fill="${C.bg}" stroke="${C.line}"/>
<rect x="${x + 24}" y="0" width="${width - 48}" height="3" rx="1.5" fill="${group.color}"/>
<rect x="${x + 22}" y="24" width="42" height="42" rx="12" fill="${group.color}" fill-opacity=".14" stroke="${group.color}" stroke-opacity=".45"/>
<text x="${x + 43}" y="52" text-anchor="middle" font-size="20">${group.icon}</text>
<text x="${x + 78}" y="51" font-size="18" font-weight="700">${group.title}</text>
${group.items.map((item, k) => `<circle cx="${x + 28}" cy="${98 + k * 28}" r="3.5" fill="${group.color}"/>
<text x="${x + 42}" y="${102.5 + k * 28}" font-size="14" class="soft">${esc(item)}</text>`).join('')}
</g>`;
  });
  const spoken = FOCUS.map((group) => `${group.title}: ${group.items.join(', ')}`).join('. ');
  return svg({ height, body: cards.join(''), label: `Current focus. ${spoken}.` });
}

// ───────────────────────────── tech stack ─────────────────────────────

function stackCard() {
  const rowHeight = 58;
  const height = STACK.length * rowHeight + 20;
  let order = 0;
  const rows = STACK.map((group, i) => {
    const y = 10 + i * rowHeight;
    let x = 246;
    const pills = group.items.map(([label, color]) => {
      const width = Math.round(textWidth(label, 13.5) + 44);
      const pill = `<g class="up" style="animation-delay:${n(order++ * 0.045)}s">
<rect x="${x}" y="${y + 13}" width="${width}" height="32" rx="16" fill="${color}" fill-opacity=".13" stroke="${color}" stroke-opacity=".6"/>
<circle cx="${x + 17}" cy="${y + 29}" r="4.5" fill="${color}"/>
<text x="${x + 29}" y="${y + 33.5}" font-size="13.5" font-weight="600">${esc(label)}</text>
</g>`;
      x += width + 10;
      return pill;
    });
    return `${i ? `<path d="M24 ${y}H${W - 24}" stroke="${C.line}"/>` : ''}
<text x="28" y="${y + 34}" font-size="15">${group.icon}</text>
<text x="56" y="${y + 34}" font-size="14.5" font-weight="700">${esc(group.title)}</text>
${pills.join('')}`;
  });
  const spoken = STACK.map((group) => `${group.title}: ${group.items.map(([label]) => label).join(', ')}`).join('. ');
  return svg({ height, body: shell(W, height) + rows.join(''), label: `Tech stack. ${spoken}.` });
}

// ───────────────────────────── library cards ─────────────────────────────

function familyTotals(nuget) {
  const totals = FAMILIES.map((family) => ({ ...family, packages: 0, downloads: 0, version: '' }));
  const orphans = [];
  for (const p of nuget.packages) {
    const owners = totals.filter((f) => p.id === f.id || p.id.startsWith(`${f.id}.`));
    owners.sort((a, b) => b.id.length - a.id.length);
    const family = owners[0];
    if (!family) {
      orphans.push(p.id);
      continue;
    }
    family.packages++;
    family.downloads += p.downloads;
    if (p.id === family.id) family.version = p.version;
  }
  if (orphans.length) console.warn(`Not in any family (add to FAMILIES): ${orphans.join(', ')}`);
  return totals;
}

function libraryCard(family) {
  const width = 432;
  const height = 172;
  const name = family.id.replace('Masterly.', '');
  const [from, to] = family.colors;
  const stats = [
    `${family.packages} ${family.packages === 1 ? 'package' : 'packages'}`,
    `${compact(family.downloads)} downloads`,
    `v${family.version}`,
  ];
  let x = 20;
  const chips = stats.map((label) => {
    const chipWidth = Math.round(textWidth(label, 12) + 22);
    const chip = `<rect x="${x}" y="130" width="${chipWidth}" height="24" rx="12" fill="#fff" fill-opacity=".06" stroke="#fff" stroke-opacity=".12"/>
<text x="${x + chipWidth / 2}" y="146.5" text-anchor="middle" font-size="12" font-weight="600" class="soft">${label}</text>`;
    x += chipWidth + 8;
    return chip;
  });
  const body = `<g clip-path="url(#card)">
<rect width="${width}" height="${height}" fill="${C.bg}"/>
<circle cx="${width - 20}" cy="-10" r="96" fill="${to}" opacity=".3" filter="url(#soft)"/>
<circle cx="${width + 10}" cy="${height}" r="70" fill="${from}" opacity=".16" filter="url(#soft)"/>
</g>
<rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="18" fill="none" stroke="${C.line}"/>
<rect x="20" y="20" width="46" height="46" rx="13" fill="url(#tile)"/>
<text x="43" y="${family.glyph.codePointAt(0) > 0x2190 ? 50 : 48}" text-anchor="middle" class="mono" font-size="${family.glyph.length > 3 ? 12.5 : 15}" font-weight="700" fill="#fff">${esc(family.glyph)}</text>
<text x="80" y="38" font-size="11.5" font-weight="600" letter-spacing=".08em" class="mute">MASTERLY</text>
<text x="80" y="60" font-size="${name.length > 24 ? 15.5 : 18.5}" font-weight="700">${esc(name)}</text>
<path d="M${width - 34} 36l12 -12m-9 0h9v9" fill="none" stroke="${C.mute}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
${wrap(family.blurb, 58).slice(0, 2).map((line, i) => `<text x="20" y="${94 + i * 19}" font-size="13" class="soft">${esc(line)}</text>`).join('')}
${chips.join('')}`;
  const defs = `<clipPath id="card"><rect width="${width}" height="${height}" rx="18"/></clipPath>
<filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="34"/></filter>
<linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
  const margin = 5;
  return svg({
    width: width + 2 * margin, height: height + 2 * margin, defs,
    body: `<g transform="translate(${margin} ${margin})">${body}</g>`,
    label: `${family.id}: ${family.blurb} ${stats.join(', ')}.`,
  });
}

function suiteMarkup(totals, nuget) {
  const cards = totals.map((family) =>
    `<a href="https://github.com/${OWNER}/${family.id}"><img src="assets/lib-${slugOf(family.id)}.svg" width="49%" alt="${esc(family.id)} — ${esc(family.blurb)}"></a>`);
  const rows = [];
  for (let i = 0; i < cards.length; i += 2) rows.push(cards.slice(i, i + 2).join('\n  '));
  const downloads = nuget.packages.reduce((sum, p) => sum + p.downloads, 0);
  const month = new Date(`${nuget.takenOn}T00:00:00Z`).toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `<p align="center">
  ${rows.join('\n  ')}
</p>

<p align="center">
  <sub>${nuget.packages.length} packages across ${FAMILIES.length} families · ${compact(downloads)} downloads on NuGet as of ${month}</sub>
</p>`;
}

function writeBetween(marker, markup) {
  const start = `<!-- ${marker}:START -->`;
  const end = `<!-- ${marker}:END -->`;
  const readme = readFileSync(README, 'utf8');
  const from = readme.indexOf(start);
  const to = readme.indexOf(end);
  if (from < 0 || to < 0) throw new Error(`README.md is missing the ${start} / ${end} markers`);
  writeFileSync(README, `${readme.slice(0, from + start.length)}\n${markup}\n${readme.slice(to)}`);
}

// ───────────────────────────── analytics ─────────────────────────────

function statsCard(nuget, github) {
  const height = 214;
  const downloads = nuget.packages.reduce((sum, p) => sum + p.downloads, 0);
  const tiles = [
    [grouped(github.contributions.total), 'contributions, last 12 months'],
    [String(nuget.packages.length), 'packages on NuGet'],
    [compact(downloads), 'NuGet downloads'],
    [String(github.stars), `stars across ${github.repos} repositories`],
  ];
  const tileWidth = 196;
  const tileMarkup = tiles.map(([value, caption], i) => {
    const x = 24 + i * (tileWidth + 16);
    return `<g class="up" style="animation-delay:${n(i * 0.1)}s">
<rect x="${x}" y="24" width="${tileWidth}" height="92" rx="14" fill="${C.panel}" stroke="${C.line}"/>
<text x="${x + 18}" y="68" font-size="32" font-weight="800" fill="url(#aurora)">${value}</text>
<text x="${x + 18}" y="96" font-size="12" class="mute">${esc(caption)}</text>
</g>`;
  });

  const barX = 24;
  const barWidth = W - 48;
  let offset = 0;
  let legendX = barX;
  const segments = [];
  const legend = [];
  for (const language of github.languages) {
    const width = (language.share / 100) * barWidth;
    segments.push(`<rect x="${n(barX + offset)}" y="142" width="${n(Math.max(width, 2))}" height="10" fill="${language.color}"/>`);
    offset += width;
    const label = `${language.name} ${language.share.toFixed(1)}%`;
    legend.push(`<circle cx="${legendX + 5}" cy="178" r="5" fill="${language.color}"/>
<text x="${legendX + 16}" y="182.5" font-size="12.5" class="soft">${esc(label)}</text>`);
    legendX += Math.round(textWidth(label, 12.5) + 42);
  }
  const body = `${shell(W, height)}
${tileMarkup.join('')}
<g class="up" style="animation-delay:.45s">
<clipPath id="bar"><rect x="${barX}" y="142" width="${barWidth}" height="10" rx="5"/></clipPath>
<g clip-path="url(#bar)"><rect x="${barX}" y="142" width="${barWidth}" height="10" fill="${C.panel}"/>${segments.join('')}</g>
${legend.join('')}
<text x="${W - 24}" y="182.5" text-anchor="end" font-size="12" class="mute">languages across public repositories</text>
</g>`;
  return svg({
    height, body,
    label: `GitHub and NuGet numbers: ${tiles.map(([value, caption]) => `${value} ${caption}`).join('; ')}. Languages: ${github.languages.map((l) => `${l.name} ${l.share.toFixed(1)}%`).join(', ')}.`,
  });
}

const HEAT = ['#1A1A30', '#3B3C94', '#6D5AE6', '#C05AF0', '#F472B6'];
const heatLevel = (count) => (count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 12 ? 3 : 4);

function contributionCard(github) {
  const height = 206;
  const cell = 12;
  const step = 15;
  const left = 46;
  const top = 50;
  const weeks = [];
  for (const day of github.contributions.days) {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    if (!weeks.length || weekday === 0) weeks.push([]);
    weeks[weeks.length - 1].push({ ...day, weekday });
  }
  const cells = [];
  const months = [];
  let lastMonth = -1;
  let lastLabelAt = -10;
  weeks.forEach((week, column) => {
    const x = left + column * step;
    const month = new Date(`${week[0].date}T00:00:00Z`).getUTCMonth();
    if (month !== lastMonth && column - lastLabelAt >= 3) {
      const name = new Date(`${week[0].date}T00:00:00Z`).toLocaleString('en', { month: 'short', timeZone: 'UTC' });
      months.push(`<text x="${x}" y="${top - 10}" font-size="11" class="mute">${name}</text>`);
      lastLabelAt = column;
    }
    lastMonth = month;
    const squares = week.map((day) =>
      `<rect x="${x}" y="${top + day.weekday * step}" width="${cell}" height="${cell}" rx="3" fill="${HEAT[heatLevel(day.count)]}"/>`);
    cells.push(`<g class="wk" style="animation-delay:${n(column * 0.018)}s">${squares.join('')}</g>`);
  });
  const legendX = W - 24 - 5 * step - 34;
  const body = `${shell(W, height)}
${months.join('')}
<text x="24" y="${top + step + 10}" font-size="10.5" class="mute">Mon</text>
<text x="24" y="${top + 3 * step + 10}" font-size="10.5" class="mute">Wed</text>
<text x="24" y="${top + 5 * step + 10}" font-size="10.5" class="mute">Fri</text>
${cells.join('')}
<text x="24" y="${height - 20}" font-size="12.5" class="soft"><tspan font-weight="700" fill="url(#aurora)">${grouped(github.contributions.total)}</tspan> contributions in the last 12 months</text>
<text x="${legendX - 8}" y="${height - 20}" text-anchor="end" font-size="11" class="mute">Less</text>
${HEAT.map((color, i) => `<rect x="${legendX + i * step}" y="${height - 30}" width="${cell}" height="${cell}" rx="3" fill="${color}"/>`).join('')}
<text x="${W - 24}" y="${height - 20}" text-anchor="end" font-size="11" class="mute">More</text>`;
  const css = `
.wk{animation:wk .5s ease both}
@keyframes wk{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}`;
  return svg({ height, body, css, label: `Contribution calendar: ${grouped(github.contributions.total)} contributions in the last 12 months.` });
}

// ───────────────────────────── principles ─────────────────────────────

function principlesCard() {
  const tileWidth = 205;
  const tileHeight = 108;
  const height = 2 * tileHeight + 20;
  const tiles = PRINCIPLES.map(([icon, first, second, color], i) => {
    const x = (i % 4) * (tileWidth + 20);
    const y = Math.floor(i / 4) * (tileHeight + 20);
    return `<g class="up" style="animation-delay:${n(i * 0.07)}s">
<rect x="${x + 0.5}" y="${y + 0.5}" width="${tileWidth - 1}" height="${tileHeight - 1}" rx="16" fill="${C.bg}" stroke="${C.line}"/>
<rect x="${x + 20}" y="${y + tileHeight - 3}" width="46" height="3" rx="1.5" fill="${color}"/>
<text x="${x + 20}" y="${y + 40}" font-size="22">${icon}</text>
<text x="${x + 20}" y="${y + 68}" font-size="14.5" font-weight="700">${esc(first)}</text>
<text x="${x + 20}" y="${y + 87}" font-size="14.5" font-weight="700" fill="${color}">${esc(second)}</text>
</g>`;
  });
  return svg({
    height, body: tiles.join(''),
    label: `Architecture and principles: ${PRINCIPLES.map(([, first, second]) => `${first} ${second}`).join(', ')}.`,
  });
}

// ───────────────────────────── footer ─────────────────────────────

function footer() {
  const height = 200;
  const field = auroraField(W, height, [
    [140, 180, 170, '#4F46E5', 0.55],
    [740, 0, 170, '#DB2777', 0.4],
    [460, 230, 150, '#7C3AED', 0.5],
    [880, 200, 120, '#0891B2', 0.35],
  ]);
  const wave = (y, amplitude) => {
    let d = `M-220 ${y}q55 ${-amplitude} 110 0`;
    for (let x = -110; x < W + 220; x += 110) d += 't110 0';
    return `${d}V${height}H-220Z`;
  };
  const body = `${field.body}
<g clip-path="url(#card)">
<path d="${wave(168, 16)}" fill="${C.violet}" fill-opacity=".22" class="wave"/>
<path d="${wave(180, 12)}" fill="${C.pink}" fill-opacity=".2" class="wave slow"/>
</g>
<g class="up">
<text x="${W / 2}" y="52" text-anchor="middle" font-size="12.5" font-weight="700" letter-spacing=".18em" fill="${C.amber}">⚡ FUN FACT</text>
<text x="${W / 2}" y="92" text-anchor="middle" font-size="19" font-weight="600">${esc(FUN_FACT[0])}</text>
<text x="${W / 2}" y="120" text-anchor="middle" font-size="19" font-weight="600">${esc(FUN_FACT[1])}</text>
</g>`;
  const css = `${field.css}
.wave{animation:wave 9s linear infinite}
.wave.slow{animation-duration:14s;animation-direction:reverse}
@keyframes wave{to{transform:translateX(220px)}}`;
  return svg({ height, body, defs: field.defs, css, label: `Fun fact: ${FUN_FACT.join(' ')}` });
}

// ───────────────────────────── snapshots ─────────────────────────────

async function refreshNuget() {
  const url = `https://azuresearch-usnc.nuget.org/query?q=owner:${OWNER}&take=200&prerelease=true`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`NuGet search failed: ${response.status}`);
  const { data } = await response.json();
  const snapshot = {
    takenOn: new Date().toISOString().slice(0, 10),
    packages: data
      .map((p) => ({ id: p.id, version: p.version, downloads: p.totalDownloads }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  };
  writeFileSync(NUGET_SNAPSHOT, `${JSON.stringify(snapshot, null, 2)}\n`);
  return snapshot;
}

function refreshGithub() {
  const query = `query { user(login: "${OWNER}") {
    repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100) {
      totalCount
      nodes { stargazerCount languages(first: 10, orderBy: {field: SIZE, direction: DESC}) { edges { size node { name color } } } }
    }
    contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } }
  } }`.replace(/\s+/g, ' ');
  const raw = execFileSync('gh', ['api', 'graphql', '-f', `query=${query}`], { encoding: 'utf8' });
  const { user } = JSON.parse(raw).data;

  const sizes = new Map();
  for (const repo of user.repositories.nodes) {
    for (const { size, node } of repo.languages.edges) {
      const entry = sizes.get(node.name) ?? { name: node.name, color: node.color ?? C.mute, size: 0 };
      entry.size += size;
      sizes.set(node.name, entry);
    }
  }
  const ranked = [...sizes.values()].sort((a, b) => b.size - a.size);
  const totalSize = ranked.reduce((sum, entry) => sum + entry.size, 0);
  const share = (size) => Math.round((size / totalSize) * 1000) / 10;
  const top = ranked.slice(0, 4).map((entry) => ({ name: entry.name, color: entry.color, share: share(entry.size) }));
  const rest = ranked.slice(4).reduce((sum, entry) => sum + entry.size, 0);
  if (rest) top.push({ name: 'Other', color: '#5B6083', share: share(rest) });

  const calendar = user.contributionsCollection.contributionCalendar;
  const snapshot = {
    takenOn: new Date().toISOString().slice(0, 10),
    repos: user.repositories.totalCount,
    stars: user.repositories.nodes.reduce((sum, repo) => sum + repo.stargazerCount, 0),
    languages: top,
    contributions: {
      total: calendar.totalContributions,
      days: calendar.weeks.flatMap((week) =>
        week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount }))),
    },
  };
  writeFileSync(GITHUB_SNAPSHOT, `${JSON.stringify(snapshot)}\n`);
  return snapshot;
}

// ───────────────────────────── main ─────────────────────────────

const refresh = process.argv.includes('--refresh');
const nuget = refresh ? await refreshNuget() : JSON.parse(readFileSync(NUGET_SNAPSHOT, 'utf8'));
const github = refresh ? refreshGithub() : JSON.parse(readFileSync(GITHUB_SNAPSHOT, 'utf8'));
const totals = familyTotals(nuget);

const files = {
  hero: hero(nuget),
  about: aboutCard(),
  focus: focusCards(),
  stack: stackCard(),
  stats: statsCard(nuget, github),
  contributions: contributionCard(github),
  principles: principlesCard(),
  footer: footer(),
};
for (const family of totals) files[`lib-${slugOf(family.id)}`] = libraryCard(family);

mkdirSync(ASSETS, { recursive: true });
for (const [name, markup] of Object.entries(files)) {
  writeFileSync(join(ASSETS, `${name}.svg`), markup);
}
writeBetween('SUITE', suiteMarkup(totals, nuget));
console.log(`Built ${Object.keys(files).length} images: ${nuget.packages.length} packages (NuGet ${nuget.takenOn}), ${github.contributions.total} contributions (GitHub ${github.takenOn})`);
