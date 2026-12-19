import { DocumentModel, ParagraphStyleDef, Swatch } from './types';

export const BODY_PARAGRAPHS = [
  'Every page begins as an empty field of possibility. The grid arrives first: margins that frame the reading area, columns that set the rhythm, and a baseline grid that keeps every line in step from one column to the next. Good layout is quiet. It lets the reader move through a story without noticing the machinery that carries them.',
  'Typography does the heavy lifting. A paragraph composer weighs every possible line break at once, trading a slightly loose line here for a much better one three lines later. The result is an even texture of type, free of rivers and ragged gaps, where hyphens appear only when they truly help.',
  'Images give a spread its pulse. A strong photograph bleeds off the edge of the page, while smaller pictures sit inside the grid and let the text wrap around them. Captions, pull quotes and running heads add layers that a careful reader can explore at their own pace.',
  'Color holds it all together. A restrained palette of two or three swatches, applied consistently to headlines, rules and backgrounds, gives a publication its voice. Spot inks, tints and gradients are all just named swatches, so a single change ripples through every page.',
  'Behind the scenes, styles are the secret to working fast. Paragraph styles define the voice of each element, character styles pick out emphasis, and object styles keep frames consistent. Change a style once and the whole document follows, from the cover to the very last page.',
  'And when the layout is done, the document must travel: to a printer as a press-ready PDF with bleed and crop marks, to a colleague as an open interchange file, or to a screen as a crisp image. A layout tool earns its keep by making every one of those journeys effortless.',
];

export const PLACEHOLDER_TEXT =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.';

const artCache = new Map<string, string>();

/**
 * Exact procedural dusk landscape generator ported from crates/engine/src/sample.rs.
 */
