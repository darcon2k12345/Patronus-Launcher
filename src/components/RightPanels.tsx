import React, { useState } from 'react';
import {
  Sliders,
  Layers,
  BookOpen,
  Palette,
  Type,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Plus,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
} from 'lucide-react';
import { ThemeTokens } from '../theme';
import {
  CornerStyle,
  DocumentModel,
  PageItem,
  RightPanelTab,
  Spread,
  TextAlign,
  VerticalAlign,
  WrapMode,
} from '../model/types';
import { formatMeasure, parseMeasure } from '../model/units';
import { resolveSwatchCss } from '../model/sample';

export interface RightPanelsProps {
  theme: ThemeTokens;
  doc: DocumentModel;
  spread: Spread;
  activeTab: RightPanelTab;
  onSelectTab: (tab: RightPanelTab) => void;
  selectedItem?: PageItem;
  onSelectIds: (ids: string[]) => void;
  onUpdateItem: (id: string, patch: Partial<PageItem>, recordHistory?: boolean) => void;
  onApplyParagraphStyle: (styleName: string) => void;
  onApplySwatch: (swatchName: string) => void;
  onAddSwatch: (name: string, hex: string) => void;
  onSelectSpread: (idx: number) => void;
  onAddPage: () => void;
  onDeleteSpread: (idx: number) => void;
  onToggleLayerVisible: (layerId: string) => void;
  onToggleLayerLocked: (layerId: string) => void;
  onAddLayer: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onToggleLockSelected: () => void;
  onFillPlaceholder: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onPlaceImage: () => void;
  strokeFront: boolean;
  onToggleStrokeFront: (front: boolean) => void;
}

const FONT_FAMILIES = ['Source Serif 4', 'Source Sans 3', 'Inter', 'JetBrains Mono'];

