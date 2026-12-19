import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Upload,
  Download,
  RotateCw,
  FlipHorizontal,
  Undo2,
  Printer,
  ZoomIn,
  ZoomOut,
  FileCode2,
  Image as ImageIcon,
} from 'lucide-react';
import { ThemeTokens } from '../theme';
import { createSampleMagazine, generateArtDataUrl, resolveSwatchCss } from '../model/sample';
import { buildSpreadSvg, exportSpreadPng, exportSpreadSvg } from '../model/export';

interface PhotoWorkspaceProps {
  theme: ThemeTokens;
  onBackToLauncher: () => void;
}

export const PatronusPhotoWorkspace: React.FC<PhotoWorkspaceProps> = ({
  theme,
  onBackToLauncher,
}) => {
  const [imageSrc, setImageSrc] = useState<string>(() => generateArtDataUrl(960, 620, 0.45));
  const [imageName, setImageName] = useState<string>('dusk-hills-sample.png');
  const [exposure, setExposure] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [warmth, setWarmth] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filterCss = showOriginal
    ? 'none'
    : `brightness(${exposure}%) contrast(${contrast}%) saturate(${saturation}%) sepia(${Math.max(
        0,
        warmth
      )}%) hue-rotate(${warmth < 0 ? warmth * 0.4 : 0}deg)`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      const swap = rotation % 180 !== 0;
      canvas.width = swap ? img.naturalHeight : img.naturalWidth;
      canvas.height = swap ? img.naturalWidth : img.naturalHeight;
      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.filter = filterCss;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipped ? -1 : 1, 1);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      ctx.restore();
    };
    img.src = imageSrc;
  }, [imageSrc, filterCss, rotation, flipped]);

  const handleReset = () => {
    setExposure(100);
    setContrast(100);
    setSaturation(100);
    setWarmth(0);
    setRotation(0);
    setFlipped(false);
  };

  const handleExport = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = imageName.replace(/\.[^.]+$/, '') + '-edited.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageSrc(reader.result);
        setImageName(file.name);
        handleReset();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      className="w-screen h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: theme.pasteboard, color: theme.text }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <header
        className="h-11 px-4 flex items-center justify-between border-b shrink-0"
        style={{ backgroundColor: theme.appBar, borderColor: theme.divider }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToLauncher}
            className="px-2.5 py-1.5 rounded border text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: theme.panelDarker,
              borderColor: theme.fieldBorder,
              color: theme.textStrong,
            }}
          >
            <ArrowLeft size={13} />
            <span>Launcher</span>
          </button>
          <span className="font-semibold text-sm truncate" style={{ color: theme.textStrong }}>
            Patronus Photo
          </span>
          <span className="text-xs truncate" style={{ color: theme.textDim }}>
            {imageName}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 rounded border text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder, color: theme.text }}
          >
            <Upload size={13} />
            <span>Open Image</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: '#2b6cb0', color: '#ffffff' }}
          >
            <Download size={13} />
            <span>Export PNG</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Main Image Viewport */}
        <div className="flex-1 flex items-center justify-center p-8 overflow-auto">
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-full shadow-2xl border"
            style={{ borderColor: theme.border }}
          />
        </div>

        {/* Tone & Transform Inspector */}
        <aside
          className="w-72 border-l p-4 flex flex-col gap-5 overflow-y-auto shrink-0"
          style={{ backgroundColor: theme.panel, borderColor: theme.divider }}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold" style={{ color: theme.textStrong }}>
                Tone & Color
              </h2>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs flex items-center gap-1 cursor-pointer hover:underline"
                style={{ color: theme.textDim }}
              >
                <Undo2 size={11} />
                <span>Reset</span>
              </button>
            </div>

            <div className="space-y-3.5">
              {(
                [
                  ['Exposure', exposure, setExposure, 40, 180, '%'],
                  ['Contrast', contrast, setContrast, 40, 180, '%'],
                  ['Saturation', saturation, setSaturation, 0, 200, '%'],
                  ['Warmth', warmth, setWarmth, -40, 60, ''],
                ] as [string, number, React.Dispatch<React.SetStateAction<number>>, number, number, string][]
              ).map(([label, val, setter, min, max, unit]) => (
                <label key={label} className="block space-y-1">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: theme.textDim }}>{label}</span>
                    <span className="font-mono tabular-nums" style={{ color: theme.textStrong }}>
                      {val}
                      {unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={val}
                    onChange={(e) => setter(Number(e.target.value))}
                    className="w-full accent-[#378ef0]"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="border-t pt-4 space-y-2.5" style={{ borderColor: theme.divider }}>
            <h2 className="text-xs font-semibold" style={{ color: theme.textStrong }}>
              Transform
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="py-1.5 px-2.5 rounded border text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
              >
                <RotateCw size={13} />
                <span>Rotate 90°</span>
              </button>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="py-1.5 px-2.5 rounded border text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
              >
                <FlipHorizontal size={13} />
                <span>Flip H</span>
              </button>
            </div>
          </div>

          <div className="border-t pt-4 space-y-2" style={{ borderColor: theme.divider }}>
            <button
              type="button"
              onMouseDown={() => setShowOriginal(true)}
              onMouseUp={() => setShowOriginal(false)}
              onMouseLeave={() => setShowOriginal(false)}
              className="w-full py-2 px-3 rounded border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: showOriginal ? theme.accentStrong : theme.panelDarker,
                borderColor: theme.fieldBorder,
                color: showOriginal ? '#ffffff' : theme.textStrong,
              }}
            >
              Hold to Compare Original
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

