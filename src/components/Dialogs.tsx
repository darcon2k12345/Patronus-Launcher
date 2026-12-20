import React, { useState } from 'react';
import { X, FilePlus2, FolderOpen, BookOpen, Download, Image as ImageIcon, FileCode2, FileJson } from 'lucide-react';
import { ThemeTokens } from '../theme';
import { DocumentModel } from '../model/types';
import { DESIGN_ICON_SRC } from '../launcher/types';

export interface StartScreenProps {
  theme: ThemeTokens;
  onOpenSample: () => void;
  onNewDocument: () => void;
  onCreatePreset: (preset: { title: string; width: number; height: number; pages: number; facingPages: boolean }) => void;
  onOpenJson: () => void;
  onDismiss: () => void;
  hasOpenDoc: boolean;
}

const PRESETS = [
  { label: 'US Letter', sub: '8.5 × 11 in · Facing', width: 612, height: 792, pages: 4, facingPages: true },
  { label: 'A4 Print', sub: '210 × 297 mm · Facing', width: 595, height: 842, pages: 4, facingPages: true },
  { label: 'Magazine Spread', sub: '9 × 11 in · 6 pages', width: 648, height: 792, pages: 6, facingPages: true },
  { label: 'Web Slide 16:9', sub: '1280 × 720 pt · Single', width: 960, height: 540, pages: 3, facingPages: false },
];

export const StartScreen: React.FC<StartScreenProps> = ({
  theme,
  onOpenSample,
  onNewDocument,
  onCreatePreset,
  onOpenJson,
  onDismiss,
  hasOpenDoc,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(0,0,0,0.62)' }}
    >
      <div
        className="w-full max-w-3xl rounded-md shadow-2xl border overflow-hidden flex flex-col"
        style={{
          backgroundColor: theme.panel,
          borderColor: theme.border,
          color: theme.text,
        }}
      >
        <div
          className="px-6 py-4 flex items-center justify-between border-b"
          style={{ backgroundColor: theme.panelDarker, borderColor: theme.divider }}
        >
          <div className="flex items-center gap-3">
            <img
              src={DESIGN_ICON_SRC}
              alt="Patronus Design"
              className="w-10 h-10 rounded-md shadow"
            />
            <div>
              <h1 className="text-[17px] font-semibold leading-tight" style={{ color: theme.textStrong }}>
                Patronus Design
              </h1>
              <p className="text-[11.5px]" style={{ color: theme.textDim }}>
                Open-source desktop publishing and page layout studio
              </p>
            </div>
          </div>
          {hasOpenDoc && (
            <button
              type="button"
              onClick={onDismiss}
              className="p-1.5 rounded hover:opacity-100 opacity-75 cursor-pointer"
              title="Return to Document"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Actions Column */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onNewDocument}
              className="w-full px-3.5 py-2.5 rounded-sm flex items-center gap-2.5 font-medium text-[12.5px] cursor-pointer"
              style={{ backgroundColor: theme.accentStrong, color: '#ffffff' }}
            >
              <FilePlus2 size={15} />
              <span>New File…</span>
            </button>

            <button
              type="button"
              onClick={onOpenJson}
              className="w-full px-3.5 py-2.5 rounded-sm border flex items-center gap-2.5 text-[12.5px] cursor-pointer"
              style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder, color: theme.text }}
            >
              <FolderOpen size={15} />
              <span>Open (.pdoc.json)…</span>
            </button>

            <button
              type="button"
              onClick={onOpenSample}
              className="w-full px-3.5 py-2.5 rounded-sm border flex items-center gap-2.5 text-[12.5px] cursor-pointer"
              style={{ backgroundColor: theme.panelDarker, borderColor: theme.fieldBorder, color: theme.textStrong }}
            >
              <BookOpen size={15} />
              <span>Sample Magazine</span>
            </button>
          </div>

          {/* Presets & Featured Sample */}
          <div className="md:col-span-2 space-y-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: theme.textDim }}>
                Start from a Preset
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      onCreatePreset({
                        title: p.label,
                        width: p.width,
                        height: p.height,
                        pages: p.pages,
                        facingPages: p.facingPages,
                      })
                    }
                    className="p-3 rounded-sm border text-left cursor-pointer transition-colors"
                    style={{
                      backgroundColor: theme.panelDarker,
                      borderColor: theme.divider,
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = theme.accent)}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = theme.divider)}
                  >
                    <div className="font-semibold text-[12.5px]" style={{ color: theme.textStrong }}>
                      {p.label}
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: theme.textDim }}>
                      {p.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div
              onClick={onOpenSample}
              className="p-3.5 rounded-sm border cursor-pointer flex items-center justify-between gap-3"
              style={{
                backgroundColor: theme.panelDarker,
                borderColor: theme.divider,
              }}
            >
              <div>
                <div className="font-semibold text-[12.5px]" style={{ color: theme.textStrong }}>
                  Quarterly — Spring Issue (4-Page Sample)
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: theme.textDim }}>
                  Cover, threaded 2-to-3 column spread, wrapped pull quote, parent folios, and color palette table.
                </div>
              </div>
              <span
                className="px-2.5 py-1 rounded-sm text-[11px] shrink-0 font-medium"
                style={{ backgroundColor: '#7bb51c', color: '#ffffff' }}
              >
                Open
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface NewDocumentDialogProps {
  theme: ThemeTokens;
  onClose: () => void;
  onCreate: (opts: {
    title: string;
    width: number;
    height: number;
    pages: number;
    facingPages: boolean;
    columns: number;
    bleed: number;
  }) => void;
}

