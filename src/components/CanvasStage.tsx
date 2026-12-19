import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThemeTokens } from '../theme';
import {
  DocumentModel,
  PageItem,
  ScreenMode,
  Spread,
  ToolId,
  ViewOptions,
} from '../model/types';
import { resolveSwatchCss } from '../model/sample';
import { formatMeasure, formatRulerLabel, rulerMajorStep } from '../model/units';

export interface CanvasStageProps {
  theme: ThemeTokens;
  doc: DocumentModel;
  spread: Spread;
  zoom: number;
  pan: { x: number; y: number };
  onPanChange: (p: { x: number; y: number }) => void;
  onZoomChange: (z: number) => void;
  activeTool: ToolId;
  selectedIds: string[];
  onSelectIds: (ids: string[]) => void;
  editingTextId: string | null;
  onSetEditingTextId: (id: string | null) => void;
  onUpdateItem: (id: string, patch: Partial<PageItem>, recordHistory?: boolean) => void;
  onCreateItem: (item: PageItem) => void;
  onSampleColor: (item: PageItem) => void;
  viewOptions: ViewOptions;
  screenMode: ScreenMode;
  viewportRef: React.RefObject<HTMLDivElement | null>;
}

type HandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface DragState {
  mode: 'move' | 'resize' | 'create' | 'pan';
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
  itemId?: string;
  handle?: HandleDir;
  origRect?: { x: number; y: number; width: number; height: number };
  createStartDoc?: { x: number; y: number };
  createRect?: { x: number; y: number; width: number; height: number };
  moved?: boolean;
}

const RULER_SIZE = 20;