interface PdfWorkspaceProps {
  theme: ThemeTokens;
  onBackToLauncher: () => void;
}

export const PatronusPdfWorkspace: React.FC<PdfWorkspaceProps> = ({
  theme,
  onBackToLauncher,
}) => {
  const doc = useMemo(() => createSampleMagazine(), []);
  const [spreadIdx, setSpreadIdx] = useState(0);
  const [zoom, setZoom] = useState(0.75);
  const [showMarks, setShowMarks] = useState(true);

  const spread = doc.spreads[spreadIdx] || doc.spreads[0];
  const svgMarkup = useMemo(() => buildSpreadSvg(doc, spread), [doc, spread]);
  const svgDataUrl = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    [svgMarkup]
  );

  const spreadW = spread.pages.length * doc.pageWidth;
  const spreadH = doc.pageHeight;

  return (
    <div
      className="w-screen h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: theme.pasteboard, color: theme.text }}
    >
      <header
        className="h-11 px-4 flex items-center justify-between border-b shrink-0"
        style={{ backgroundColor: theme.appBar, borderColor: theme.divider }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToLauncher}
            className="px-2.5 py-1.5 rounded border text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: theme.panelDarker,
              borderColor: theme.fieldBorder,
              color: theme.textStrong,
            }}
          >
            <ArrowLeft size={13} />
            <span>Launcher</span>
          </button>
          <span className="font-semibold text-sm truncate" style={{ color: theme.textStrong }}>
            Patronus PDF
          </span>
          <span className="text-xs truncate" style={{ color: theme.textDim }}>
            {doc.title} · Press Proof
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.35, Math.round((z - 0.15) * 100) / 100))}
            title="Zoom Out"
            className="p-1.5 rounded border cursor-pointer"
            style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
          >
            <ZoomOut size={13} />
          </button>
          <span className="text-xs font-mono tabular-nums w-11 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Math.round((z + 0.15) * 100) / 100))}
            title="Zoom In"
            className="p-1.5 rounded border cursor-pointer"
            style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
          >
            <ZoomIn size={13} />
          </button>
          <button
            type="button"
            onClick={() => exportSpreadSvg(doc, spread)}
            className="px-2.5 py-1.5 rounded border text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
          >
            <FileCode2 size={13} />
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={() => void exportSpreadPng(doc, spread)}
            className="px-2.5 py-1.5 rounded border text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
          >
            <ImageIcon size={13} />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: '#c53b34', color: '#ffffff' }}
          >
            <Printer size={13} />
            <span>Print PDF</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Page Thumbnails Sidebar */}
        <aside
          className="w-56 border-r p-3 space-y-2 overflow-y-auto shrink-0"
          style={{ backgroundColor: theme.panel, borderColor: theme.divider }}
        >
          <div className="text-xs font-semibold px-1 pb-1" style={{ color: theme.textStrong }}>
            Document Spreads
          </div>
          {doc.spreads.map((sp, idx) => {
            const active = idx === spreadIdx;
            const label =
              sp.pages.length === 1
                ? `Page ${sp.pages[0].number}`
                : `Pages ${sp.pages[0].number}–${sp.pages[1].number}`;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => setSpreadIdx(idx)}
                className="w-full p-2.5 rounded border text-left flex items-center justify-between cursor-pointer"
                style={{
                  backgroundColor: active ? theme.rowSelected : theme.panelDarker,
                  borderColor: active ? theme.accent : theme.divider,
                  color: active ? theme.textStrong : theme.text,
                }}
              >
                <span className="text-xs font-medium">{label}</span>
                <span className="text-[11px] font-mono tabular-nums" style={{ color: theme.textDim }}>
                  {sp.pages.length * 8.5}×11 in
                </span>
              </button>
            );
          })}

          <div className="border-t pt-3 mt-3 space-y-2" style={{ borderColor: theme.divider }}>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={showMarks}
                onChange={(e) => setShowMarks(e.target.checked)}
              />
              <span>Crop & Bleed Marks</span>
            </label>
          </div>

          <div className="border-t pt-3 space-y-1.5" style={{ borderColor: theme.divider }}>
            <div className="text-xs font-semibold" style={{ color: theme.textStrong }}>
              Ink Separations
            </div>
            {doc.swatches
              .filter((s) => s.kind === 'color' && s.cmyk)
              .map((sw) => (
                <div key={sw.name} className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 truncate">
                    <span
                      className="w-3 h-3 rounded-[2px] border shrink-0"
                      style={{
                        backgroundColor: resolveSwatchCss(doc.swatches, sw.name, 1),
                        borderColor: theme.border,
                      }}
                    />
                    <span className="truncate">{sw.name}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[10px]" style={{ color: theme.textDim }}>
                    {sw.cmyk?.join('/')}
                  </span>
                </div>
              ))}
          </div>
        </aside>

        {/* Proof Canvas */}
        <div className="flex-1 overflow-auto flex items-center justify-center p-10">
          <div
            className="relative bg-white shadow-2xl"
            style={{
              width: spreadW * zoom,
              height: spreadH * zoom,
            }}
          >
            {showMarks && (
              <>
                <div
                  className="absolute pointer-events-none"
                  style={{
                    inset: -9 * zoom,
                    border: '1px dashed #e0527b',
                  }}
                />
                {/* Corner crop marks */}
                <span className="absolute -top-4 left-0 w-px h-3 bg-white/75" />
                <span className="absolute top-0 -left-4 h-px w-3 bg-white/75" />
                <span className="absolute -top-4 right-0 w-px h-3 bg-white/75" />
                <span className="absolute top-0 -right-4 h-px w-3 bg-white/75" />
                <span className="absolute -bottom-4 left-0 w-px h-3 bg-white/75" />
                <span className="absolute bottom-0 -left-4 h-px w-3 bg-white/75" />
                <span className="absolute -bottom-4 right-0 w-px h-3 bg-white/75" />
                <span className="absolute bottom-0 -right-4 h-px w-3 bg-white/75" />
              </>
            )}
            <img
              src={svgDataUrl}
              alt={`Spread proof for ${doc.title}`}
              className="w-full h-full block"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