export function generateArtDataUrl(w: number, h: number, hue: number): string {
  const key = `${w}x${h}:${hue}`;
  const cached = artCache.get(key);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(w, h);
  const data = img.data;
  const sunX = w * 0.68;
  const sunY = h * 0.42;
  const sunR = h * 0.16;

  const hills: [number, number, [number, number, number]][] = [
    [0.05, 0.62, [0.32, 0.16, 0.30]],
    [0.07, 0.72, [0.20, 0.10, 0.22]],
    [0.04, 0.84, [0.10, 0.06, 0.14]],
  ];

  let idx = 0;
  for (let y = 0; y < h; y++) {
    const fy = y / h;
    const t = Math.min(fy / 0.62, 1.0);
    const skyR = 0.10 + hue * 0.2 + (0.95 - (0.10 + hue * 0.2)) * t;
    const skyG = 0.12 + (0.45 + hue * 0.2 - 0.12) * t;
    const skyB = 0.32 + hue * 0.1 + (0.30 - (0.32 + hue * 0.1)) * t;

    for (let x = 0; x < w; x++) {
      const fx = x / w;
      let r = skyR;
      let g = skyG;
      let b = skyB;

      const dx = x - sunX;
      const dy = y - sunY;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < sunR) {
        r = 1.0;
        g = 0.86;
        b = 0.55;
      } else {
        const glow = Math.pow(Math.max(0, 1.0 - (d - sunR) / (h * 0.5)), 2) * 0.5;
        r += glow;
        g += glow * 0.7;
        b += glow * 0.3;
      }

      for (let k = 0; k < hills.length; k++) {
        const [amp, base, col] = hills[k];
        const hill = base + amp * (Math.sin(fx * (5.0 + k * 3.0) + k) + 0.5 * Math.sin(fx * 13.0 + hue * 4.0));
        if (fy > hill) {
          r = col[0];
          g = col[1];
          b = col[2];
        }
      }

      data[idx++] = Math.min(255, Math.max(0, Math.round(r * 255)));
      data[idx++] = Math.min(255, Math.max(0, Math.round(g * 255)));
      data[idx++] = Math.min(255, Math.max(0, Math.round(b * 255)));
      data[idx++] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL('image/png');
  artCache.set(key, url);
  return url;
}

export const DEFAULT_SWATCHES: Swatch[] = [
  { name: '[None]', kind: 'none', locked: true },
  { name: '[Paper]', kind: 'color', hex: '#ffffff', cmyk: [0, 0, 0, 0], locked: true },
  { name: '[Black]', kind: 'color', hex: '#1d1c1c', cmyk: [0, 0, 0, 100], locked: true },
  { name: 'Ink Plum', kind: 'color', hex: '#59264e', cmyk: [62, 95, 30, 25] },
  { name: 'Sunset', kind: 'color', hex: '#e26a32', cmyk: [0, 62, 78, 0] },
  { name: 'C=100 M=0 Y=0 K=0', kind: 'color', hex: '#009ee0', cmyk: [100, 0, 0, 0] },
  { name: 'Paper Warm', kind: 'color', hex: '#f8f2e6', cmyk: [0, 3, 8, 0] },
  {
    name: 'Dusk Gradient',
    kind: 'gradient',
    gradientStops: [
      { offset: 0, color: '#59264e', swatch: 'Ink Plum' },
      { offset: 1, color: '#e26a32', swatch: 'Sunset' },
    ],
  },
];

export const DEFAULT_PARAGRAPH_STYLES: ParagraphStyleDef[] = [
  {
    name: '[Basic Paragraph]',
    fontFamily: 'Source Serif 4',
    fontWeight: 400,
    fontStyle: 'normal',
    fontSize: 10,
    leading: 13.5,
    tracking: 0,
    align: 'left',
    color: '[Black]',
  },
  {
    name: 'Body',
    fontFamily: 'Source Serif 4',
    fontWeight: 400,
    fontStyle: 'normal',
    fontSize: 9.75,
    leading: 13.5,
    tracking: 0,
    align: 'justify',
    color: '[Black]',
    firstLineIndent: 12,
  },
  {
    name: 'Body First',
    fontFamily: 'Source Serif 4',
    fontWeight: 400,
    fontStyle: 'normal',
    fontSize: 9.75,
    leading: 13.5,
    tracking: 0,
    align: 'justify',
    color: '[Black]',
    firstLineIndent: 0,
  },
  {
    name: 'Headline',
    fontFamily: 'Source Serif 4',
    fontWeight: 700,
    fontStyle: 'normal',
    fontSize: 44,
    leading: 46,
    tracking: -0.8,
    align: 'left',
    color: 'Ink Plum',
  },
  {
    name: 'Deck',
    fontFamily: 'Source Serif 4',
    fontWeight: 400,
    fontStyle: 'italic',
    fontSize: 13.5,
    leading: 18.5,
    tracking: 0,
    align: 'left',
    color: '[Black]',
    colorTint: 0.75,
  },
  {
    name: 'Kicker',
    fontFamily: 'Source Sans 3',
    fontWeight: 600,
    fontStyle: 'normal',
    fontSize: 9,
    leading: 11,
    tracking: 1.5,
    align: 'left',
    color: 'Sunset',
    uppercase: true,
    ruleBelow: { weight: 1.5, color: 'Sunset', offset: 5 },
  },
  {
    name: 'Pull Quote',
    fontFamily: 'Source Serif 4',
    fontWeight: 400,
    fontStyle: 'italic',
    fontSize: 19,
    leading: 24,
    tracking: 0,
    align: 'left',
    color: 'Ink Plum',
  },
  {
    name: 'Caption',
    fontFamily: 'Source Sans 3',
    fontWeight: 400,
    fontStyle: 'normal',
    fontSize: 7.5,
    leading: 10.5,
    tracking: 0,
    align: 'left',
    color: '[Black]',
    colorTint: 0.7,
  },
  {
    name: 'Folio',
    fontFamily: 'Source Sans 3',
    fontWeight: 600,
    fontStyle: 'normal',
    fontSize: 7.5,
    leading: 10,
    tracking: 0.6,
    align: 'left',
    color: '[Black]',
  },
  {
    name: 'Cover Title',
    fontFamily: 'Source Serif 4',
    fontWeight: 700,
    fontStyle: 'normal',
    fontSize: 80,
    leading: 80,
    tracking: -2.0,
    align: 'left',
    color: '[Paper]',
  },
  {
    name: 'Cover Deck',
    fontFamily: 'Source Serif 4',
    fontWeight: 400,
    fontStyle: 'italic',
    fontSize: 16.5,
    leading: 22,
    tracking: 0,
    align: 'left',
    color: '[Paper]',
  },
];

export function resolveSwatchCss(
  swatches: Swatch[],
  name: string | undefined,
  tint = 1
): string {
  if (!name || name === '[None]') return 'transparent';
  const sw = swatches.find((s) => s.name === name);
  if (!sw) return name.startsWith('#') ? name : 'transparent';
  if (sw.kind === 'none') return 'transparent';
  if (sw.kind === 'gradient' && sw.gradientStops?.length) {
    const stops = sw.gradientStops
      .map((st) => `${st.color} ${Math.round(st.offset * 100)}%`)
      .join(', ');
    return `linear-gradient(90deg, ${stops})`;
  }
  const hex = sw.hex || '#1d1c1c';
  if (tint >= 0.999) return hex;
  // Blend toward white (paper) for authentic tint behavior
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const mix = (c: number) => Math.round(255 - (255 - c) * Math.max(0, Math.min(1, tint)));
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export function createSampleMagazine(): DocumentModel {
  const w = 612;
  const h = 792;
  const lx = 42;
  const coverUrl = generateArtDataUrl(420, 544, 0.0);
  const hillsUrl = generateArtDataUrl(480, 304, 0.6);

  const leftBodyText = `${BODY_PARAGRAPHS[0]}\n\n${BODY_PARAGRAPHS[1]}\n\n${BODY_PARAGRAPHS[2]}\n\n${BODY_PARAGRAPHS[3]}`;
  const rightBodyText = [
    BODY_PARAGRAPHS[4],
    BODY_PARAGRAPHS[5],
    BODY_PARAGRAPHS[0],
    BODY_PARAGRAPHS[1],
    BODY_PARAGRAPHS[2],
    BODY_PARAGRAPHS[3],
    BODY_PARAGRAPHS[4],
    BODY_PARAGRAPHS[5],
    BODY_PARAGRAPHS[0],
    BODY_PARAGRAPHS[1],
    BODY_PARAGRAPHS[2],
    BODY_PARAGRAPHS[3],
  ].join('\n\n');

  return {
    id: 'doc-sample-quarterly',
    title: 'Quarterly — Spring Issue',
    pageWidth: w,
    pageHeight: h,
    facingPages: true,
    bleed: 9,
    margins: { top: 54, bottom: 54, inside: 54, outside: 42 },
    columns: 3,
    gutter: 14,
    units: 'picas',
    swatches: DEFAULT_SWATCHES.map((s) => ({ ...s })),
    paragraphStyles: DEFAULT_PARAGRAPH_STYLES.map((s) => ({ ...s })),
    characterStyles: [
      { name: '[None]' },
      { name: 'Emphasis', fontStyle: 'italic' },
      { name: 'Accent', fontWeight: 600, color: 'Sunset' },
    ],
    layers: [
      { id: 'layer-1', name: 'Layer 1', color: '#4f99e8', visible: true, locked: false },
      { id: 'layer-guides', name: 'Annotations', color: '#e85d75', visible: true, locked: false },
    ],
    activeSpreadIndex: 1, // Opens directly on Pages 2–3 spread like ui-spread.png!
    spreads: [
      // Spread 0: Page 1 (Cover)
      {
        id: 'spread-0',
        pages: [{ id: 'page-1', number: 1, side: 'right', useParent: false }],
        items: [
          {
            id: 'cover-art',
            kind: 'graphic',
            name: 'dusk-cover.png',
            layerId: 'layer-1',
            x: -9,
            y: -9,
            width: w + 18,
            height: h + 18,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            imageSrc: coverUrl,
            imageName: 'dusk-cover.png',
          },
          {
            id: 'cover-kicker',
            kind: 'text',
            name: 'Cover Kicker',
            layerId: 'layer-1',
            x: 42,
            y: 56,
            width: 528,
            height: 30,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: 'THE SPRING ISSUE  ·  NO. 01',
            paragraphStyle: 'Kicker',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Sans 3',
            fontWeight: 600,
            fontStyle: 'normal',
            fontSize: 9,
            leading: 11,
            tracking: 1.5,
            textAlign: 'left',
            textColor: '[Paper]',
            textColorTint: 1,
            uppercase: true,
            ruleBelow: { weight: 1.5, color: 'Sunset', offset: 6 },
          },
          {
            id: 'cover-title',
            kind: 'text',
            name: 'Cover Title',
            layerId: 'layer-1',
            x: 42,
            y: 416,
            width: 528,
            height: 266,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: 'The Quiet\nArt of Layout',
            paragraphStyle: 'Cover Title',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Serif 4',
            fontWeight: 700,
            fontStyle: 'normal',
            fontSize: 80,
            leading: 80,
            tracking: -2,
            textAlign: 'left',
            textColor: '[Paper]',
            textColorTint: 1,
          },
          {
            id: 'cover-deck',
            kind: 'text',
            name: 'Cover Deck',
            layerId: 'layer-1',
            x: 42,
            y: 694,
            width: 386,
            height: 62,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: 'Grids, type and color: how great pages are made — and the tools that make them.',
            paragraphStyle: 'Cover Deck',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Serif 4',
            fontWeight: 400,
            fontStyle: 'italic',
            fontSize: 16.5,
            leading: 22,
            tracking: 0,
            textAlign: 'left',
            textColor: '[Paper]',
            textColorTint: 0.95,
          },
        ],
      },
      // Spread 1: Pages 2–3 (Feature Opener + Threaded Three-Column Spread)
      {
        id: 'spread-1',
        pages: [
          { id: 'page-2', number: 2, side: 'left', useParent: true },
          { id: 'page-3', number: 3, side: 'right', useParent: true },
        ],
        items: [
          {
            id: 's1-kicker',
            kind: 'text',
            name: 'Kicker',
            layerId: 'layer-1',
            x: lx,
            y: 54,
            width: w - 54 - lx,
            height: 22,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: 'Feature  ·  Design',
            paragraphStyle: 'Kicker',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Sans 3',
            fontWeight: 600,
            fontStyle: 'normal',
            fontSize: 9,
            leading: 11,
            tracking: 1.5,
            textAlign: 'left',
            textColor: 'Sunset',
            textColorTint: 1,
            uppercase: true,
            ruleBelow: { weight: 1.5, color: 'Sunset', offset: 5 },
          },
          {
            id: 's1-headline',
            kind: 'text',
            name: 'Headline',
            layerId: 'layer-1',
            x: lx,
            y: 84,
            width: w - 54 - lx,
            height: 92,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: 'Notes on the Grid',
            paragraphStyle: 'Headline',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Serif 4',
            fontWeight: 700,
            fontStyle: 'normal',
            fontSize: 44,
            leading: 46,
            tracking: -0.8,
            textAlign: 'left',
            textColor: 'Ink Plum',
            textColorTint: 1,
          },
          {
            id: 's1-deck',
            kind: 'text',
            name: 'Deck',
            layerId: 'layer-1',
            x: lx,
            y: 182,
            width: w - 120 - lx,
            height: 58,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: 'A good layout is invisible. Here is what is going on underneath the page — from the baseline grid to the paragraph composer.',
            paragraphStyle: 'Deck',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Serif 4',
            fontWeight: 400,
            fontStyle: 'italic',
            fontSize: 13.5,
            leading: 18.5,
            tracking: 0,
            textAlign: 'left',
            textColor: '[Black]',
            textColorTint: 0.75,
          },
          {
            id: 's1-hills',
            kind: 'graphic',
            name: 'hills.png',
            layerId: 'layer-1',
            x: lx,
            y: 252,
            width: w - 54 - lx,
            height: 300,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            imageSrc: hillsUrl,
            imageName: 'hills.png',
          },
          {
            id: 's1-caption',
            kind: 'text',
            name: 'Caption',
            layerId: 'layer-1',
            x: lx,
            y: 558,
            width: w - 54 - lx,
            height: 16,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: 'Evening light over layered hills — generated entirely in code for this sample.',
            paragraphStyle: 'Caption',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Sans 3',
            fontWeight: 400,
            fontStyle: 'normal',
            fontSize: 7.5,
            leading: 10.5,
            tracking: 0,
            textAlign: 'left',
            textColor: '[Black]',
            textColorTint: 0.7,
          },
          {
            id: 's1-body-left',
            kind: 'text',
            name: 'Story Frame 1',
            layerId: 'layer-1',
            x: lx,
            y: 584,
            width: w - 54 - lx,
            height: 152,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: leftBodyText,
            paragraphStyle: 'Body First',
            columns: 2,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Serif 4',
            fontWeight: 400,
            fontStyle: 'normal',
            fontSize: 9.5,
            leading: 13.2,
            tracking: 0,
            textAlign: 'justify',
            textColor: '[Black]',
            textColorTint: 1,
            firstLineIndent: 12,
            leadInAccent: { length: 20, color: 'Sunset' },
            threadNextId: 's1-body-right',
          },
          {
            id: 's1-body-right',
            kind: 'text',
            name: 'Story Frame 2',
            layerId: 'layer-1',
            x: w + 54,
            y: 54,
            width: w - 96,
            height: 654,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: rightBodyText,
            paragraphStyle: 'Body',
            columns: 3,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Serif 4',
            fontWeight: 400,
            fontStyle: 'normal',
            fontSize: 9.5,
            leading: 13.2,
            tracking: 0,
            textAlign: 'justify',
            textColor: '[Black]',
            textColorTint: 1,
            firstLineIndent: 12,
            threadPrevId: 's1-body-left',
          },
          {
            id: 's1-pull-quote',
            kind: 'text',
            name: 'Pull Quote',
            layerId: 'layer-1',
            x: w + 54 + 178,
            y: 300,
            width: 2 * w - 42 - (w + 54 + 178),
            height: 120,
            rotation: 0,
            fill: 'Paper Warm',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'boundingBox',
            wrapOffset: 10,
            text: '“The best layouts disappear. What remains is the story.”',
            paragraphStyle: 'Pull Quote',
            columns: 1,
            gutter: 14,
            inset: 14,
            verticalAlign: 'center',
            fontFamily: 'Source Serif 4',
            fontWeight: 400,
            fontStyle: 'italic',
            fontSize: 19,
            leading: 24,
            tracking: 0,
            textAlign: 'left',
            textColor: 'Ink Plum',
            textColorTint: 1,
          },
          {
            id: 's1-gradient-bar',
            kind: 'rect',
            name: 'Accent Bar',
            layerId: 'layer-1',
            x: w + 54,
            y: 720,
            width: w - 96,
            height: 6,
            rotation: 0,
            fill: 'Dusk Gradient',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
          },
        ],
      },
      // Spread 2: Page 4 (Color, Ink & Paper)
      {
        id: 'spread-2',
        pages: [{ id: 'page-4', number: 4, side: 'left', useParent: true }],
        items: [
          {
            id: 'p4-banner',
            kind: 'rect',
            name: 'Plum Header Band',
            layerId: 'layer-1',
            x: -9,
            y: -9,
            width: w + 18,
            height: 405,
            rotation: 0,
            fill: 'Ink Plum',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
          },
          {
            id: 'p4-kicker',
            kind: 'text',
            name: 'Coming Next Kicker',
            layerId: 'layer-1',
            x: 42,
            y: 80,
            width: 358,
            height: 22,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: 'Coming next',
            paragraphStyle: 'Kicker',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Sans 3',
            fontWeight: 600,
            fontStyle: 'normal',
            fontSize: 9,
            leading: 11,
            tracking: 1.5,
            textAlign: 'left',
            textColor: 'Sunset',
            textColorTint: 1,
            uppercase: true,
            ruleBelow: { weight: 1.5, color: 'Sunset', offset: 5 },
          },
          {
            id: 'p4-title',
            kind: 'text',
            name: 'Color Title',
            layerId: 'layer-1',
            x: 42,
            y: 114,
            width: 518,
            height: 210,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: 'Color, Ink &\nPaper',
            paragraphStyle: 'Cover Title',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Serif 4',
            fontWeight: 700,
            fontStyle: 'normal',
            fontSize: 64,
            leading: 66,
            tracking: -1.6,
            textAlign: 'left',
            textColor: '[Paper]',
            textColorTint: 1,
          },
          ...(['Ink Plum', 'Sunset', 'C=100 M=0 Y=0 K=0', 'Paper Warm'] as const).flatMap((sw, i) => {
            const cx = 42 + i * 132;
            return [
              {
                id: `p4-swatch-oval-${i}`,
                kind: 'ellipse' as const,
                name: `${sw} Swatch`,
                layerId: 'layer-1',
                x: cx,
                y: 440,
                width: 116,
                height: 116,
                rotation: 0,
                fill: sw,
                fillTint: 1,
                stroke: sw === 'Paper Warm' ? '[Black]' : '[None]',
                strokeWeight: sw === 'Paper Warm' ? 0.5 : 0,
                strokeTint: 0.4,
                opacity: 1,
                dropShadow: false,
                cornerStyle: 'none' as const,
                cornerRadius: 0,
                locked: false,
                visible: true,
                wrapMode: 'none' as const,
                wrapOffset: 0,
              },
              {
                id: `p4-swatch-label-${i}`,
                kind: 'text' as const,
                name: `${sw} Label`,
                layerId: 'layer-1',
                x: cx,
                y: 566,
                width: 116,
                height: 16,
                rotation: 0,
                fill: '[None]',
                fillTint: 1,
                stroke: '[None]',
                strokeWeight: 0,
                strokeTint: 1,
                opacity: 1,
                dropShadow: false,
                cornerStyle: 'none' as const,
                cornerRadius: 0,
                locked: false,
                visible: true,
                wrapMode: 'none' as const,
                wrapOffset: 0,
                text: sw,
                paragraphStyle: 'Caption',
                columns: 1,
                gutter: 14,
                inset: 0,
                verticalAlign: 'top' as const,
                fontFamily: 'Source Sans 3',
                fontWeight: 400,
                fontStyle: 'normal' as const,
                fontSize: 7.5,
                leading: 10.5,
                tracking: 0,
                textAlign: 'left' as const,
                textColor: '[Black]',
                textColorTint: 0.75,
              },
            ];
          }),
          {
            id: 'p4-body',
            kind: 'text',
            name: 'Palette Note',
            layerId: 'layer-1',
            x: 42,
            y: 610,
            width: 256,
            height: 118,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            text: BODY_PARAGRAPHS[0],
            paragraphStyle: 'Body First',
            columns: 1,
            gutter: 14,
            inset: 0,
            verticalAlign: 'top',
            fontFamily: 'Source Serif 4',
            fontWeight: 400,
            fontStyle: 'normal',
            fontSize: 9.5,
            leading: 13.5,
            tracking: 0,
            textAlign: 'justify',
            textColor: '[Black]',
            textColorTint: 1,
          },
          {
            id: 'p4-spec-table',
            kind: 'text',
            name: 'Swatch Spec Table',
            layerId: 'layer-1',
            x: 312,
            y: 610,
            width: 258,
            height: 118,
            rotation: 0,
            fill: '[None]',
            fillTint: 1,
            stroke: '[None]',
            strokeWeight: 0,
            strokeTint: 1,
            opacity: 1,
            dropShadow: false,
            cornerStyle: 'none',
            cornerRadius: 0,
            locked: false,
            visible: true,
            wrapMode: 'none',
            wrapOffset: 0,
            specTable: {
              headers: ['SWATCH', 'BUILD', 'USED FOR'],
              rows: [
                ['Ink Plum', 'C62 M95 Y30 K25', 'Backgrounds, heads'],
                ['Sunset', 'M62 Y78', 'Kickers, rules'],
                ['Cyan', 'C100', 'Charts, links'],
                ['Paper Warm', 'M3 Y8', 'Pull quotes'],
              ],
              headerFill: 'Ink Plum',
              altRowFill: 'Paper Warm',
              borderColor: 'Ink Plum',
            },
          },
        ],
      },
    ],
  };
}

export function createBlankDocument(opts: {
  title?: string;
  width?: number;
  height?: number;
  pages?: number;
  facingPages?: boolean;
  columns?: number;
  gutter?: number;
  margin?: number;
  bleed?: number;
}): DocumentModel {
  const pageWidth = opts.width ?? 612;
  const pageHeight = opts.height ?? 792;
  const totalPages = Math.max(1, opts.pages ?? 2);
  const facingPages = opts.facingPages ?? true;
  const margin = opts.margin ?? 54;
  const spreads: DocumentModel['spreads'] = [];

  if (!facingPages) {
    for (let i = 0; i < totalPages; i++) {
      spreads.push({
        id: `spread-${i}`,
        pages: [{ id: `page-${i + 1}`, number: i + 1, side: 'right', useParent: true }],
        items: [],
      });
    }
  } else {
    spreads.push({
      id: 'spread-0',
      pages: [{ id: 'page-1', number: 1, side: 'right', useParent: true }],
      items: [],
    });
    let p = 2;
    let sIdx = 1;
    while (p <= totalPages) {
      if (p + 1 <= totalPages) {
        spreads.push({
          id: `spread-${sIdx++}`,
          pages: [
            { id: `page-${p}`, number: p, side: 'left', useParent: true },
            { id: `page-${p + 1}`, number: p + 1, side: 'right', useParent: true },
          ],
          items: [],
        });
        p += 2;
      } else {
        spreads.push({
          id: `spread-${sIdx++}`,
          pages: [{ id: `page-${p}`, number: p, side: 'left', useParent: true }],
          items: [],
        });
        p += 1;
      }
    }
  }

  return {
    id: `doc-${Date.now()}`,
    title: opts.title?.trim() || 'Untitled-1',
    pageWidth,
    pageHeight,
    facingPages,
    bleed: opts.bleed ?? 9,
    margins: { top: margin, bottom: margin, inside: margin, outside: Math.max(36, margin - 12) },
    columns: opts.columns ?? 3,
    gutter: opts.gutter ?? 14,
    units: 'picas',
    swatches: DEFAULT_SWATCHES.map((s) => ({ ...s })),
    paragraphStyles: DEFAULT_PARAGRAPH_STYLES.map((s) => ({ ...s })),
    characterStyles: [
      { name: '[None]' },
      { name: 'Emphasis', fontStyle: 'italic' },
      { name: 'Accent', fontWeight: 600, color: 'Sunset' },
    ],
    layers: [{ id: 'layer-1', name: 'Layer 1', color: '#4f99e8', visible: true, locked: false }],
    spreads,
    activeSpreadIndex: 0,
  };
}
