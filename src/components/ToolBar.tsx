import React, { useState } from 'react';
import {
  MousePointer2,
  MousePointer,
  FileSpreadsheet,
  Type,
  Minus,
  PenTool,
  Frame,
  Square,
  Circle,
  Hexagon,
  SlidersHorizontal,
  Pipette,
  Hand,
  Search,
  ChevronsRight,
  ChevronsLeft,
  ArrowLeftRight,
  Eye,
  Monitor,
  LayoutTemplate,
} from 'lucide-react';
import { ThemeTokens } from '../theme';
import { ScreenMode, Swatch, ToolId, ViewOptions } from '../model/types';
import { resolveSwatchCss } from '../model/sample';

interface ToolDef {
  id: ToolId;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
}

const TOOL_GROUPS: (ToolDef | 'sep')[] = [
  { id: 'selection', label: 'Selection Tool', shortcut: 'V', icon: <MousePointer2 size={14} /> },
  { id: 'directSelect', label: 'Direct Selection Tool', shortcut: 'A', icon: <MousePointer size={14} /> },
  { id: 'page', label: 'Page Tool', shortcut: 'Shift+P', icon: <FileSpreadsheet size={14} /> },
  'sep',
  { id: 'type', label: 'Type Tool', shortcut: 'T', icon: <Type size={14} /> },
  { id: 'line', label: 'Line Tool', shortcut: '\\', icon: <Minus size={14} className="-rotate-45" /> },
  { id: 'pen', label: 'Pen Tool', shortcut: 'P', icon: <PenTool size={14} /> },
  'sep',
  { id: 'rectFrame', label: 'Rectangle Frame Tool', shortcut: 'F', icon: <Frame size={14} /> },
  { id: 'rect', label: 'Rectangle Tool', shortcut: 'M', icon: <Square size={14} /> },
  { id: 'ellipse', label: 'Ellipse Tool', shortcut: 'L', icon: <Circle size={14} /> },
  { id: 'polygon', label: 'Polygon Tool', shortcut: 'G', icon: <Hexagon size={14} /> },
  'sep',
  { id: 'gradient', label: 'Gradient Swatch Tool', shortcut: 'G', icon: <SlidersHorizontal size={14} /> },
  { id: 'eyedropper', label: 'Eyedropper Tool', shortcut: 'I', icon: <Pipette size={14} /> },
  'sep',
  { id: 'hand', label: 'Hand Tool', shortcut: 'H', icon: <Hand size={14} /> },
  { id: 'zoom', label: 'Zoom Tool', shortcut: 'Z', icon: <Search size={14} /> },
];

export interface ToolBarProps {
  theme: ThemeTokens;
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  swatches: Swatch[];
  fillSwatch: string;
  strokeSwatch: string;
  strokeFront: boolean;
  onToggleStrokeFront: (front: boolean) => void;
  onSwapFillStroke: () => void;
  onDefaultFillStroke: () => void;
  onApplyNone: () => void;
  viewOptions: ViewOptions;
  onToggleViewOption: (key: keyof ViewOptions) => void;
  screenMode: ScreenMode;
  onSetScreenMode: (m: ScreenMode) => void;
}

