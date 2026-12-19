import React, { useEffect, useRef, useState } from 'react';
import { Home, Share, Search, X, Plus, ChevronDown } from 'lucide-react';
import { Brightness, BRIGHTNESS_OPTIONS, ThemeTokens } from '../theme';
import { DocumentModel, ScreenMode, Unit, ViewOptions } from '../model/types';

export interface TopBarProps {
  theme: ThemeTokens;
  brightness: Brightness;
  onChangeBrightness: (b: Brightness) => void;
  docs: DocumentModel[];
  activeDocId: string;
  onSelectDoc: (id: string) => void;
  onCloseDoc: (id: string) => void;
  onBackToLauncher?: () => void;
  onShowStartScreen: () => void;
  onNewDocument: () => void;
  onOpenSample: () => void;
  onOpenJson: () => void;
  onPlaceImage: () => void;
  onExportDialog: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onSelectAll: () => void;
  onAddPage: () => void;
  onFillPlaceholder: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onToggleLockSelected: () => void;
  viewOptions: ViewOptions;
  onToggleViewOption: (key: keyof ViewOptions) => void;
  screenMode: ScreenMode;
  onSetScreenMode: (mode: ScreenMode) => void;
  zoom: number;
  onSetZoom: (z: number) => void;
  onFitSpread: () => void;
  onSetUnits: (u: Unit) => void;
  onSearchCommand: (cmd: string) => void;
}