export const CanvasStage: React.FC<CanvasStageProps> = ({
  theme,
  doc,
  spread,
  zoom,
  pan,
  onPanChange,
  onZoomChange,
  activeTool,
  selectedIds,
  onSelectIds,
  editingTextId,
  onSetEditingTextId,
  onUpdateItem,
  onCreateItem,
  onSampleColor,
  viewOptions,
  screenMode,
  viewportRef,
}) => {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [cursorDoc, setCursorDoc] = useState<{ x: number; y: number } | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);
  const [stageSize, setStageSize] = useState({ w: 960, h: 700 });

  const spreadWidth = spread.pages.length * doc.pageWidth;
  const spreadHeight = doc.pageHeight;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setStageSize({
          w: Math.max(100, Math.round(entry.contentRect.width)),
          h: Math.max(100, Math.round(entry.contentRect.height)),
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewportRef]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !editingTextId) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          setSpacePressed(true);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [editingTextId]);

  const showRulers = viewOptions.rulers && screenMode !== 'preview';
  const showGuides = viewOptions.guides && screenMode === 'normal';
  const showFrameEdges = viewOptions.frameEdges && screenMode === 'normal';
  const showBleed = screenMode === 'normal' || screenMode === 'bleed';

  // Spread screen origin inside canvas viewport
  const originX = (stageSize.w - spreadWidth * zoom) / 2 + pan.x;
  const originY = (stageSize.h - spreadHeight * zoom) / 2 + pan.y;

  const clientToDoc = useCallback(
    (clientX: number, clientY: number) => {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - originX) / zoom,
        y: (sy - originY) / zoom,
      };
    },
    [originX, originY, zoom, viewportRef]
  );

  const isCreationTool =
    activeTool === 'type' ||
    activeTool === 'rectFrame' ||
    activeTool === 'rect' ||
    activeTool === 'ellipse' ||
    activeTool === 'polygon' ||
    activeTool === 'line';

  const handleStageMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || activeTool === 'hand' || spacePressed) {
      e.preventDefault();
      setDrag({
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
      });
      return;
    }

    if (activeTool === 'zoom') {
      e.preventDefault();
      const factor = e.altKey ? 1 / 1.25 : 1.25;
      onZoomChange(Math.max(0.25, Math.min(3, zoom * factor)));
      return;
    }

    if (e.button !== 0) return;

    if (isCreationTool) {
      const pt = clientToDoc(e.clientX, e.clientY);
      setDrag({
        mode: 'create',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        createStartDoc: pt,
        createRect: { x: pt.x, y: pt.y, width: 0, height: 0 },
      });
      onSetEditingTextId(null);
      return;
    }

    // Clicked empty pasteboard / page background
    onSelectIds([]);
    onSetEditingTextId(null);
  };

  const handleItemMouseDown = (e: React.MouseEvent, item: PageItem) => {
    if (activeTool === 'hand' || spacePressed || e.button === 1) return;
    e.stopPropagation();

    if (activeTool === 'zoom') {
      const factor = e.altKey ? 1 / 1.25 : 1.25;
      onZoomChange(Math.max(0.25, Math.min(3, zoom * factor)));
      return;
    }

    if (activeTool === 'eyedropper') {
      onSampleColor(item);
      return;
    }

    if (activeTool === 'type' && item.kind === 'text' && !item.locked) {
      onSelectIds([item.id]);
      onSetEditingTextId(item.id);
      return;
    }

    if (isCreationTool) {
      const pt = clientToDoc(e.clientX, e.clientY);
      setDrag({
        mode: 'create',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        createStartDoc: pt,
        createRect: { x: pt.x, y: pt.y, width: 0, height: 0 },
      });
      onSetEditingTextId(null);
      return;
    }

    if (editingTextId === item.id) return;
    onSetEditingTextId(null);

    if (e.shiftKey) {
      if (selectedIds.includes(item.id)) {
        onSelectIds(selectedIds.filter((id) => id !== item.id));
      } else {
        onSelectIds([...selectedIds, item.id]);
      }
      return;
    }

    onSelectIds([item.id]);

    const layer = doc.layers.find((l) => l.id === item.layerId);
    if (item.locked || layer?.locked) return;

    setDrag({
      mode: 'move',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      itemId: item.id,
      origRect: { x: item.x, y: item.y, width: item.width, height: item.height },
      moved: false,
    });
  };

  const handleResizeMouseDown = (e: React.MouseEvent, item: PageItem, handle: HandleDir) => {
    e.stopPropagation();
    const layer = doc.layers.find((l) => l.id === item.layerId);
    if (item.locked || layer?.locked) return;

    setDrag({
      mode: 'resize',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      itemId: item.id,
      handle,
      origRect: { x: item.x, y: item.y, width: item.width, height: item.height },
      moved: false,
    });
  };

  useEffect(() => {
    if (!drag) return;

    const onMove = (e: MouseEvent) => {
      const dx = (e.clientX - drag.startClientX) / zoom;
      const dy = (e.clientY - drag.startClientY) / zoom;

      if (drag.mode === 'pan') {
        onPanChange({
          x: drag.startPanX + (e.clientX - drag.startClientX),
          y: drag.startPanY + (e.clientY - drag.startClientY),
        });
        return;
      }

      if (drag.mode === 'move' && drag.itemId && drag.origRect) {
        const nx = Math.round((drag.origRect.x + dx) * 2) / 2;
        const ny = Math.round((drag.origRect.y + dy) * 2) / 2;
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          drag.moved = true;
          onUpdateItem(drag.itemId, { x: nx, y: ny }, false);
        }
        return;
      }

      if (drag.mode === 'resize' && drag.itemId && drag.origRect && drag.handle) {
        let { x, y, width, height } = drag.origRect;
        const h = drag.handle;
        if (h.includes('e')) width = Math.max(12, width + dx);
        if (h.includes('s')) height = Math.max(12, height + dy);
        if (h.includes('w')) {
          const nw = Math.max(12, width - dx);
          x = x + (width - nw);
          width = nw;
        }
        if (h.includes('n')) {
          const nh = Math.max(12, height - dy);
          y = y + (height - nh);
          height = nh;
        }
        drag.moved = true;
        onUpdateItem(
          drag.itemId,
          {
            x: Math.round(x * 2) / 2,
            y: Math.round(y * 2) / 2,
            width: Math.round(width * 2) / 2,
            height: Math.round(height * 2) / 2,
          },
          false
        );
        return;
      }

      if (drag.mode === 'create' && drag.createStartDoc) {
        const cur = clientToDoc(e.clientX, e.clientY);
        const rx = Math.min(drag.createStartDoc.x, cur.x);
        const ry = Math.min(drag.createStartDoc.y, cur.y);
        const rw = Math.abs(cur.x - drag.createStartDoc.x);
        const rh = Math.abs(cur.y - drag.createStartDoc.y);
        setDrag((prev) => (prev ? { ...prev, createRect: { x: rx, y: ry, width: rw, height: rh } } : null));
      }
    };

    const onUp = () => {
      if ((drag.mode === 'move' || drag.mode === 'resize') && drag.moved && drag.itemId) {
        const curItem = spread.items.find((i) => i.id === drag.itemId);
        if (curItem) {
          onUpdateItem(
            drag.itemId,
            { x: curItem.x, y: curItem.y, width: curItem.width, height: curItem.height },
            true
          );
        }
      } else if (drag.mode === 'create' && drag.createRect) {
        const r = drag.createRect;
        const width = r.width < 12 ? 160 : Math.round(r.width);
        const height = r.height < 12 ? (activeTool === 'line' ? 2 : 96) : Math.round(r.height);
        const defaultLayer = doc.layers[0]?.id || 'layer-1';
        const id = `item-${Date.now()}`;

        const kindMap: Record<string, PageItem['kind']> = {
          type: 'text',
          rectFrame: 'graphic',
          rect: 'rect',
          ellipse: 'ellipse',
          polygon: 'polygon',
          line: 'line',
        };
        const kind = kindMap[activeTool] || 'rect';

        const newItem: PageItem = {
          id,
          kind,
          name:
            kind === 'text'
              ? 'Text Frame'
              : kind === 'graphic'
              ? 'Graphic Frame'
              : kind === 'ellipse'
              ? 'Ellipse'
              : kind === 'polygon'
              ? 'Polygon'
              : kind === 'line'
              ? 'Line'
              : 'Rectangle',
          layerId: defaultLayer,
          x: Math.round(r.x),
          y: Math.round(r.y),
          width,
          height,
          rotation: 0,
          fill: kind === 'rect' || kind === 'ellipse' || kind === 'polygon' ? 'Paper Warm' : '[None]',
          fillTint: 1,
          stroke: kind === 'text' ? '[None]' : '[Black]',
          strokeWeight: kind === 'text' ? 0 : 1,
          strokeTint: 1,
          opacity: 1,
          dropShadow: false,
          cornerStyle: 'none',
          cornerRadius: 0,
          locked: false,
          visible: true,
          wrapMode: 'none',
          wrapOffset: 0,
          ...(kind === 'text'
            ? {
                text: 'New text frame. Double-click to edit.',
                paragraphStyle: 'Body',
                columns: 1,
                gutter: 14,
                inset: 4,
                verticalAlign: 'top' as const,
                fontFamily: 'Source Serif 4',
                fontWeight: 400,
                fontStyle: 'normal' as const,
                fontSize: 10,
                leading: 13.5,
                tracking: 0,
                textAlign: 'left' as const,
                textColor: '[Black]',
                textColorTint: 1,
              }
            : {}),
          ...(kind === 'polygon' ? { sides: 6 } : {}),
        };
        onCreateItem(newItem);
        if (kind === 'text') {
          onSetEditingTextId(id);
        }
      }
      setDrag(null);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [drag, zoom, pan, activeTool, clientToDoc, doc.layers, spread.items, onPanChange, onUpdateItem, onCreateItem, onSetEditingTextId]);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      onZoomChange(Math.max(0.25, Math.min(3, zoom * factor)));
    } else {
      onPanChange({
        x: pan.x - e.deltaX,
        y: pan.y - e.deltaY,
      });
    }
  };

  // Horizontal & vertical ruler ticks
  const majorStep = rulerMajorStep(doc.units);
  const hTicks = useMemo(() => {
    const startPt = Math.floor(-originX / zoom / majorStep) * majorStep - majorStep;
    const endPt = Math.ceil((stageSize.w - originX) / zoom / majorStep) * majorStep + majorStep;
    const list: { pt: number; screen: number; label: string; major: boolean }[] = [];
    const sub = 5;
    const step = majorStep / sub;
    for (let pt = startPt; pt <= endPt; pt += step) {
      const screen = originX + pt * zoom;
      if (screen < -10 || screen > stageSize.w + 10) continue;
      const isMajor = Math.abs(Math.round(pt / majorStep) * majorStep - pt) < 0.01;
      list.push({ pt, screen, label: isMajor ? formatRulerLabel(pt, doc.units) : '', major: isMajor });
    }
    return list;
  }, [originX, zoom, stageSize.w, majorStep, doc.units]);

  const vTicks = useMemo(() => {
    const startPt = Math.floor(-originY / zoom / majorStep) * majorStep - majorStep;
    const endPt = Math.ceil((stageSize.h - originY) / zoom / majorStep) * majorStep + majorStep;
    const list: { pt: number; screen: number; label: string; major: boolean }[] = [];
    const sub = 5;
    const step = majorStep / sub;
    for (let pt = startPt; pt <= endPt; pt += step) {
      const screen = originY + pt * zoom;
      if (screen < -10 || screen > stageSize.h + 10) continue;
      const isMajor = Math.abs(Math.round(pt / majorStep) * majorStep - pt) < 0.01;
      list.push({ pt, screen, label: isMajor ? formatRulerLabel(pt, doc.units) : '', major: isMajor });
    }
    return list;
  }, [originY, zoom, stageSize.h, majorStep, doc.units]);

  // Wrap-exclusion rectangles on this spread (e.g., Pull Quote)
  const wrapItems = spread.items.filter((i) => i.visible && i.wrapMode !== 'none');

  const cursorStyle =
    drag?.mode === 'pan' || activeTool === 'hand' || spacePressed
      ? drag?.mode === 'pan'
        ? 'grabbing'
        : 'grab'
      : activeTool === 'zoom'
      ? 'zoom-in'
      : activeTool === 'type'
      ? 'text'
      : isCreationTool
      ? 'crosshair'
      : 'default';

  // Threaded story connection lines
  const threadPairs = useMemo(() => {
    const pairs: { from: PageItem; to: PageItem }[] = [];
    spread.items.forEach((item) => {
      if (item.threadNextId) {
        const next = spread.items.find((i) => i.id === item.threadNextId);
        if (next) pairs.push({ from: item, to: next });
      }
    });
    return pairs;
  }, [spread.items]);

  const renderItemContent = (item: PageItem) => {
    const fillCss = resolveSwatchCss(doc.swatches, item.fill, item.fillTint);
    const strokeCss = resolveSwatchCss(doc.swatches, item.stroke, item.strokeTint);
    const borderRadius =
      item.kind === 'ellipse'
        ? '50%'
        : item.cornerStyle === 'rounded'
        ? `${item.cornerRadius || 10}px`
        : '0px';

    const commonBoxStyle: React.CSSProperties = {
      width: '100%',
      height: '100%',
      background: fillCss === 'transparent' ? undefined : fillCss,
      border:
        strokeCss !== 'transparent' && item.strokeWeight > 0
          ? `${item.strokeWeight}px solid ${strokeCss}`
          : undefined,
      borderRadius,
      boxShadow: item.dropShadow ? '4px 6px 14px rgba(0,0,0,0.32)' : undefined,
      opacity: item.opacity,
      clipPath:
        item.cornerStyle === 'bevel'
          ? 'polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)'
          : undefined,
    };

    if (item.kind === 'rect' || item.kind === 'ellipse') {
      return <div style={commonBoxStyle} />;
    }

    if (item.kind === 'polygon') {
      const sides = Math.max(3, item.sides || 6);
      const pts: string[] = [];
      for (let i = 0; i < sides; i++) {
        const a = (Math.PI * 2 * i) / sides - Math.PI / 2;
        const px = 50 + 48 * Math.cos(a);
        const py = 50 + 48 * Math.sin(a);
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      const solidFill = fillCss.startsWith('linear-gradient') ? '#59264e' : fillCss;
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full" style={{ opacity: item.opacity }}>
          <polygon
            points={pts.join(' ')}
            fill={solidFill === 'transparent' ? 'none' : solidFill}
            stroke={strokeCss === 'transparent' ? 'none' : strokeCss}
            strokeWidth={item.strokeWeight || 0}
          />
        </svg>
      );
    }

    if (item.kind === 'line') {
      return (
        <svg className="w-full h-full overflow-visible" style={{ opacity: item.opacity }}>
          <line
            x1={0}
            y1={0}
            x2={item.width}
            y2={item.height}
            stroke={strokeCss === 'transparent' ? '#1d1c1c' : strokeCss}
            strokeWidth={Math.max(1, item.strokeWeight)}
          />
        </svg>
      );
    }

    if (item.kind === 'graphic') {
      return (
        <div
          className="w-full h-full overflow-hidden relative"
          style={{
            ...commonBoxStyle,
            backgroundColor: item.imageSrc ? undefined : 'rgba(200,200,200,0.18)',
          }}
        >
          {item.imageSrc ? (
            <img
              src={item.imageSrc}
              alt={item.imageName || item.name}
              draggable={false}
              className="w-full h-full object-cover block pointer-events-none"
            />
          ) : (
            <svg className="w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <line x1="0" y1="0" x2="100" y2="100" stroke="#7aa6d8" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
              <line x1="100" y1="0" x2="0" y2="100" stroke="#7aa6d8" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
        </div>
      );
    }

    // Spec table inside text frame (Page 4)
    if (item.specTable) {
      const t = item.specTable;
      const headBg = resolveSwatchCss(doc.swatches, t.headerFill, 1);
      const altBg = resolveSwatchCss(doc.swatches, t.altRowFill, 1);
      const borderCol = resolveSwatchCss(doc.swatches, t.borderColor, 0.35);
      return (
        <div style={commonBoxStyle}>
          <table
            className="w-full border-collapse"
            style={{
              fontFamily: '"Source Sans 3", sans-serif',
              border: `1px solid ${resolveSwatchCss(doc.swatches, t.borderColor, 1)}`,
            }}
          >
            <thead>
              <tr style={{ backgroundColor: headBg, color: '#ffffff' }}>
                {t.headers.map((h) => (
                  <th
                    key={h}
                    className="text-left font-semibold px-1.5 py-1"
                    style={{ fontSize: '7.5px', letterSpacing: '0.4px' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map((row, ri) => (
                <tr
                  key={ri}
                  style={{
                    backgroundColor: ri % 2 === 0 ? altBg : 'transparent',
                    borderBottom: `0.5px solid ${borderCol}`,
                    color: '#1d1c1c',
                  }}
                >
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-1.5 py-1" style={{ fontSize: '8.5px', lineHeight: '11px' }}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    // Standard / Multi-column Text Frame
    const textColor = resolveSwatchCss(doc.swatches, item.textColor || '[Black]', item.textColorTint ?? 1);
    const inset = item.inset ?? 0;
    const cols = Math.max(1, item.columns ?? 1);
    const gutter = item.gutter ?? 14;
    const isEditing = editingTextId === item.id;

    // Check if any wrap object overlaps this text frame (e.g. Pull Quote over 3-column story)
    const overlappingWrap = wrapItems.find(
      (w) =>
        w.id !== item.id &&
        w.x < item.x + item.width &&
        w.x + w.width > item.x &&
        w.y < item.y + item.height &&
        w.y + w.height > item.y
    );

    const alignFlex =
      item.verticalAlign === 'center'
        ? 'center'
        : item.verticalAlign === 'bottom'
        ? 'flex-end'
        : 'flex-start';

    const textStyle: React.CSSProperties = {
      fontFamily: `"${item.fontFamily || 'Source Serif 4'}", serif`,
      fontWeight: item.fontWeight ?? 400,
      fontStyle: item.fontStyle ?? 'normal',
      fontSize: `${item.fontSize ?? 10}px`,
      lineHeight: `${item.leading ?? 13.5}px`,
      letterSpacing: `${item.tracking ?? 0}px`,
      textAlign: item.textAlign ?? 'left',
      color: textColor,
      textTransform: item.uppercase ? 'uppercase' : 'none',
      width: '100%',
    };

    const paragraphs = (item.text || '').split(/\n\n+/);

    // If multi-column frame has an overlapping wrap box in its lower/middle-right area (like Page 3 Pull Quote),
    // split top band & bottom band across columns so text visually flows around the pull quote cleanly!
    const hasPullQuoteWrap =
      !isEditing &&
      overlappingWrap &&
      cols >= 2 &&
      overlappingWrap.y > item.y + 80 &&
      overlappingWrap.y + overlappingWrap.height < item.y + item.height - 80;

    return (
      <div
        style={{
          ...commonBoxStyle,
          padding: `${inset}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: alignFlex,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {isEditing ? (
          <textarea
            autoFocus
            value={item.text || ''}
            onChange={(e) => onUpdateItem(item.id, { text: e.target.value }, false)}
            onBlur={() => onSetEditingTextId(null)}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full h-full bg-transparent outline-none resize-none"
            style={textStyle}
          />
        ) : hasPullQuoteWrap && overlappingWrap ? (
          <div className="w-full h-full grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: `${gutter}px` }}>
            {Array.from({ length: cols }).map((_, colIdx) => {
              const colW = (item.width - gutter * (cols - 1)) / cols;
              const colX0 = item.x + colIdx * (colW + gutter);
              const colX1 = colX0 + colW;
              const hitsWrap =
                colX1 > overlappingWrap.x - overlappingWrap.wrapOffset &&
                colX0 < overlappingWrap.x + overlappingWrap.width + overlappingWrap.wrapOffset;
              const topH = Math.max(0, overlappingWrap.y - overlappingWrap.wrapOffset - item.y);
              const gapH = overlappingWrap.height + overlappingWrap.wrapOffset * 2;
              const pSlice = paragraphs.slice(colIdx * 3, colIdx * 3 + 4);
              const pAfter = paragraphs.slice(colIdx * 3 + 2, colIdx * 3 + 6);

              if (!hitsWrap) {
                return (
                  <div key={colIdx} className="overflow-hidden" style={textStyle}>
                    {paragraphs.slice(0, 6).map((p, pi) => (
                      <p
                        key={pi}
                        style={{
                          margin: 0,
                          textIndent: pi === 0 ? 0 : `${item.firstLineIndent ?? 0}px`,
                        }}
                      >
                        {p}
                        {viewOptions.hiddenCharacters && <span style={{ color: '#378ef0' }}>¶</span>}
                      </p>
                    ))}
                  </div>
                );
              }
              return (
                <div key={colIdx} className="flex flex-col overflow-hidden" style={textStyle}>
                  <div className="overflow-hidden" style={{ height: `${topH}px` }}>
                    {pSlice.map((p, pi) => (
                      <p
                        key={pi}
                        style={{
                          margin: 0,
                          textIndent: pi === 0 ? 0 : `${item.firstLineIndent ?? 0}px`,
                        }}
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                  <div style={{ height: `${gapH}px`, flexShrink: 0 }} />
                  <div className="overflow-hidden flex-1">
                    {pAfter.map((p, pi) => (
                      <p
                        key={pi}
                        style={{
                          margin: 0,
                          textIndent: pi === 0 ? 0 : `${item.firstLineIndent ?? 0}px`,
                        }}
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              ...textStyle,
              columnCount: cols,
              columnGap: `${gutter}px`,
              columnFill: 'auto',
              height: cols > 1 ? '100%' : 'auto',
              whiteSpace: 'pre-wrap',
            }}
          >
            {paragraphs.map((p, pi) => {
              const accent = pi === 0 ? item.leadInAccent : undefined;
              const accentColor = accent ? resolveSwatchCss(doc.swatches, accent.color, 1) : undefined;
              return (
                <p
                  key={pi}
                  style={{
                    margin: 0,
                    textIndent: pi === 0 ? 0 : `${item.firstLineIndent ?? 0}px`,
                  }}
                >
                  {accent ? (
                    <>
                      <span style={{ color: accentColor, fontWeight: 600 }}>
                        {p.slice(0, accent.length)}
                      </span>
                      {p.slice(accent.length)}
                    </>
                  ) : (
                    p
                  )}
                  {viewOptions.hiddenCharacters && <span style={{ color: '#378ef0' }}>¶</span>}
                </p>
              );
            })}
            {item.ruleBelow && (
              <div
                style={{
                  marginTop: `${item.ruleBelow.offset}px`,
                  height: `${item.ruleBelow.weight}px`,
                  backgroundColor: resolveSwatchCss(doc.swatches, item.ruleBelow.color, 1),
                  width: '100%',
                }}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  const selectedItem =
    selectedIds.length === 1 ? spread.items.find((i) => i.id === selectedIds[0]) : undefined;

  return (
    <div
      className="flex-1 relative overflow-hidden select-none"
      style={{ backgroundColor: theme.pasteboard }}
    >
      {/* Top-Left Ruler Origin Box */}
      {showRulers && (
        <div
          className="absolute top-0 left-0 z-30 border-r border-b flex items-center justify-center text-[9px]"
          style={{
            width: RULER_SIZE,
            height: RULER_SIZE,
            backgroundColor: theme.ruler,
            borderColor: theme.border,
            color: theme.rulerTick,
          }}
        >
          +
        </div>
      )}

      {/* Horizontal Ruler */}
      {showRulers && (
        <div
          className="absolute top-0 right-0 z-20 border-b overflow-hidden pointer-events-none"
          style={{
            left: RULER_SIZE,
            height: RULER_SIZE,
            backgroundColor: theme.ruler,
            borderColor: theme.border,
          }}
        >
          {hTicks.map((t, idx) => (
            <div
              key={idx}
              className="absolute bottom-0"
              style={{
                left: t.screen - RULER_SIZE,
                height: t.major ? 14 : 6,
                borderLeft: `1px solid ${theme.rulerTick}`,
              }}
            >
              {t.major && (
                <span
                  className="absolute top-[-2px] left-1 text-[9px] font-mono leading-none"
                  style={{ color: theme.rulerText }}
                >
                  {t.label}
                </span>
              )}
            </div>
          ))}
          {cursorDoc && (
            <div
              className="absolute top-0 bottom-0 w-px"
              style={{
                left: originX + cursorDoc.x * zoom - RULER_SIZE,
                backgroundColor: theme.accent,
              }}
            />
          )}
        </div>
      )}

      {/* Vertical Ruler */}
      {showRulers && (
        <div
          className="absolute bottom-0 left-0 z-20 border-r overflow-hidden pointer-events-none"
          style={{
            top: RULER_SIZE,
            width: RULER_SIZE,
            backgroundColor: theme.ruler,
            borderColor: theme.border,
          }}
        >
          {vTicks.map((t, idx) => (
            <div
              key={idx}
              className="absolute right-0"
              style={{
                top: t.screen - RULER_SIZE,
                width: t.major ? 14 : 6,
                borderTop: `1px solid ${theme.rulerTick}`,
              }}
            >
              {t.major && (
                <span
                  className="absolute left-[-2px] top-1 text-[9px] font-mono leading-none"
                  style={{
                    color: theme.rulerText,
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                  }}
                >
                  {t.label}
                </span>
              )}
            </div>
          ))}
          {cursorDoc && (
            <div
              className="absolute left-0 right-0 h-px"
              style={{
                top: originY + cursorDoc.y * zoom - RULER_SIZE,
                backgroundColor: theme.accent,
              }}
            />
          )}
        </div>
      )}

      {/* Interactive Viewport */}
      <div
        ref={viewportRef}
        className="absolute inset-0 overflow-hidden"
        style={{ cursor: cursorStyle }}
        onMouseDown={handleStageMouseDown}
        onWheel={handleWheel}
        onMouseMove={(e) => setCursorDoc(clientToDoc(e.clientX, e.clientY))}
        onMouseLeave={() => setCursorDoc(null)}
      >
        {/* Spread Transform Wrapper */}
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{
            transform: `translate(${originX}px, ${originY}px) scale(${zoom})`,
            width: spreadWidth,
            height: spreadHeight,
          }}
        >
          {/* Bleed Guide Outline */}
          {showBleed && doc.bleed > 0 && (
            <div
              className="absolute pointer-events-none"
              style={{
                left: -doc.bleed,
                top: -doc.bleed,
                width: spreadWidth + doc.bleed * 2,
                height: spreadHeight + doc.bleed * 2,
                border: `${1 / zoom}px solid #e0527b`,
              }}
            />
          )}

          {/* White Pages + Shadows + Spine */}
          <div
            className="absolute inset-0 flex"
            style={{
              boxShadow: '0 8px 28px rgba(0, 0, 0, 0.35)',
            }}
          >
            {spread.pages.map((page, pageIdx) => {
              const isLeft = page.side === 'left';
              const ml = isLeft ? doc.margins.outside : doc.margins.inside;
              const mr = isLeft ? doc.margins.inside : doc.margins.outside;
              const colAreaW = doc.pageWidth - ml - mr;
              const colW = (colAreaW - doc.gutter * (doc.columns - 1)) / doc.columns;

              return (
                <div
                  key={page.id}
                  className="relative bg-white shrink-0"
                  style={{
                    width: doc.pageWidth,
                    height: doc.pageHeight,
                    borderRight:
                      pageIdx === 0 && spread.pages.length > 1
                        ? `${1 / zoom}px solid rgba(0,0,0,0.18)`
                        : undefined,
                  }}
                >
                  {/* Baseline Grid */}
                  {showGuides && viewOptions.baselineGrid && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(to bottom, transparent 0, transparent 12.5px, rgba(96, 175, 255, 0.35) 12.5px, rgba(96, 175, 255, 0.35) 13.5px)',
                        backgroundPosition: `0 ${doc.margins.top}px`,
                      }}
                    />
                  )}

                  {/* Parent Page Folios */}
                  {page.useParent && (
                    <>
                      <div
                        className="absolute pointer-events-none"
                        style={{
                          left: 42,
                          top: doc.pageHeight - 50,
                          width: doc.pageWidth - 96,
                          height: 0.5,
                          backgroundColor: 'rgba(29, 28, 28, 0.35)',
                        }}
                      />
                      <div
                        className="absolute pointer-events-none"
                        style={{
                          left: isLeft ? 42 : doc.pageWidth - 260,
                          top: doc.pageHeight - 42,
                          width: 218,
                          textAlign: isLeft ? 'left' : 'right',
                          fontFamily: '"Source Sans 3", sans-serif',
                          fontWeight: 600,
                          fontSize: '7.5px',
                          letterSpacing: '0.6px',
                          color: '#1d1c1c',
                        }}
                      >
                        {isLeft
                          ? `${page.number}  ·  QUARTERLY`
                          : `SPRING ISSUE  ·  ${page.number}`}
                      </div>
                    </>
                  )}

                  {/* Margin & Column Guides */}
                  {showGuides && (
                    <div
                      className="absolute pointer-events-none z-20"
                      style={{
                        left: ml,
                        top: doc.margins.top,
                        width: colAreaW,
                        height: doc.pageHeight - doc.margins.top - doc.margins.bottom,
                        border: `${1 / zoom}px solid rgba(212, 92, 200, 0.65)`,
                      }}
                    >
                      {Array.from({ length: Math.max(0, doc.columns - 1) }).map((_, ci) => {
                        const gx = (ci + 1) * colW + ci * doc.gutter;
                        return (
                          <div
                            key={ci}
                            className="absolute top-0 bottom-0"
                            style={{
                              left: gx,
                              width: doc.gutter,
                              borderLeft: `${1 / zoom}px solid rgba(154, 102, 226, 0.55)`,
                              borderRight: `${1 / zoom}px solid rgba(154, 102, 226, 0.55)`,
                            }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Page Items */}
          {spread.items.map((item) => {
            if (!item.visible) return null;
            const layer = doc.layers.find((l) => l.id === item.layerId);
            if (layer && !layer.visible) return null;
            const layerColor = layer?.color || '#4f99e8';
            const isSelected = selectedIds.includes(item.id);

            return (
              <div
                key={item.id}
                onMouseDown={(e) => handleItemMouseDown(e, item)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (item.kind === 'text' && !item.locked) {
                    onSelectIds([item.id]);
                    onSetEditingTextId(item.id);
                  }
                }}
                className="absolute"
                style={{
                  left: item.x,
                  top: item.y,
                  width: item.width,
                  height: item.height,
                  transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined,
                  outline:
                    isSelected && screenMode === 'normal'
                      ? `${1.5 / zoom}px solid ${layerColor}`
                      : showFrameEdges
                      ? `${0.85 / zoom}px solid ${layerColor}99`
                      : undefined,
                  zIndex: isSelected ? 25 : 10,
                }}
              >
                {renderItemContent(item)}

                {/* Wrap Boundary Box */}
                {showFrameEdges && item.wrapMode !== 'none' && (
                  <div
                    className="absolute pointer-events-none"
                    style={{
                      left: -item.wrapOffset,
                      top: -item.wrapOffset,
                      right: -item.wrapOffset,
                      bottom: -item.wrapOffset,
                      border: `${0.75 / zoom}px solid rgba(79, 153, 232, 0.55)`,
                    }}
                  />
                )}

                {/* In / Out Ports for Threaded Text Frames */}
                {showFrameEdges && (item.threadPrevId || item.threadNextId) && (
                  <>
                    <div
                      className="absolute bg-white flex items-center justify-center pointer-events-none"
                      style={{
                        left: -4 / zoom,
                        top: 10 / zoom,
                        width: 8 / zoom,
                        height: 8 / zoom,
                        border: `${1 / zoom}px solid ${layerColor}`,
                        fontSize: `${7 / zoom}px`,
                        color: layerColor,
                      }}
                    >
                      {item.threadPrevId ? '▸' : ''}
                    </div>
                    <div
                      className="absolute bg-white flex items-center justify-center pointer-events-none"
                      style={{
                        right: -4 / zoom,
                        bottom: 10 / zoom,
                        width: 8 / zoom,
                        height: 8 / zoom,
                        border: `${1 / zoom}px solid ${layerColor}`,
                        fontSize: `${7 / zoom}px`,
                        color: layerColor,
                      }}
                    >
                      {item.threadNextId ? '▸' : ''}
                    </div>
                  </>
                )}

                {/* 8 Selection Resize Handles */}
                {isSelected && screenMode === 'normal' && !item.locked && (
                  <>
                    {(
                      [
                        ['nw', '0%', '0%', 'nwse-resize'],
                        ['n', '50%', '0%', 'ns-resize'],
                        ['ne', '100%', '0%', 'nesw-resize'],
                        ['e', '100%', '50%', 'ew-resize'],
                        ['se', '100%', '100%', 'nwse-resize'],
                        ['s', '50%', '100%', 'ns-resize'],
                        ['sw', '0%', '100%', 'nesw-resize'],
                        ['w', '0%', '50%', 'ew-resize'],
                      ] as [HandleDir, string, string, string][]
                    ).map(([dir, left, top, cur]) => (
                      <div
                        key={dir}
                        onMouseDown={(e) => handleResizeMouseDown(e, item, dir)}
                        className="absolute bg-white"
                        style={{
                          left,
                          top,
                          width: 7 / zoom,
                          height: 7 / zoom,
                          transform: 'translate(-50%, -50%)',
                          border: `${1.2 / zoom}px solid ${layerColor}`,
                          cursor: cur,
                          zIndex: 40,
                        }}
                      />
                    ))}
                  </>
                )}
              </div>
            );
          })}

          {/* Text Thread Connection Line Overlay */}
          {screenMode === 'normal' && viewOptions.textThreads && threadPairs.length > 0 && (
            <svg
              className="absolute inset-0 pointer-events-none overflow-visible z-30"
              width={spreadWidth}
              height={spreadHeight}
            >
              {threadPairs.map(({ from, to }) => {
                const x1 = from.x + from.width;
                const y1 = from.y + from.height - 10;
                const x2 = to.x;
                const y2 = to.y + 14;
                return (
                  <line
                    key={`${from.id}-${to.id}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#4f99e8"
                    strokeWidth={1 / zoom}
                  />
                );
              })}
            </svg>
          )}

          {/* Marquee while drawing a new frame */}
          {drag?.mode === 'create' && drag.createRect && (
            <div
              className="absolute pointer-events-none z-40"
              style={{
                left: drag.createRect.x,
                top: drag.createRect.y,
                width: drag.createRect.width,
                height: drag.createRect.height,
                border: `${1.2 / zoom}px dashed ${theme.accent}`,
                backgroundColor: 'rgba(55, 142, 240, 0.08)',
              }}
            />
          )}
        </div>

        {/* Live Cursor Dimension Readout while moving / resizing / creating */}
        {drag && (drag.mode === 'create' || drag.mode === 'move' || drag.mode === 'resize') && (
          <div
            className="fixed z-50 px-1.5 py-0.5 text-[10px] font-mono rounded-sm shadow pointer-events-none"
            style={{
              left: drag.startClientX + 18,
              top: drag.startClientY + 18,
              backgroundColor: '#a8a8a8',
              color: '#1e1e1e',
            }}
          >
            {drag.mode === 'create' && drag.createRect
              ? `W: ${formatMeasure(drag.createRect.width, doc.units)}  H: ${formatMeasure(
                  drag.createRect.height,
                  doc.units
                )}`
              : selectedItem
              ? `X: ${formatMeasure(selectedItem.x, doc.units)}  Y: ${formatMeasure(
                  selectedItem.y,
                  doc.units
                )}  W: ${formatMeasure(selectedItem.width, doc.units)}  H: ${formatMeasure(
                  selectedItem.height,
                  doc.units
                )}`
              : ''}
          </div>
        )}
      </div>
    </div>
  );
};
