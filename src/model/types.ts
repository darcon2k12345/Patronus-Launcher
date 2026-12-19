export type Unit = 'picas' | 'pt' | 'in' | 'mm';

export type ScreenMode = 'normal' | 'preview' | 'bleed';

export type ToolId =
  | 'selection'
  | 'directSelect'
  | 'page'
  | 'type'
  | 'line'
  | 'pen'
  | 'rectFrame'
  | 'rect'
  | 'ellipse'
  | 'polygon'
  | 'gradient'
  | 'eyedropper'
  | 'hand'
  | 'zoom';

export type RightPanelTab = 'properties' | 'pages' | 'layers' | 'swatches' | 'styles';

export type CornerStyle = 'none' | 'rounded' | 'bevel' | 'inset';

export type VerticalAlign = 'top' | 'center' | 'bottom' | 'justify';

export type TextAlign = 'left' | 'center' | 'right' | 'justify';

export type WrapMode = 'none' | 'boundingBox' | 'jumpObject';

export type ItemKind = 'text' | 'graphic' | 'rect' | 'ellipse' | 'line' | 'polygon';

export interface Swatch {
  name: string;
  kind: 'none' | 'color' | 'gradient';
  hex?: string;
  cmyk?: [number, number, number, number];
  gradientStops?: { offset: number; color: string; swatch?: string }[];
  locked?: boolean;
}

export interface ParagraphStyleDef {
  name: string;
  fontFamily: string;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  fontSize: number;
  leading: number;
  tracking: number;
  align: TextAlign;
  color: string;
  colorTint?: number;
  uppercase?: boolean;
  firstLineIndent?: number;
  spaceAfter?: number;
  ruleBelow?: {
    weight: number;
    color: string;
    offset: number;
  };
}

export interface CharacterStyleDef {
  name: string;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  color?: string;
}

export interface Layer {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  locked: boolean;
}

export interface SpecTableData {
  headers: string[];
  rows: string[][];
  headerFill: string;
  altRowFill: string;
  borderColor: string;
}

export interface PageItem {
  id: string;
  kind: ItemKind;
  name: string;
  layerId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  fill: string;
  fillTint: number;
  stroke: string;
  strokeWeight: number;
  strokeTint: number;
  opacity: number;
  dropShadow: boolean;
  cornerStyle: CornerStyle;
  cornerRadius: number;
  locked: boolean;
  visible: boolean;
  groupId?: string;
  wrapMode: WrapMode;
  wrapOffset: number;
  // Text properties
  text?: string;
  paragraphStyle?: string;
  columns?: number;
  gutter?: number;
  inset?: number;
  verticalAlign?: VerticalAlign;
  fontFamily?: string;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  fontSize?: number;
  leading?: number;
  tracking?: number;
  textAlign?: TextAlign;
  textColor?: string;
  textColorTint?: number;
  uppercase?: boolean;
  firstLineIndent?: number;
  ruleBelow?: {
    weight: number;
    color: string;
    offset: number;
  };
  leadInAccent?: {
    length: number;
    color: string;
  };
  threadNextId?: string;
  threadPrevId?: string;
  // Inline spec table inside a text frame (used on Page 4 of sample)
  specTable?: SpecTableData;
  // Graphic properties
  imageSrc?: string;
  imageName?: string;
  // Polygon sides
  sides?: number;
}

export interface PageDef {
  id: string;
  number: number;
  side: 'left' | 'right';
  useParent: boolean;
}

export interface Spread {
  id: string;
  pages: PageDef[];
  items: PageItem[];
}

export interface Margins {
  top: number;
  bottom: number;
  inside: number;
  outside: number;
}

export interface DocumentModel {
  id: string;
  title: string;
  pageWidth: number;
  pageHeight: number;
  facingPages: boolean;
  bleed: number;
  margins: Margins;
  columns: number;
  gutter: number;
  units: Unit;
  swatches: Swatch[];
  paragraphStyles: ParagraphStyleDef[];
  characterStyles: CharacterStyleDef[];
  layers: Layer[];
  spreads: Spread[];
  activeSpreadIndex: number;
}

export interface ViewOptions {
  frameEdges: boolean;
  rulers: boolean;
  guides: boolean;
  smartGuides: boolean;
  baselineGrid: boolean;
  hiddenCharacters: boolean;
  textThreads: boolean;
}