interface MenuItemDef {
  label?: string;
  shortcut?: string;
  checked?: boolean;
  disabled?: boolean;
  separator?: boolean;
  action?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  theme,
  brightness,
  onChangeBrightness,
  docs,
  activeDocId,
  onSelectDoc,
  onCloseDoc,
  onBackToLauncher,
  onShowStartScreen,
  onNewDocument,
  onOpenSample,
  onOpenJson,
  onPlaceImage,
  onExportDialog,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onDuplicateSelected,
  onDeleteSelected,
  onSelectAll,
  onAddPage,
  onFillPlaceholder,
  onBringToFront,
  onSendToBack,
  onToggleLockSelected,
  viewOptions,
  onToggleViewOption,
  screenMode,
  onSetScreenMode,
  zoom,
  onSetZoom,
  onFitSpread,
  onSetUnits,
  onSearchCommand,
}) => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeDoc = docs.find((d) => d.id === activeDocId);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setWorkspaceOpen(false);
      }
    };
    window.addEventListener('mousedown', onDocDown);
    return () => window.removeEventListener('mousedown', onDocDown);
  }, []);

  const menus: Record<string, MenuItemDef[]> = {
    File: [
      { label: 'New Document…', shortcut: 'Ctrl+N', action: onNewDocument },
      { label: 'Open Document (.pdoc.json)…', shortcut: 'Ctrl+O', action: onOpenJson },
      { label: 'Open Sample Magazine', action: onOpenSample },
      { separator: true },
      { label: 'Place Image…', shortcut: 'Ctrl+D', action: onPlaceImage },
      { separator: true },
      { label: 'Export (PNG / SVG / JSON)…', shortcut: 'Ctrl+E', action: onExportDialog },
      { separator: true },
      ...(onBackToLauncher
        ? [{ label: 'Back to Patronus Launcher', action: onBackToLauncher }]
        : []),
      { label: 'Start Screen', action: onShowStartScreen },
    ],
    Edit: [
      { label: 'Undo', shortcut: 'Ctrl+Z', disabled: !canUndo, action: onUndo },
      { label: 'Redo', shortcut: 'Ctrl+Shift+Z', disabled: !canRedo, action: onRedo },
      { separator: true },
      { label: 'Duplicate', shortcut: 'Ctrl+Alt+D', action: onDuplicateSelected },
      { label: 'Delete Selected', shortcut: 'Del', action: onDeleteSelected },
      { label: 'Select All on Spread', shortcut: 'Ctrl+A', action: onSelectAll },
    ],
    Layout: [
      { label: 'Add Page to Document', action: onAddPage },
      { separator: true },
      { label: 'Units: Picas', checked: activeDoc?.units === 'picas', action: () => onSetUnits('picas') },
      { label: 'Units: Points', checked: activeDoc?.units === 'pt', action: () => onSetUnits('pt') },
      { label: 'Units: Inches', checked: activeDoc?.units === 'in', action: () => onSetUnits('in') },
      { label: 'Units: Millimeters', checked: activeDoc?.units === 'mm', action: () => onSetUnits('mm') },
    ],
    Type: [
      { label: 'Fill with Placeholder Text', action: onFillPlaceholder },
      { separator: true },
      {
        label: 'Show Hidden Characters',
        checked: viewOptions.hiddenCharacters,
        action: () => onToggleViewOption('hiddenCharacters'),
      },
    ],
    Object: [
      { label: 'Bring to Front', shortcut: 'Ctrl+Shift+]', action: onBringToFront },
      { label: 'Send to Back', shortcut: 'Ctrl+Shift+[', action: onSendToBack },
      { separator: true },
      { label: 'Lock / Unlock', shortcut: 'Ctrl+L', action: onToggleLockSelected },
    ],
    View: [
      { label: 'Zoom In', shortcut: 'Ctrl++', action: () => onSetZoom(Math.min(3, zoom * 1.2)) },
      { label: 'Zoom Out', shortcut: 'Ctrl+-', action: () => onSetZoom(Math.max(0.25, zoom / 1.2)) },
      { label: 'Fit Spread in Window', shortcut: 'Ctrl+0', action: onFitSpread },
      { label: 'Actual Size (100%)', shortcut: 'Ctrl+1', action: () => onSetZoom(1) },
      { separator: true },
      {
        label: 'Screen Mode: Normal',
        shortcut: 'W',
        checked: screenMode === 'normal',
        action: () => onSetScreenMode('normal'),
      },
      {
        label: 'Screen Mode: Preview',
        shortcut: 'W',
        checked: screenMode === 'preview',
        action: () => onSetScreenMode('preview'),
      },
      {
        label: 'Screen Mode: Bleed',
        checked: screenMode === 'bleed',
        action: () => onSetScreenMode('bleed'),
      },
      { separator: true },
      { label: 'Frame Edges', checked: viewOptions.frameEdges, action: () => onToggleViewOption('frameEdges') },
      { label: 'Rulers', checked: viewOptions.rulers, action: () => onToggleViewOption('rulers') },
      { label: 'Guides & Columns', checked: viewOptions.guides, action: () => onToggleViewOption('guides') },
      { label: 'Baseline Grid', checked: viewOptions.baselineGrid, action: () => onToggleViewOption('baselineGrid') },
      { label: 'Text Threads', checked: viewOptions.textThreads, action: () => onToggleViewOption('textThreads') },
    ],
    Help: [
      { label: 'Sample Document (Quarterly)', action: onOpenSample },
      { label: 'Start Screen', action: onShowStartScreen },
    ],
  };

  const quickCommands = [
    { id: 'new', label: 'New Document' },
    { id: 'sample', label: 'Open Sample Magazine' },
    { id: 'place', label: 'Place Image' },
    { id: 'export', label: 'Export PNG / SVG / JSON' },
    { id: 'preview', label: 'Toggle Preview Mode (W)' },
    { id: 'fit', label: 'Fit Spread in Window' },
    { id: 'addPage', label: 'Add Page' },
    { id: 'placeholder', label: 'Fill with Placeholder Text' },
    { id: 'baseline', label: 'Toggle Baseline Grid' },
  ].filter((c) => c.label.toLowerCase().includes(searchQuery.trim().toLowerCase()));

  return (
    <div ref={menuRef} className="shrink-0 flex flex-col select-none">
      {/* Main Application Bar */}
      <div
        className="h-8 flex items-center px-2 gap-1 border-b text-[11.5px]"
        style={{
          backgroundColor: theme.appBar,
          borderColor: theme.divider,
          color: theme.text,
        }}
      >
        {/* Home / Launcher Button */}
        <button
          type="button"
          onClick={onBackToLauncher ?? onShowStartScreen}
          title={onBackToLauncher ? 'Back to Patronus Launcher' : 'Start Screen'}
          className="h-6 w-6 flex items-center justify-center rounded-sm cursor-pointer"
          style={{ color: theme.icon }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.hover)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <Home size={14} />
        </button>

        {/* Menus */}
        <div className="flex items-center gap-0.5 ml-1">
          {Object.keys(menus).map((name) => {
            const isOpen = openMenu === name;
            return (
              <div key={name} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(isOpen ? null : name)}
                  onMouseEnter={() => openMenu && setOpenMenu(name)}
                  className="px-2 h-6 rounded-sm text-[11.5px] cursor-pointer"
                  style={{
                    backgroundColor: isOpen ? theme.hover : 'transparent',
                    color: theme.text,
                  }}
                >
                  {name}
                </button>
                {isOpen && (
                  <div
                    className="absolute left-0 top-full mt-0.5 min-w-[220px] py-1 rounded shadow-xl border z-50"
                    style={{
                      backgroundColor: theme.panel,
                      borderColor: theme.border,
                      color: theme.text,
                    }}
                  >
                    {menus[name].map((item, idx) =>
                      item.separator ? (
                        <div
                          key={`sep-${idx}`}
                          className="my-1 border-t"
                          style={{ borderColor: theme.divider }}
                        />
                      ) : (
                        <button
                          key={item.label}
                          type="button"
                          disabled={item.disabled}
                          onClick={() => {
                            setOpenMenu(null);
                            item.action?.();
                          }}
                          className="w-full px-2.5 py-1 flex items-center justify-between text-left text-[11.5px] cursor-pointer disabled:opacity-40"
                          style={{ color: theme.text }}
                          onMouseEnter={(e) => {
                            if (!item.disabled) e.currentTarget.style.backgroundColor = theme.accentStrong;
                            if (!item.disabled) e.currentTarget.style.color = '#ffffff';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = theme.text;
                          }}
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-3 text-center">{item.checked ? '✓' : ''}</span>
                            <span>{item.label}</span>
                          </span>
                          {item.shortcut && (
                            <span className="text-[10.5px] opacity-75 ml-4">{item.shortcut}</span>
                          )}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Center Document Title */}
        <div
          className="flex-1 text-center font-medium truncate px-3 text-[12px]"
          style={{ color: theme.textStrong }}
        >
          Patronus Design{activeDoc ? ` — ${activeDoc.title}` : ''}
        </div>

        {/* Right Controls: Export, Workspace/Theme, Search */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onExportDialog}
            title="Export Spread / Save Document"
            className="h-6 px-1.5 flex items-center gap-1 rounded-sm cursor-pointer"
            style={{ color: theme.icon }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.hover)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <Share size={13} />
          </button>

          {/* Essentials / Theme Brightness Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setWorkspaceOpen((v) => !v)}
              className="h-6 px-2 flex items-center gap-1 rounded-sm border text-[11px] cursor-pointer"
              style={{
                backgroundColor: theme.input,
                borderColor: theme.fieldBorder,
                color: theme.text,
              }}
            >
              <span>Essentials</span>
              <ChevronDown size={11} />
            </button>
            {workspaceOpen && (
              <div
                className="absolute right-0 top-full mt-1 w-44 py-1 rounded shadow-xl border z-50"
                style={{
                  backgroundColor: theme.panel,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              >
                <div
                  className="px-2.5 py-1 text-[10px] uppercase tracking-wider font-semibold"
                  style={{ color: theme.textDim }}
                >
                  Interface Brightness
                </div>
                {BRIGHTNESS_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onChangeBrightness(opt.id);
                      setWorkspaceOpen(false);
                    }}
                    className="w-full px-2.5 py-1 flex items-center gap-2 text-left text-[11.5px] cursor-pointer"
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.hover)}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <span className="w-3">{brightness === opt.id ? '✓' : ''}</span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Apply / Search Box */}
          <div className="relative">
            <div
              className="h-6 w-36 flex items-center gap-1.5 px-2 rounded-sm border"
              style={{
                backgroundColor: theme.input,
                borderColor: searchFocused ? theme.accent : theme.fieldBorder,
              }}
            >
              <Search size={11} style={{ color: theme.textDim }} />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickCommands[0]) {
                    onSearchCommand(quickCommands[0].id);
                    setSearchQuery('');
                    setSearchFocused(false);
                  }
                }}
                placeholder="Search"
                className="w-full bg-transparent outline-none text-[11px]"
                style={{ color: theme.text }}
              />
            </div>
            {searchFocused && quickCommands.length > 0 && (
              <div
                className="absolute right-0 top-full mt-1 w-52 py-1 rounded shadow-xl border z-50"
                style={{
                  backgroundColor: theme.panel,
                  borderColor: theme.border,
                }}
              >
                {quickCommands.map((cmd) => (
                  <button
                    key={cmd.id}
                    type="button"
                    onMouseDown={() => {
                      onSearchCommand(cmd.id);
                      setSearchQuery('');
                    }}
                    className="w-full px-2.5 py-1 text-left text-[11.5px] cursor-pointer"
                    style={{ color: theme.text }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.hover)}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    {cmd.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Document Tab Strip */}
      <div
        className="h-7 flex items-end px-1 gap-0.5 border-b"
        style={{
          backgroundColor: theme.tabStrip,
          borderColor: theme.divider,
        }}
      >
        {docs.map((doc) => {
          const active = doc.id === activeDocId;
          return (
            <div
              key={doc.id}
              onClick={() => onSelectDoc(doc.id)}
              className="h-[26px] px-2.5 flex items-center gap-2 rounded-t-sm text-[11px] cursor-pointer border-t border-x"
              style={{
                backgroundColor: active ? theme.panel : theme.tabInactive,
                borderColor: active ? theme.border : 'transparent',
                color: active ? theme.textStrong : theme.textDim,
              }}
            >
              <button
                type="button"
                title="Close Document"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseDoc(doc.id);
                }}
                className="opacity-65 hover:opacity-100 cursor-pointer"
              >
                <X size={11} />
              </button>
              <span className="truncate max-w-[220px]">
                {doc.title} @ {Math.round(zoom * 100)}%
              </span>
            </div>
          );
        })}
        <button
          type="button"
          onClick={onNewDocument}
          title="New Document"
          className="h-6 w-6 mb-0.5 flex items-center justify-center rounded-sm cursor-pointer"
          style={{ color: theme.textDim }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = theme.hover)}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <Plus size={12} />
        </button>
      </div>
    </div>
  );
};
