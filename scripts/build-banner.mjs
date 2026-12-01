#!/usr/bin/env node
// Generates assets/banner-dark.svg and assets/banner-light.svg.
// Edit TEXT below, then run:  node scripts/build-banner.mjs
//
// GitHub shows README images through an <img>, so the SVG must be fully
// self-contained: system fonts only, no scripts, CSS animation is fine.

import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const TEXT = {
  label: 'ON AIR  ·  CH 6G  ·  WIRELESS RESEARCH',
  name: 'Shreya Khisa, Ph.D.',
  line1: 'Postdoctoral fellow in wireless communication',
  line2: 'Memorial University of Newfoundland',
};

// Same palette as shreyakhisa.site (src/styles/global.css).
const THEMES = {
  dark: { bg: '#0B111C', line: '#26334A', grid: 'rgba(127,155,255,.07)', fg: '#E3E9F3', muted: '#93A0B8', accent: '#7F9BFF', signal: '#F0B457' },
  light: { bg: '#F2F4F7', line: '#CBD3DF', grid: 'rgba(43,79,224,.07)', fg: '#0F1A2A', muted: '#56627A', accent: '#2B4FE0', signal: '#C97A12' },
};

const W = 1280;
const H = 340;
const DISPLAY = `'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif`;
const MONO = `ui-monospace, 'SFMono-Regular', 'Cascadia Mono', Consolas, 'Liberation Mono', monospace`;

/** Sampled path of f(x) for x in [0, len], baseline y0. */
function wave(len, y0, f, step = 2) {
  const pts = [];
  for (let x = 0; x <= len; x += step) pts.push(`${x},${(y0 + f(x)).toFixed(2)}`);
  return `M${pts.join(' L')}`;
}

// AM signal: 40px carrier under a 640px envelope. Scrolling by one envelope
// period (640px) loops seamlessly.
const am = wave(W + 640, 292, (x) => -20 * (0.55 + 0.45 * Math.sin((2 * Math.PI * x) / 640)) * Math.sin((2 * Math.PI * x) / 40));
// Slow background tone, period 320px.
const tone = wave(W + 320, 292, (x) => 11 * Math.sin((2 * Math.PI * x) / 320), 4);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#39;');

function svg(t) {
  const ax = 1105; // antenna x
  const ay = 112;  // antenna tip y
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
  <title id="title">${esc(TEXT.name)}</title>
  <desc id="desc">${esc(TEXT.line1)}, ${esc(TEXT.line2)}. An antenna transmits while a modulated carrier wave scrolls across the bottom.</desc>
  <style>
    .label { font: 600 15px ${MONO}; letter-spacing: 2.5px; fill: ${t.muted}; }
    .name  { font: 700 66px ${DISPLAY}; letter-spacing: -1.5px; fill: ${t.fg}; }
    .line  { font: 400 23px ${DISPLAY}; fill: ${t.muted}; }
    .live  { animation: blink 1.6s ease-in-out infinite; }
    .ring  { fill: none; stroke: ${t.signal}; stroke-width: 2; transform-box: fill-box; transform-origin: center; opacity: 0; animation: ring 3.6s ease-out infinite; }
    .ring.r2 { animation-delay: 1.2s; }
    .ring.r3 { animation-delay: 2.4s; }
    .am   { animation: scroll-am 9s linear infinite; }
    .tone { animation: scroll-tone 14s linear infinite reverse; }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
    @keyframes ring { 0% { transform: scale(1); opacity: .85; } 100% { transform: scale(6); opacity: 0; } }
    @keyframes scroll-am { from { transform: translateX(0); } to { transform: translateX(-640px); } }
    @keyframes scroll-tone { from { transform: translateX(0); } to { transform: translateX(-320px); } }
    @media (prefers-reduced-motion: reduce) {
      .live, .ring, .am, .tone { animation: none; }
      .ring.r1 { opacity: .5; transform: scale(2.2); }
    }
  </style>
  <defs>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" fill="none" stroke="${t.grid}" stroke-width="1"/>
    </pattern>
    <clipPath id="frame"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14"/></clipPath>
    <linearGradient id="fade" x1="0" x2="1">
      <stop offset="0" stop-color="${t.bg}" stop-opacity="1"/>
      <stop offset=".08" stop-color="${t.bg}" stop-opacity="0"/>
      <stop offset=".92" stop-color="${t.bg}" stop-opacity="0"/>
      <stop offset="1" stop-color="${t.bg}" stop-opacity="1"/>
    </linearGradient>
  </defs>

  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="${t.bg}"/>
    <rect width="${W}" height="${H}" fill="url(#grid)"/>

    <g class="tone"><path d="${tone}" fill="none" stroke="${t.accent}" stroke-opacity=".28" stroke-width="2"/></g>
    <g class="am"><path d="${am}" fill="none" stroke="${t.accent}" stroke-width="2.2" stroke-linejoin="round"/></g>
    <rect y="250" width="${W}" height="90" fill="url(#fade)"/>

    <circle class="live" cx="70" cy="73" r="6" fill="${t.signal}"/>
    <text class="label" x="86" y="78">${esc(TEXT.label)}</text>
    <text class="name" x="62" y="160">${esc(TEXT.name)}</text>
    <text class="line" x="64" y="203">${esc(TEXT.line1)}</text>
    <text class="line" x="64" y="236">${esc(TEXT.line2)}</text>

    <circle class="ring r1" cx="${ax}" cy="${ay}" r="14"/>
    <circle class="ring r2" cx="${ax}" cy="${ay}" r="14"/>
    <circle class="ring r3" cx="${ax}" cy="${ay}" r="14"/>
    <g stroke="${t.fg}" stroke-width="3" stroke-linecap="round" fill="none">
      <path d="M${ax} ${ay + 8} L${ax - 34} ${ay + 128} M${ax} ${ay + 8} L${ax + 34} ${ay + 128}"/>
      <path d="M${ax - 23} ${ay + 88} L${ax + 23} ${ay + 88} M${ax - 13} ${ay + 52} L${ax + 13} ${ay + 52}" stroke-width="2"/>
      <path d="M${ax - 23} ${ay + 88} L${ax + 13} ${ay + 52} M${ax + 23} ${ay + 88} L${ax - 13} ${ay + 52}" stroke-width="1.5" stroke-opacity=".6"/>
    </g>
    <circle cx="${ax}" cy="${ay}" r="7" fill="${t.signal}"/>
  </g>
  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="none" stroke="${t.line}" stroke-width="2"/>
</svg>
`;
}

const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
await mkdir(out, { recursive: true });
for (const [name, theme] of Object.entries(THEMES)) {
  await writeFile(resolve(out, `banner-${name}.svg`), svg(theme));
  console.log(`assets/banner-${name}.svg`);
}