export const ToolBar: React.FC<ToolBarProps> = ({
  theme,
  activeTool,
  onSelectTool,
  swatches,
  fillSwatch,
  strokeSwatch,
  strokeFront,
  onToggleStrokeFront,
  onSwapFillStroke,
  onDefaultFillStroke,
  onApplyNone,
  viewOptions,
  onToggleViewOption,
  screenMode,
  onSetScreenMode,
}) => {
  const [doubleCol, setDoubleCol] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);

  const fillCss = resolveSwatchCss(swatches, fillSwatch, 1);
  const strokeCss = resolveSwatchCss(swatches, strokeSwatch, 1);

  return (
    <div
      className="shrink-0 flex flex-col items-center py-1.5 border-r select-none relative z-20"
      style={{
        width: doubleCol ? 64 : 38,
        backgroundColor: theme.panel,
        borderColor: theme.divider,
      }}
    >
      {/* Collapse / Double-column toggle */}
      <button
        type="button"
        onClick={() => setDoubleCol((v) => !v)}
        title="Toggle Double Column"
        className="h-4 w-7 mb-1 flex items-center justify-center rounded-sm cursor-pointer opacity-75 hover:opacity-100"
        style={{ color: theme.icon }}
      >
        {doubleCol ? <ChevronsLeft size={12} /> : <ChevronsRight size={12} />}
      </button>

      {/* Tool Buttons */}
      <div
        className={`w-full px-1 flex-1 overflow-y-auto ${
          doubleCol ? 'grid grid-cols-2 gap-0.5 auto-rows-min' : 'flex flex-col items-center gap-0.5'
        }`}
      >
        {TOOL_GROUPS.map((entry, idx) => {
          if (entry === 'sep') {
            return (
              <div
                key={`sep-${idx}`}
                className={doubleCol ? 'col-span-2 my-1 border-t mx-1' : 'w-5 my-1 border-t'}
                style={{ borderColor: theme.divider }}
              />
            );
          }
          const active = activeTool === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => onSelectTool(entry.id)}
              title={`${entry.label} (${entry.shortcut})`}
              className="h-6 w-7 mx-auto flex items-center justify-center rounded-sm border cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? theme.well : 'transparent',
                borderColor: active ? theme.wellRim : 'transparent',
                color: active ? theme.textStrong : theme.icon,
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.backgroundColor = theme.hover;
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              {entry.icon}
            </button>
          );
        })}

        {/* Divider before Fill / Stroke proxy */}
        <div
          className={doubleCol ? 'col-span-2 my-1.5 border-t mx-1' : 'w-6 my-1.5 border-t'}
          style={{ borderColor: theme.divider }}
        />

        {/* Fill / Stroke Proxy */}
        <div className={doubleCol ? 'col-span-2 flex flex-col items-center gap-1.5' : 'flex flex-col items-center gap-1.5'}>
          <div className="flex items-center justify-between w-7">
            <button
              type="button"
              onClick={onDefaultFillStroke}
              title="Default Fill and Stroke (D)"
              className="w-3 h-3 relative cursor-pointer"
            >
              <span className="absolute left-0 top-0 w-2 h-2 bg-white border border-black" />
              <span className="absolute right-0 bottom-0 w-2 h-2 border border-black bg-transparent" />
            </button>
            <button
              type="button"
              onClick={onSwapFillStroke}
              title="Swap Fill and Stroke (Shift+X)"
              className="cursor-pointer opacity-80 hover:opacity-100"
              style={{ color: theme.icon }}
            >
              <ArrowLeftRight size={10} />
            </button>
          </div>

          {/* Overlapping Fill & Stroke squares */}
          <div className="relative w-7 h-7">
            {/* Stroke Box */}
            <button
              type="button"
              onClick={() => onToggleStrokeFront(true)}
              title={`Stroke: ${strokeSwatch} (X)`}
              className={`absolute right-0 bottom-0 w-[18px] h-[18px] border cursor-pointer ${
                strokeSwatch === '[None]' ? 'swatch-none-bg' : ''
              }`}
              style={{
                zIndex: strokeFront ? 2 : 1,
                background: strokeSwatch === '[None]' ? undefined : strokeCss,
                borderColor: theme.border,
              }}
            >
              <span
                className="block w-2 h-2 mx-auto border"
                style={{
                  backgroundColor: theme.panel,
                  borderColor: theme.border,
                }}
              />
            </button>
            {/* Fill Box */}
            <button
              type="button"
              onClick={() => onToggleStrokeFront(false)}
              title={`Fill: ${fillSwatch} (X)`}
              className={`absolute left-0 top-0 w-[18px] h-[18px] border cursor-pointer ${
                fillSwatch === '[None]' ? 'swatch-none-bg' : ''
              }`}
              style={{
                zIndex: strokeFront ? 1 : 2,
                background: fillSwatch === '[None]' ? undefined : fillCss,
                borderColor: theme.border,
              }}
            />
          </div>

          {/* Apply None button */}
          <button
            type="button"
            onClick={onApplyNone}
            title="Apply None (/)"
            className="w-6 h-4 rounded-sm border flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: theme.well,
              borderColor: theme.wellRim,
            }}
          >
            <span className="w-3 h-3 block border border-black/50 swatch-none-bg" />
          </button>
        </div>

        <div
          className={doubleCol ? 'col-span-2 my-1 border-t mx-1' : 'w-6 my-1 border-t'}
          style={{ borderColor: theme.divider }}
        />

        {/* View Options & Screen Mode */}
        <div className={doubleCol ? 'col-span-2 flex flex-col items-center gap-1' : 'flex flex-col items-center gap-1'}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setViewMenuOpen((v) => !v)}
              title="View Options"
              className="h-6 w-7 flex items-center justify-center rounded-sm cursor-pointer"
              style={{
                backgroundColor: viewMenuOpen ? theme.well : 'transparent',
                color: theme.icon,
              }}
            >
              <Eye size={14} />
            </button>
            {viewMenuOpen && (
              <div
                className="fixed left-10 bottom-16 w-48 py-1 rounded shadow-xl border z-50"
                style={{
                  backgroundColor: theme.panel,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              >
                {(
                  [
                    ['frameEdges', 'Frame Edges'],
                    ['rulers', 'Rulers'],
                    ['guides', 'Guides & Columns'],
                    ['baselineGrid', 'Baseline Grid'],
                    ['textThreads', 'Text Threads'],
                    ['hiddenCharacters', 'Hidden Characters'],
                  ] as [keyof ViewOptions, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleViewOption(key)}
                    className="w-full px-2.5 py-1 flex items-center gap-2 text-left text-[11.5px] cursor-pointer"
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.hover)}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <span className="w-3">{viewOptions[key] ? '✓' : ''}</span>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSetScreenMode(screenMode === 'normal' ? 'preview' : 'normal')}
            title={screenMode === 'normal' ? 'Switch to Preview Mode (W)' : 'Switch to Normal Mode (W)'}
            className="h-6 w-7 flex items-center justify-center rounded-sm border cursor-pointer"
            style={{
              backgroundColor: theme.well,
              borderColor: theme.wellRim,
              color: theme.textStrong,
            }}
          >
            {screenMode === 'preview' ? <Monitor size={14} /> : <LayoutTemplate size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
};