export const RightPanels: React.FC<RightPanelsProps> = ({
  theme,
  doc,
  spread,
  activeTab,
  onSelectTab,
  selectedItem,
  onSelectIds,
  onUpdateItem,
  onApplyParagraphStyle,
  onApplySwatch,
  onAddSwatch,
  onSelectSpread,
  onAddPage,
  onDeleteSpread,
  onToggleLayerVisible,
  onToggleLayerLocked,
  onAddLayer,
  onBringToFront,
  onSendToBack,
  onToggleLockSelected,
  onFillPlaceholder,
  onDuplicateSelected,
  onDeleteSelected,
  onPlaceImage,
  strokeFront,
  onToggleStrokeFront,
}) => {
  const [newSwatchName, setNewSwatchName] = useState('');
  const [newSwatchHex, setNewSwatchHex] = useState('#7bb51c');

  const MeasureField: React.FC<{
    label: string;
    value: number;
    onCommit: (v: number) => void;
  }> = ({ label, value, onCommit }) => {
    const [text, setText] = useState(formatMeasure(value, doc.units));
    const [focused, setFocused] = useState(false);

    const displayVal = focused ? text : formatMeasure(value, doc.units);

    return (
      <label className="flex items-center gap-1.5 min-w-0">
        <span className="w-3 text-[11px] shrink-0" style={{ color: theme.textDim }}>
          {label}
        </span>
        <input
          type="text"
          value={displayVal}
          onFocus={() => {
            setFocused(true);
            setText(formatMeasure(value, doc.units));
          }}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            setFocused(false);
            const parsed = parseMeasure(text, doc.units);
            if (parsed !== null) onCommit(parsed);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.target as HTMLInputElement).blur();
            }
          }}
          className="w-full h-5 px-1.5 rounded-sm border text-[11px] outline-none font-mono"
          style={{
            backgroundColor: theme.input,
            borderColor: focused ? theme.accent : theme.fieldBorder,
            color: theme.text,
          }}
        />
      </label>
    );
  };

  const renderSwatchChip = (name: string) => {
    const css = resolveSwatchCss(doc.swatches, name, 1);
    return (
      <span
        className={`w-4 h-4 rounded-[1px] border shrink-0 inline-block ${
          name === '[None]' ? 'swatch-none-bg' : ''
        }`}
        style={{
          background: name === '[None]' ? undefined : css,
          borderColor: theme.border,
        }}
      />
    );
  };

  const tabButton = (id: RightPanelTab, label: string) => {
    const active = activeTab === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelectTab(id)}
        className="px-2.5 h-7 text-[11.5px] font-medium border-b-2 cursor-pointer transition-colors"
        style={{
          backgroundColor: active ? theme.panel : 'transparent',
          borderColor: active ? theme.accent : 'transparent',
          color: active ? theme.textStrong : theme.textDim,
        }}
      >
        {label}
      </button>
    );
  };

  const itemKindLabel = selectedItem
    ? selectedItem.kind === 'text'
      ? 'Text frame'
      : selectedItem.kind === 'graphic'
      ? 'Graphic frame'
      : selectedItem.kind === 'ellipse'
      ? 'Ellipse'
      : selectedItem.kind === 'polygon'
      ? 'Polygon'
      : selectedItem.kind === 'line'
      ? 'Line'
      : 'Rectangle'
    : 'Document';

  return (
    <div className="shrink-0 flex h-full select-none">
      {/* Slim Docked Icon Strip */}
      <div
        className="w-8 flex flex-col items-center py-2 gap-1.5 border-l border-r"
        style={{
          backgroundColor: theme.panelDarker,
          borderColor: theme.divider,
        }}
      >
        {(
          [
            ['properties', 'Properties', <Sliders size={14} key="p" />],
            ['pages', 'Pages', <BookOpen size={14} key="pg" />],
            ['layers', 'Layers', <Layers size={14} key="l" />],
            ['swatches', 'Swatches', <Palette size={14} key="sw" />],
            ['styles', 'Styles', <Type size={14} key="st" />],
          ] as [RightPanelTab, string, React.ReactNode][]
        ).map(([tab, title, icon]) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              title={title}
              onClick={() => onSelectTab(tab)}
              className="w-6 h-6 flex items-center justify-center rounded-sm border cursor-pointer"
              style={{
                backgroundColor: active ? theme.well : 'transparent',
                borderColor: active ? theme.wellRim : 'transparent',
                color: active ? theme.textStrong : theme.icon,
              }}
            >
              {icon}
            </button>
          );
        })}
      </div>

      {/* Main Inspector Panel */}
      <div
        className="w-[272px] flex flex-col h-full overflow-hidden"
        style={{
          backgroundColor: theme.panel,
          color: theme.text,
        }}
      >
        {/* Tab Strip */}
        <div
          className="h-7 shrink-0 flex items-center border-b px-1 overflow-x-auto"
          style={{
            backgroundColor: theme.tabStrip,
            borderColor: theme.divider,
          }}
        >
          {tabButton('properties', 'Properties')}
          {tabButton('pages', 'Pages')}
          {tabButton('layers', 'Layers')}
          {tabButton('swatches', 'Swatches')}
          {tabButton('styles', 'Styles')}
        </div>

        {/* Panel Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-[11.5px]">
          {activeTab === 'properties' && (
            <>
              <div className="text-[11px] font-medium" style={{ color: theme.textDim }}>
                {itemKindLabel}
                {selectedItem ? ` — ${selectedItem.name}` : ` — ${doc.title}`}
              </div>

              {selectedItem ? (
                <>
                  {/* Transform Section */}
                  <section className="space-y-2 pb-2.5 border-b" style={{ borderColor: theme.divider }}>
                    <div className="font-semibold text-[11.5px]" style={{ color: theme.textStrong }}>
                      Transform
                    </div>
                    <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5">
                      <MeasureField
                        label="X"
                        value={selectedItem.x}
                        onCommit={(v) => onUpdateItem(selectedItem.id, { x: v }, true)}
                      />
                      <MeasureField
                        label="W"
                        value={selectedItem.width}
                        onCommit={(v) => onUpdateItem(selectedItem.id, { width: Math.max(12, v) }, true)}
                      />
                      <MeasureField
                        label="Y"
                        value={selectedItem.y}
                        onCommit={(v) => onUpdateItem(selectedItem.id, { y: v }, true)}
                      />
                      <MeasureField
                        label="H"
                        value={selectedItem.height}
                        onCommit={(v) => onUpdateItem(selectedItem.id, { height: Math.max(12, v) }, true)}
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="text-[11px]" style={{ color: theme.textDim }}>
                        Rotate
                      </span>
                      <input
                        type="number"
                        value={selectedItem.rotation}
                        onChange={(e) =>
                          onUpdateItem(selectedItem.id, { rotation: Number(e.target.value) || 0 }, true)
                        }
                        className="w-16 h-5 px-1.5 rounded-sm border text-[11px] outline-none font-mono"
                        style={{
                          backgroundColor: theme.input,
                          borderColor: theme.fieldBorder,
                          color: theme.text,
                        }}
                      />
                      <span className="text-[11px]" style={{ color: theme.textDim }}>
                        °
                      </span>
                    </div>
                  </section>

                  {/* Appearance Section */}
                  <section className="space-y-2 pb-2.5 border-b" style={{ borderColor: theme.divider }}>
                    <div className="font-semibold text-[11.5px]" style={{ color: theme.textStrong }}>
                      Appearance
                    </div>

                    {/* Fill */}
                    <div className="flex items-center gap-2">
                      <span className="w-12 text-[11px]" style={{ color: theme.textDim }}>
                        Fill
                      </span>
                      {renderSwatchChip(selectedItem.fill)}
                      <select
                        value={selectedItem.fill}
                        onChange={(e) => onUpdateItem(selectedItem.id, { fill: e.target.value }, true)}
                        className="flex-1 h-5 px-1 rounded-sm border text-[11px] outline-none"
                        style={{
                          backgroundColor: theme.input,
                          borderColor: theme.fieldBorder,
                          color: theme.text,
                        }}
                      >
                        {doc.swatches.map((s) => (
                          <option key={s.name} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Stroke */}
                    <div className="flex items-center gap-2">
                      <span className="w-12 text-[11px]" style={{ color: theme.textDim }}>
                        Stroke
                      </span>
                      {renderSwatchChip(selectedItem.stroke)}
                      <select
                        value={selectedItem.stroke}
                        onChange={(e) => onUpdateItem(selectedItem.id, { stroke: e.target.value }, true)}
                        className="flex-1 h-5 px-1 rounded-sm border text-[11px] outline-none min-w-0"
                        style={{
                          backgroundColor: theme.input,
                          borderColor: theme.fieldBorder,
                          color: theme.text,
                        }}
                      >
                        {doc.swatches
                          .filter((s) => s.kind !== 'gradient')
                          .map((s) => (
                            <option key={s.name} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        value={selectedItem.strokeWeight}
                        onChange={(e) =>
                          onUpdateItem(
                            selectedItem.id,
                            { strokeWeight: Math.max(0, Number(e.target.value) || 0) },
                            true
                          )
                        }
                        className="w-12 h-5 px-1 rounded-sm border text-[11px] outline-none font-mono"
                        style={{
                          backgroundColor: theme.input,
                          borderColor: theme.fieldBorder,
                          color: theme.text,
                        }}
                      />
                      <span className="text-[10.5px]" style={{ color: theme.textDim }}>
                        pt
                      </span>
                    </div>

                    {/* Opacity */}
                    <div className="flex items-center gap-2">
                      <span className="w-12 text-[11px]" style={{ color: theme.textDim }}>
                        Opacity
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(selectedItem.opacity * 100)}
                        onChange={(e) =>
                          onUpdateItem(selectedItem.id, { opacity: Number(e.target.value) / 100 }, false)
                        }
                        className="flex-1 accent-[#378ef0]"
                      />
                      <span className="w-9 text-right font-mono text-[11px]">
                        {Math.round(selectedItem.opacity * 100)}%
                      </span>
                    </div>

                    {/* Drop shadow */}
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedItem.dropShadow}
                        onChange={(e) =>
                          onUpdateItem(selectedItem.id, { dropShadow: e.target.checked }, true)
                        }
                      />
                      <span>Drop shadow</span>
                    </label>

                    {/* Corners */}
                    <div className="flex items-center gap-1.5">
                      <span className="w-12 text-[11px]" style={{ color: theme.textDim }}>
                        Corners
                      </span>
                      <div className="flex gap-1 flex-1">
                        {(['none', 'rounded', 'bevel', 'inset'] as CornerStyle[]).map((cs) => {
                          const active = selectedItem.cornerStyle === cs;
                          return (
                            <button
                              key={cs}
                              type="button"
                              onClick={() =>
                                onUpdateItem(
                                  selectedItem.id,
                                  { cornerStyle: cs, cornerRadius: cs === 'rounded' ? 10 : 0 },
                                  true
                                )
                              }
                              className="px-1.5 h-5 rounded-sm border text-[10.5px] capitalize cursor-pointer"
                              style={{
                                backgroundColor: active ? theme.accentStrong : theme.button,
                                borderColor: active ? theme.accent : theme.fieldBorder,
                                color: active ? '#ffffff' : theme.text,
                              }}
                            >
                              {cs}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Text Frame & Character Options */}
                  {selectedItem.kind === 'text' && !selectedItem.specTable && (
                    <section className="space-y-2 pb-2.5 border-b" style={{ borderColor: theme.divider }}>
                      <div className="font-semibold text-[11.5px]" style={{ color: theme.textStrong }}>
                        Text Frame & Character
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex items-center gap-1.5">
                          <span className="text-[11px]" style={{ color: theme.textDim }}>
                            Columns
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={6}
                            value={selectedItem.columns ?? 1}
                            onChange={(e) =>
                              onUpdateItem(
                                selectedItem.id,
                                { columns: Math.max(1, Math.min(6, Number(e.target.value) || 1)) },
                                true
                              )
                            }
                            className="w-12 h-5 px-1.5 rounded-sm border text-[11px] outline-none font-mono"
                            style={{
                              backgroundColor: theme.input,
                              borderColor: theme.fieldBorder,
                              color: theme.text,
                            }}
                          />
                        </label>
                        <MeasureField
                          label="G"
                          value={selectedItem.gutter ?? 14}
                          onCommit={(v) => onUpdateItem(selectedItem.id, { gutter: Math.max(0, v) }, true)}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <MeasureField
                          label="In"
                          value={selectedItem.inset ?? 0}
                          onCommit={(v) => onUpdateItem(selectedItem.id, { inset: Math.max(0, v) }, true)}
                        />
                        <div className="flex items-center gap-1">
                          <span className="text-[11px]" style={{ color: theme.textDim }}>
                            Size
                          </span>
                          <input
                            type="number"
                            min={6}
                            max={144}
                            step={0.5}
                            value={selectedItem.fontSize ?? 10}
                            onChange={(e) =>
                              onUpdateItem(
                                selectedItem.id,
                                {
                                  fontSize: Math.max(6, Number(e.target.value) || 10),
                                  leading: Math.max(8, (Number(e.target.value) || 10) * 1.32),
                                },
                                true
                              )
                            }
                            className="w-14 h-5 px-1 rounded-sm border text-[11px] outline-none font-mono"
                            style={{
                              backgroundColor: theme.input,
                              borderColor: theme.fieldBorder,
                              color: theme.text,
                            }}
                          />
                        </div>
                      </div>

                      {/* Font family & style */}
                      <div className="flex items-center gap-1.5">
                        <select
                          value={selectedItem.fontFamily || 'Source Serif 4'}
                          onChange={(e) =>
                            onUpdateItem(selectedItem.id, { fontFamily: e.target.value }, true)
                          }
                          className="flex-1 h-5 px-1 rounded-sm border text-[11px] outline-none"
                          style={{
                            backgroundColor: theme.input,
                            borderColor: theme.fieldBorder,
                            color: theme.text,
                          }}
                        >
                          {FONT_FAMILIES.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateItem(
                              selectedItem.id,
                              { fontWeight: (selectedItem.fontWeight ?? 400) >= 600 ? 400 : 700 },
                              true
                            )
                          }
                          className="w-6 h-5 rounded-sm border font-bold text-[11px] cursor-pointer"
                          style={{
                            backgroundColor:
                              (selectedItem.fontWeight ?? 400) >= 600 ? theme.accentStrong : theme.button,
                            borderColor: theme.fieldBorder,
                            color: (selectedItem.fontWeight ?? 400) >= 600 ? '#fff' : theme.text,
                          }}
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateItem(
                              selectedItem.id,
                              { fontStyle: selectedItem.fontStyle === 'italic' ? 'normal' : 'italic' },
                              true
                            )
                          }
                          className="w-6 h-5 rounded-sm border italic text-[11px] cursor-pointer"
                          style={{
                            backgroundColor:
                              selectedItem.fontStyle === 'italic' ? theme.accentStrong : theme.button,
                            borderColor: theme.fieldBorder,
                            color: selectedItem.fontStyle === 'italic' ? '#fff' : theme.text,
                          }}
                        >
                          I
                        </button>
                      </div>

                      {/* Text Color */}
                      <div className="flex items-center gap-2">
                        <span className="w-12 text-[11px]" style={{ color: theme.textDim }}>
                          Ink
                        </span>
                        {renderSwatchChip(selectedItem.textColor || '[Black]')}
                        <select
                          value={selectedItem.textColor || '[Black]'}
                          onChange={(e) => onUpdateItem(selectedItem.id, { textColor: e.target.value }, true)}
                          className="flex-1 h-5 px-1 rounded-sm border text-[11px] outline-none"
                          style={{
                            backgroundColor: theme.input,
                            borderColor: theme.fieldBorder,
                            color: theme.text,
                          }}
                        >
                          {doc.swatches
                            .filter((s) => s.kind === 'color')
                            .map((s) => (
                              <option key={s.name} value={s.name}>
                                {s.name}
                              </option>
                            ))}
                        </select>
                      </div>

                      {/* Horizontal & Vertical Alignment */}
                      <div className="flex items-center gap-1.5">
                        <span className="w-12 text-[11px]" style={{ color: theme.textDim }}>
                          Para
                        </span>
                        <div className="flex gap-1">
                          {(
                            [
                              ['left', <AlignLeft size={12} key="l" />],
                              ['center', <AlignCenter size={12} key="c" />],
                              ['right', <AlignRight size={12} key="r" />],
                              ['justify', <AlignJustify size={12} key="j" />],
                            ] as [TextAlign, React.ReactNode][]
                          ).map(([al, icon]) => {
                            const active = (selectedItem.textAlign ?? 'left') === al;
                            return (
                              <button
                                key={al}
                                type="button"
                                onClick={() => onUpdateItem(selectedItem.id, { textAlign: al }, true)}
                                className="w-6 h-5 flex items-center justify-center rounded-sm border cursor-pointer"
                                style={{
                                  backgroundColor: active ? theme.accentStrong : theme.button,
                                  borderColor: active ? theme.accent : theme.fieldBorder,
                                  color: active ? '#fff' : theme.text,
                                }}
                              >
                                {icon}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="w-12 text-[11px]" style={{ color: theme.textDim }}>
                          Align
                        </span>
                        <div className="flex gap-1">
                          {(['top', 'center', 'bottom', 'justify'] as VerticalAlign[]).map((va) => {
                            const active = (selectedItem.verticalAlign ?? 'top') === va;
                            return (
                              <button
                                key={va}
                                type="button"
                                onClick={() => onUpdateItem(selectedItem.id, { verticalAlign: va }, true)}
                                className="px-1.5 h-5 rounded-sm border text-[10.5px] capitalize cursor-pointer"
                                style={{
                                  backgroundColor: active ? theme.accentStrong : theme.button,
                                  borderColor: active ? theme.accent : theme.fieldBorder,
                                  color: active ? '#fff' : theme.text,
                                }}
                              >
                                {va}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Text Wrap Section */}
                  <section className="space-y-2 pb-2.5 border-b" style={{ borderColor: theme.divider }}>
                    <div className="font-semibold text-[11.5px]" style={{ color: theme.textStrong }}>
                      Text Wrap
                    </div>
                    <div className="flex gap-1">
                      {(
                        [
                          ['none', 'No Wrap'],
                          ['boundingBox', 'Wrap Box'],
                          ['jumpObject', 'Jump'],
                        ] as [WrapMode, string][]
                      ).map(([wm, lbl]) => {
                        const active = selectedItem.wrapMode === wm;
                        return (
                          <button
                            key={wm}
                            type="button"
                            onClick={() =>
                              onUpdateItem(
                                selectedItem.id,
                                { wrapMode: wm, wrapOffset: wm === 'none' ? 0 : selectedItem.wrapOffset || 10 },
                                true
                              )
                            }
                            className="px-2 h-5 rounded-sm border text-[10.5px] cursor-pointer"
                            style={{
                              backgroundColor: active ? theme.accentStrong : theme.button,
                              borderColor: active ? theme.accent : theme.fieldBorder,
                              color: active ? '#fff' : theme.text,
                            }}
                          >
                            {lbl}
                          </button>
                        );
                      })}
                    </div>
                    {selectedItem.wrapMode !== 'none' && (
                      <MeasureField
                        label="Off"
                        value={selectedItem.wrapOffset}
                        onCommit={(v) =>
                          onUpdateItem(selectedItem.id, { wrapOffset: Math.max(0, v) }, true)
                        }
                      />
                    )}
                  </section>

                  {/* Quick Actions */}
                  <section className="space-y-1.5">
                    <div className="font-semibold text-[11.5px]" style={{ color: theme.textStrong }}>
                      Quick Actions
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: selectedItem.locked ? 'Unlock' : 'Lock', onClick: onToggleLockSelected },
                        { label: 'Bring to Front', onClick: onBringToFront },
                        { label: 'Send to Back', onClick: onSendToBack },
                        { label: 'Duplicate', onClick: onDuplicateSelected },
                        ...(selectedItem.kind === 'text'
                          ? [{ label: 'Fill with Placeholder Text', onClick: onFillPlaceholder }]
                          : []),
                        ...(selectedItem.kind === 'graphic'
                          ? [{ label: 'Replace Image…', onClick: onPlaceImage }]
                          : []),
                        { label: 'Delete', onClick: onDeleteSelected },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          type="button"
                          onClick={btn.onClick}
                          className="px-2 py-1 rounded-sm border text-[11px] cursor-pointer"
                          style={{
                            backgroundColor: theme.button,
                            borderColor: theme.fieldBorder,
                            color: theme.text,
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.hover)}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = theme.button)}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              ) : (
                /* Document-level properties when nothing selected */
                <div className="space-y-3">
                  <section className="space-y-1.5 pb-2.5 border-b" style={{ borderColor: theme.divider }}>
                    <div className="font-semibold text-[11.5px]" style={{ color: theme.textStrong }}>
                      Document Setup
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span style={{ color: theme.textDim }}>Width: </span>
                        <span className="font-mono">{formatMeasure(doc.pageWidth, doc.units)}</span>
                      </div>
                      <div>
                        <span style={{ color: theme.textDim }}>Height: </span>
                        <span className="font-mono">{formatMeasure(doc.pageHeight, doc.units)}</span>
                      </div>
                      <div>
                        <span style={{ color: theme.textDim }}>Bleed: </span>
                        <span className="font-mono">{formatMeasure(doc.bleed, doc.units)}</span>
                      </div>
                      <div>
                        <span style={{ color: theme.textDim }}>Columns: </span>
                        <span className="font-mono">{doc.columns}</span>
                      </div>
                    </div>
                    <div className="text-[11px]" style={{ color: theme.textDim }}>
                      Facing pages: {doc.facingPages ? 'On' : 'Off'} ·{' '}
                      {doc.spreads.reduce((acc, s) => acc + s.pages.length, 0)} pages
                    </div>
                  </section>

                  <section className="space-y-1.5">
                    <div className="font-semibold text-[11.5px]" style={{ color: theme.textStrong }}>
                      Quick Actions
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={onAddPage}
                        className="px-2 py-1 rounded-sm border text-[11px] cursor-pointer"
                        style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
                      >
                        Add Page
                      </button>
                      <button
                        type="button"
                        onClick={onPlaceImage}
                        className="px-2 py-1 rounded-sm border text-[11px] cursor-pointer"
                        style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
                      >
                        Place Image…
                      </button>
                    </div>
                    <p className="text-[11px] pt-1 leading-relaxed" style={{ color: theme.textDim }}>
                      Click any frame on the spread to inspect or edit it, double-click text to type
                      inline, or pick a tool on the left to draw new frames.
                    </p>
                  </section>
                </div>
              )}
            </>
          )}

          {/* PAGES TAB */}
          {activeTab === 'pages' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold" style={{ color: theme.textStrong }}>
                  A-Parent
                </span>
                <span className="text-[10.5px]" style={{ color: theme.textDim }}>
                  Running folios & rule
                </span>
              </div>
              <div
                className="p-2 rounded border flex justify-center gap-0.5"
                style={{ backgroundColor: theme.panelDarker, borderColor: theme.divider }}
              >
                <div className="w-10 h-13 bg-white text-[#333] text-[8px] flex items-end p-1 shadow-sm">
                  A
                </div>
                <div className="w-10 h-13 bg-white text-[#333] text-[8px] flex items-end justify-end p-1 shadow-sm">
                  A
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: theme.divider }}>
                <span className="font-semibold" style={{ color: theme.textStrong }}>
                  Document Spreads
                </span>
                <button
                  type="button"
                  onClick={onAddPage}
                  title="Insert Page"
                  className="px-1.5 py-0.5 rounded-sm border flex items-center gap-1 text-[10.5px] cursor-pointer"
                  style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
                >
                  <Plus size={11} /> Page
                </button>
              </div>

              <div className="space-y-2">
                {doc.spreads.map((sp, idx) => {
                  const active = idx === doc.activeSpreadIndex;
                  return (
                    <div
                      key={sp.id}
                      onClick={() => onSelectSpread(idx)}
                      className="p-2 rounded border cursor-pointer flex items-center justify-between"
                      style={{
                        backgroundColor: active ? theme.rowSelected : theme.panelDarker,
                        borderColor: active ? theme.accent : theme.divider,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex gap-0.5">
                          {sp.pages.map((p) => (
                            <div
                              key={p.id}
                              className="w-8 h-10 bg-white text-[#222] text-[9px] font-medium flex flex-col items-center justify-center shadow-sm"
                            >
                              <span>{p.number}</span>
                              {p.useParent && <span className="text-[7px] text-[#777]">A</span>}
                            </div>
                          ))}
                        </div>
                        <div>
                          <div className="font-medium text-[11.5px]" style={{ color: theme.textStrong }}>
                            {sp.pages.length === 1
                              ? `Page ${sp.pages[0].number}`
                              : `Pages ${sp.pages[0].number}–${sp.pages[1].number}`}
                          </div>
                          <div className="text-[10.5px]" style={{ color: theme.textDim }}>
                            {sp.items.length} items
                          </div>
                        </div>
                      </div>
                      {doc.spreads.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSpread(idx);
                          }}
                          title="Delete Spread"
                          className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* LAYERS TAB */}
          {activeTab === 'layers' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold" style={{ color: theme.textStrong }}>
                  Layers
                </span>
                <button
                  type="button"
                  onClick={onAddLayer}
                  className="px-1.5 py-0.5 rounded-sm border flex items-center gap-1 text-[10.5px] cursor-pointer"
                  style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
                >
                  <Plus size={11} /> New
                </button>
              </div>

              <div className="space-y-1">
                {doc.layers.map((layer) => {
                  const layerItems = spread.items.filter((i) => i.layerId === layer.id);
                  return (
                    <div
                      key={layer.id}
                      className="rounded border overflow-hidden"
                      style={{ borderColor: theme.divider, backgroundColor: theme.panelDarker }}
                    >
                      <div className="px-2 py-1.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleLayerVisible(layer.id)}
                          className="cursor-pointer opacity-80 hover:opacity-100"
                          title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                        >
                          {layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleLayerLocked(layer.id)}
                          className="cursor-pointer opacity-80 hover:opacity-100"
                          title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                        >
                          {layer.locked ? <Lock size={12} /> : <Unlock size={12} />}
                        </button>
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: layer.color }}
                        />
                        <span className="flex-1 font-medium truncate" style={{ color: theme.textStrong }}>
                          {layer.name}
                        </span>
                        <span className="text-[10px]" style={{ color: theme.textDim }}>
                          {layerItems.length}
                        </span>
                      </div>

                      {layerItems.length > 0 && (
                        <div className="border-t py-0.5" style={{ borderColor: theme.divider }}>
                          {[...layerItems].reverse().map((it) => {
                            const sel = selectedItem?.id === it.id;
                            return (
                              <button
                                key={it.id}
                                type="button"
                                onClick={() => onSelectIds([it.id])}
                                className="w-full px-6 py-1 flex items-center justify-between text-left text-[11px] cursor-pointer"
                                style={{
                                  backgroundColor: sel ? theme.rowSelected : 'transparent',
                                  color: sel ? theme.textStrong : theme.text,
                                }}
                              >
                                <span className="truncate">{it.name}</span>
                                <span className="text-[9.5px] uppercase opacity-65">{it.kind}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SWATCHES TAB */}
          {activeTab === 'swatches' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold" style={{ color: theme.textStrong }}>
                  Swatches
                </span>
                <div className="flex gap-1 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() => onToggleStrokeFront(false)}
                    className="px-1.5 py-0.5 rounded-sm border cursor-pointer"
                    style={{
                      backgroundColor: !strokeFront ? theme.accentStrong : theme.button,
                      borderColor: theme.fieldBorder,
                      color: !strokeFront ? '#fff' : theme.text,
                    }}
                  >
                    Fill
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleStrokeFront(true)}
                    className="px-1.5 py-0.5 rounded-sm border cursor-pointer"
                    style={{
                      backgroundColor: strokeFront ? theme.accentStrong : theme.button,
                      borderColor: theme.fieldBorder,
                      color: strokeFront ? '#fff' : theme.text,
                    }}
                  >
                    Stroke
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                {doc.swatches.map((sw) => (
                  <button
                    key={sw.name}
                    type="button"
                    onClick={() => onApplySwatch(sw.name)}
                    className="w-full px-2 py-1.5 rounded-sm flex items-center gap-2 text-left cursor-pointer border border-transparent"
                    style={{ backgroundColor: theme.panelDarker }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = theme.accent)}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'transparent')}
                  >
                    {renderSwatchChip(sw.name)}
                    <span className="flex-1 truncate">{sw.name}</span>
                    {sw.cmyk && (
                      <span className="text-[9.5px] font-mono opacity-65">
                        CMYK
                      </span>
                    )}
                    {sw.kind === 'gradient' && (
                      <span className="text-[9.5px] font-mono opacity-65">GRAD</span>
                    )}
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t space-y-1.5" style={{ borderColor: theme.divider }}>
                <div className="text-[11px] font-medium" style={{ color: theme.textDim }}>
                  New Color Swatch
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={newSwatchHex}
                    onChange={(e) => setNewSwatchHex(e.target.value)}
                    className="w-7 h-6 p-0 border rounded-sm cursor-pointer bg-transparent"
                    style={{ borderColor: theme.fieldBorder }}
                  />
                  <input
                    type="text"
                    value={newSwatchName}
                    onChange={(e) => setNewSwatchName(e.target.value)}
                    placeholder="Swatch name"
                    className="flex-1 h-6 px-1.5 rounded-sm border text-[11px] outline-none"
                    style={{
                      backgroundColor: theme.input,
                      borderColor: theme.fieldBorder,
                      color: theme.text,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const name = newSwatchName.trim() || newSwatchHex.toUpperCase();
                      onAddSwatch(name, newSwatchHex);
                      setNewSwatchName('');
                    }}
                    className="px-2 h-6 rounded-sm border text-[11px] cursor-pointer"
                    style={{ backgroundColor: theme.button, borderColor: theme.fieldBorder }}
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STYLES TAB */}
          {activeTab === 'styles' && (
            <div className="space-y-3">
              <div className="font-semibold" style={{ color: theme.textStrong }}>
                Paragraph Styles
              </div>
              <div className="space-y-1">
                {doc.paragraphStyles.map((st) => {
                  const active = selectedItem?.paragraphStyle === st.name;
                  return (
                    <button
                      key={st.name}
                      type="button"
                      onClick={() => onApplyParagraphStyle(st.name)}
                      className="w-full px-2 py-1.5 rounded-sm flex items-center justify-between text-left cursor-pointer border"
                      style={{
                        backgroundColor: active ? theme.rowSelected : theme.panelDarker,
                        borderColor: active ? theme.accent : 'transparent',
                        color: active ? theme.textStrong : theme.text,
                      }}
                    >
                      <span className="truncate">{st.name}</span>
                      <span className="text-[10px] font-mono opacity-70">
                        {st.fontSize}pt
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10.5px]" style={{ color: theme.textDim }}>
                Select a text frame and click any style to apply its font, leading, tracking, alignment, and ink color.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