export const NewDocumentDialog: React.FC<NewDocumentDialogProps> = ({ theme, onClose, onCreate }) => {
  const [title, setTitle] = useState('Untitled-1');
  const [width, setWidth] = useState(612);
  const [height, setHeight] = useState(792);
  const [pages, setPages] = useState(4);
  const [facingPages, setFacingPages] = useState(true);
  const [columns, setColumns] = useState(3);
  const [bleed, setBleed] = useState(9);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.58)' }}
    >
      <div
        className="w-full max-w-md rounded shadow-2xl border overflow-hidden"
        style={{ backgroundColor: theme.panel, borderColor: theme.border, color: theme.text }}
      >
        <div
          className="px-4 py-2.5 flex items-center justify-between border-b"
          style={{ backgroundColor: theme.panelDarker, borderColor: theme.divider }}
        >
          <span className="font-semibold text-[13px]" style={{ color: theme.textStrong }}>
            New Document
          </span>
          <button type="button" onClick={onClose} className="cursor-pointer opacity-75 hover:opacity-100">
            <X size={15} />
          </button>
        </div>

        <form
          className="p-4 space-y-3 text-[12px]"
          onSubmit={(e) => {
            e.preventDefault();
            onCreate({ title, width, height, pages, facingPages, columns, bleed });
          }}
        >
          <label className="block space-y-1">
            <span style={{ color: theme.textDim }}>Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-7 px-2 rounded-sm border outline-none"
              style={{ backgroundColor: theme.input, borderColor: theme.fieldBorder, color: theme.text }}
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span style={{ color: theme.textDim }}>Width (pt)</span>
              <input
                type="number"
                min={144}
                max={2400}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value) || 612)}
                className="w-full h-7 px-2 rounded-sm border outline-none font-mono"
                style={{ backgroundColor: theme.input, borderColor: theme.fieldBorder, color: theme.text }}
              />
            </label>
            <label className="block space-y-1">
              <span style={{ color: theme.textDim }}>Height (pt)</span>
              <input
                type="number"
                min={144}
                max={2400}
                value={height}
                onChange={(e) => setHeight(Number(e.target.value) || 792)}
                className="w-full h-7 px-2 rounded-sm border outline-none font-mono"
                style={{ backgroundColor: theme.input, borderColor: theme.fieldBorder, color: theme.text }}
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span style={{ color: theme.textDim }}>Pages</span>
              <input
                type="number"
                min={1}
                max={64}
                value={pages}
                onChange={(e) => setPages(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-7 px-2 rounded-sm border outline-none font-mono"
                style={{ backgroundColor: theme.input, borderColor: theme.fieldBorder, color: theme.text }}
              />
            </label>
            <label className="block space-y-1">
              <span style={{ color: theme.textDim }}>Columns</span>
              <input
                type="number"
                min={1}
                max={12}
                value={columns}
                onChange={(e) => setColumns(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-7 px-2 rounded-sm border outline-none font-mono"
                style={{ backgroundColor: theme.input, borderColor: theme.fieldBorder, color: theme.text }}
              />
            </label>
            <label className="block space-y-1">
              <span style={{ color: theme.textDim }}>Bleed (pt)</span>
              <input
                type="number"
                min={0}
                max={72}
                value={bleed}
                onChange={(e) => setBleed(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-7 px-2 rounded-sm border outline-none font-mono"
                style={{ backgroundColor: theme.input, borderColor: theme.fieldBorder, color: theme.text }}
              />
            </label>
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={facingPages}
              onChange={(e) => setFacingPages(e.target.checked)}
            />
            <span>Facing Pages</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t" style={{ borderColor: theme.divider }}>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-sm border cursor-pointer"
              style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-sm font-medium cursor-pointer"
              style={{ backgroundColor: theme.accentStrong, color: '#ffffff' }}
            >
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export interface ExportDialogProps {
  theme: ThemeTokens;
  doc: DocumentModel;
  onClose: () => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onExportJson: () => void;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({
  theme,
  doc,
  onClose,
  onExportPng,
  onExportSvg,
  onExportJson,
}) => {
  const spread = doc.spreads[doc.activeSpreadIndex];
  const spreadLabel = spread ? spread.pages.map((p) => p.number).join('–') : '1';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.58)' }}
    >
      <div
        className="w-full max-w-md rounded shadow-2xl border overflow-hidden"
        style={{ backgroundColor: theme.panel, borderColor: theme.border, color: theme.text }}
      >
        <div
          className="px-4 py-2.5 flex items-center justify-between border-b"
          style={{ backgroundColor: theme.panelDarker, borderColor: theme.divider }}
        >
          <span className="font-semibold text-[13px] flex items-center gap-2" style={{ color: theme.textStrong }}>
            <Download size={14} /> Export — {doc.title}
          </span>
          <button type="button" onClick={onClose} className="cursor-pointer opacity-75 hover:opacity-100">
            <X size={15} />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onExportPng();
              onClose();
            }}
            className="w-full p-3 rounded-sm border flex items-center gap-3 text-left cursor-pointer"
            style={{ backgroundColor: theme.panelDarker, borderColor: theme.fieldBorder }}
          >
            <ImageIcon size={18} style={{ color: theme.accent }} />
            <div>
              <div className="font-semibold text-[12.5px]" style={{ color: theme.textStrong }}>
                PNG Image (Active Spread: Pages {spreadLabel})
              </div>
              <div className="text-[11px]" style={{ color: theme.textDim }}>
                High-resolution 2× raster export of the current spread.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onExportSvg();
              onClose();
            }}
            className="w-full p-3 rounded-sm border flex items-center gap-3 text-left cursor-pointer"
            style={{ backgroundColor: theme.panelDarker, borderColor: theme.fieldBorder }}
          >
            <FileCode2 size={18} style={{ color: theme.accent }} />
            <div>
              <div className="font-semibold text-[12.5px]" style={{ color: theme.textStrong }}>
                SVG Vector (Active Spread: Pages {spreadLabel})
              </div>
              <div className="text-[11px]" style={{ color: theme.textDim }}>
                Editable vector markup with typography, shapes, gradients, and images.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onExportJson();
              onClose();
            }}
            className="w-full p-3 rounded-sm border flex items-center gap-3 text-left cursor-pointer"
            style={{ backgroundColor: theme.panelDarker, borderColor: theme.fieldBorder }}
          >
            <FileJson size={18} style={{ color: '#7bb51c' }} />
            <div>
              <div className="font-semibold text-[12.5px]" style={{ color: theme.textStrong }}>
                Patronus Document (.pdoc.json)
              </div>
              <div className="text-[11px]" style={{ color: theme.textDim }}>
                Full multi-page document with styles, swatches, layers, and spreads.
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
