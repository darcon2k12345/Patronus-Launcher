import React from 'react';
import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react';
import { ThemeTokens } from '../theme';
import { DocumentModel, Unit } from '../model/types';

export interface StatusBarProps {
  theme: ThemeTokens;
  doc: DocumentModel;
  zoom: number;
  onSetZoom: (z: number) => void;
  onFitSpread: () => void;
  onSelectSpread: (idx: number) => void;
  onCycleUnits: () => void;
  preflightErrors: number;
  statusMessage?: string;
}

const UNIT_LABELS: Record<Unit, string> = {
  picas: 'Picas',
  pt: 'Points',
  in: 'Inches',
  mm: 'Millimeters',
};

export const StatusBar: React.FC<StatusBarProps> = ({
  theme,
  doc,
  zoom,
  onSetZoom,
  onFitSpread,
  onSelectSpread,
  onCycleUnits,
  preflightErrors,
  statusMessage,
}) => {
  const spread = doc.spreads[doc.activeSpreadIndex];
  const spreadLabel = spread ? spread.pages.map((p) => p.number).join('–') : '1';

  return (
    <div
      className="h-6 shrink-0 flex items-center px-2 gap-3 border-t text-[11px] select-none"
      style={{
        backgroundColor: theme.panelDarker,
        borderColor: theme.divider,
        color: theme.text,
      }}
    >
      {/* Zoom Selector */}
      <div className="flex items-center gap-1">
        <select
          value={String(Math.round(zoom * 100))}
          onChange={(e) => {
            if (e.target.value === 'fit') {
              onFitSpread();
            } else {
              onSetZoom(parseInt(e.target.value, 10) / 100);
            }
          }}
          className="h-5 px-1 rounded-sm border text-[11px] outline-none cursor-pointer"
          style={{
            backgroundColor: theme.input,
            borderColor: theme.border,
            color: theme.text,
          }}
        >
          <option value={String(Math.round(zoom * 100))}>{(zoom * 100).toFixed(0)}%</option>
          <option value="fit">Fit Spread</option>
          <option value="50">50%</option>
          <option value="75">75%</option>
          <option value="83">83%</option>
          <option value="100">100%</option>
          <option value="125">125%</option>
          <option value="150">150%</option>
          <option value="200">200%</option>
        </select>
      </div>

      {/* Page Navigation */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => onSelectSpread(0)}
          disabled={doc.activeSpreadIndex === 0}
          title="First Spread"
          className="p-0.5 rounded-sm disabled:opacity-35 cursor-pointer"
          style={{ color: theme.icon }}
        >
          <ChevronsLeft size={12} />
        </button>
        <button
          type="button"
          onClick={() => onSelectSpread(Math.max(0, doc.activeSpreadIndex - 1))}
          disabled={doc.activeSpreadIndex === 0}
          title="Previous Spread"
          className="p-0.5 rounded-sm disabled:opacity-35 cursor-pointer"
          style={{ color: theme.icon }}
        >
          <ChevronLeft size={12} />
        </button>
        <select
          value={doc.activeSpreadIndex}
          onChange={(e) => onSelectSpread(Number(e.target.value))}
          className="h-5 px-1.5 rounded-sm border text-[11px] outline-none cursor-pointer"
          style={{
            backgroundColor: theme.input,
            borderColor: theme.border,
            color: theme.text,
          }}
        >
          {doc.spreads.map((sp, idx) => (
            <option key={sp.id} value={idx}>
              {sp.pages.map((p) => p.number).join('–')}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onSelectSpread(Math.min(doc.spreads.length - 1, doc.activeSpreadIndex + 1))}
          disabled={doc.activeSpreadIndex >= doc.spreads.length - 1}
          title="Next Spread"
          className="p-0.5 rounded-sm disabled:opacity-35 cursor-pointer"
          style={{ color: theme.icon }}
        >
          <ChevronRight size={12} />
        </button>
        <button
          type="button"
          onClick={() => onSelectSpread(doc.spreads.length - 1)}
          disabled={doc.activeSpreadIndex >= doc.spreads.length - 1}
          title="Last Spread"
          className="p-0.5 rounded-sm disabled:opacity-35 cursor-pointer"
          style={{ color: theme.icon }}
        >
          <ChevronsRight size={12} />
        </button>
      </div>

      {/* Preflight Profile + Status */}
      <div className="flex items-center gap-2 border-l pl-3" style={{ borderColor: theme.divider }}>
        <span style={{ color: theme.textDim }}>[Basic] (working)</span>
        <span className="flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full inline-block"
            style={{ backgroundColor: preflightErrors === 0 ? '#43b581' : '#f04747' }}
          />
          <span>
            {preflightErrors === 0
              ? 'No errors'
              : `${preflightErrors} ${preflightErrors === 1 ? 'error' : 'errors'}`}
          </span>
        </span>
      </div>

      <div className="flex-1 truncate text-right" style={{ color: theme.textDim }}>
        {statusMessage || `Pages ${spreadLabel} · ${doc.spreads.reduce((s, sp) => s + sp.pages.length, 0)} total`}
      </div>

      {/* Ruler Units toggle */}
      <button
        type="button"
        onClick={onCycleUnits}
        title="Click to cycle measurement units"
        className="px-1.5 h-4 rounded-sm border text-[10.5px] cursor-pointer"
        style={{
          backgroundColor: theme.input,
          borderColor: theme.border,
          color: theme.textDim,
        }}
      >
        {UNIT_LABELS[doc.units]}
      </button>
    </div>
  );
};
