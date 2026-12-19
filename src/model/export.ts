import { DocumentModel, PageItem, Spread } from './types';
import { resolveSwatchCss } from './sample';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportDocumentJson(doc: DocumentModel) {
  const json = JSON.stringify(doc, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const safeName = doc.title.replace(/[^a-z0-9\-_]+/gi, '-').toLowerCase() || 'document';
  downloadBlob(blob, `${safeName}.pdoc.json`);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildSpreadSvg(doc: DocumentModel, spread: Spread): string {
  const totalW = spread.pages.length * doc.pageWidth;
  const totalH = doc.pageHeight;
  const defs: string[] = [];
  const body: string[] = [];

  // White page backgrounds
  spread.pages.forEach((_, idx) => {
    body.push(
      `<rect x="${idx * doc.pageWidth}" y="0" width="${doc.pageWidth}" height="${totalH}" fill="#ffffff" />`
    );
  });

  // Render visible items
  spread.items.forEach((item: PageItem, idx: number) => {
    if (!item.visible) return;
    const layer = doc.layers.find((l) => l.id === item.layerId);
    if (layer && !layer.visible) return;

    const swFill = doc.swatches.find((s) => s.name === item.fill);
    let fillAttr = resolveSwatchCss(doc.swatches, item.fill, item.fillTint);
    if (swFill?.kind === 'gradient' && swFill.gradientStops?.length) {
      const gid = `grad-${idx}`;
      const stops = swFill.gradientStops
        .map((st) => `<stop offset="${Math.round(st.offset * 100)}%" stop-color="${st.color}" />`)
        .join('');
      defs.push(`<linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="0%">${stops}</linearGradient>`);
      fillAttr = `url(#${gid})`;
    }
    const strokeAttr = resolveSwatchCss(doc.swatches, item.stroke, item.strokeTint);
    const strokeW = strokeAttr === 'transparent' ? 0 : item.strokeWeight;
    const transform =
      item.rotation !== 0
        ? ` transform="rotate(${item.rotation} ${item.x + item.width / 2} ${item.y + item.height / 2})"`
        : '';

    if (item.kind === 'rect') {
      const rx = item.cornerStyle === 'rounded' ? item.cornerRadius || 8 : 0;
      body.push(
        `<rect x="${item.x}" y="${item.y}" width="${item.width}" height="${item.height}" rx="${rx}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeW}" opacity="${item.opacity}"${transform} />`
      );
    } else if (item.kind === 'ellipse') {
      body.push(
        `<ellipse cx="${item.x + item.width / 2}" cy="${item.y + item.height / 2}" rx="${item.width / 2}" ry="${item.height / 2}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeW}" opacity="${item.opacity}"${transform} />`
      );
    } else if (item.kind === 'line') {
      body.push(
        `<line x1="${item.x}" y1="${item.y}" x2="${item.x + item.width}" y2="${item.y + item.height}" stroke="${strokeAttr === 'transparent' ? '#1d1c1c' : strokeAttr}" stroke-width="${Math.max(1, strokeW)}" opacity="${item.opacity}"${transform} />`
      );
    } else if (item.kind === 'graphic' && item.imageSrc) {
      body.push(
        `<image href="${item.imageSrc}" x="${item.x}" y="${item.y}" width="${item.width}" height="${item.height}" preserveAspectRatio="xMidYMid slice" opacity="${item.opacity}"${transform} />`
      );
    } else if (item.kind === 'text') {
      if (fillAttr !== 'transparent') {
        body.push(
          `<rect x="${item.x}" y="${item.y}" width="${item.width}" height="${item.height}" fill="${fillAttr}" opacity="${item.opacity}"${transform} />`
        );
      }
      const color = resolveSwatchCss(doc.swatches, item.textColor || '[Black]', item.textColorTint ?? 1);
      const fontSize = item.fontSize ?? 10;
      const leading = item.leading ?? fontSize * 1.35;
      const lines = (item.text || '').split('\n').slice(0, 24);
      const inset = item.inset ?? 0;
      const textEls = lines
        .map(
          (line, li) =>
            `<tspan x="${item.x + inset}" dy="${li === 0 ? fontSize : leading}">${escapeXml(
              item.uppercase ? line.toUpperCase() : line
            )}</tspan>`
        )
        .join('');
      body.push(
        `<text x="${item.x + inset}" y="${item.y + inset}" fill="${color}" font-family="${escapeXml(
          item.fontFamily || 'Source Serif 4'
        )}, serif" font-size="${fontSize}" font-weight="${item.fontWeight || 400}" font-style="${
          item.fontStyle || 'normal'
        }" opacity="${item.opacity}"${transform}>${textEls}</text>`
      );
    }
  });

  // Parent folios
  spread.pages.forEach((p, idx) => {
    if (!p.useParent) return;
    const ox = idx * doc.pageWidth;
    const lineY = doc.pageHeight - 50;
    body.push(
      `<line x1="${ox + 42}" y1="${lineY}" x2="${ox + doc.pageWidth - 54}" y2="${lineY}" stroke="rgba(29,28,28,0.35)" stroke-width="0.5" />`
    );
    const label = p.side === 'left' ? `${p.number}  ·  QUARTERLY` : `SPRING ISSUE  ·  ${p.number}`;
    const anchor = p.side === 'left' ? 'start' : 'end';
    const tx = p.side === 'left' ? ox + 42 : ox + doc.pageWidth - 42;
    body.push(
      `<text x="${tx}" y="${lineY + 15}" text-anchor="${anchor}" font-family="Source Sans 3, sans-serif" font-size="7.5" font-weight="600" letter-spacing="0.6" fill="#1d1c1c">${escapeXml(
        label
      )}</text>`
    );
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <defs>${defs.join('')}</defs>
  ${body.join('\n  ')}
</svg>`;
}

export function exportSpreadSvg(doc: DocumentModel, spread: Spread) {
  const svg = buildSpreadSvg(doc, spread);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const pageLabel = spread.pages.map((p) => p.number).join('-');
  const safeName = doc.title.replace(/[^a-z0-9\-_]+/gi, '-').toLowerCase() || 'document';
  downloadBlob(blob, `${safeName}-p${pageLabel}.svg`);
}

export async function exportSpreadPng(doc: DocumentModel, spread: Spread, scale = 2): Promise<void> {
  const totalW = spread.pages.length * doc.pageWidth;
  const totalH = doc.pageHeight;
  const svg = buildSpreadSvg(doc, spread);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = (e) => reject(e);
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(totalW * scale);
    canvas.height = Math.round(totalH * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(scale, scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.drawImage(img, 0, 0, totalW, totalH);
    await new Promise<void>((resolve) => {
      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          const pageLabel = spread.pages.map((p) => p.number).join('-');
          const safeName = doc.title.replace(/[^a-z0-9\-_]+/gi, '-').toLowerCase() || 'document';
          downloadBlob(pngBlob, `${safeName}-p${pageLabel}.png`);
        }
        resolve();
      }, 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
