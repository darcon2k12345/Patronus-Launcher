export type Brightness = 'dark' | 'mediumDark' | 'mediumLight' | 'light' | 'highContrast';

export interface ThemeTokens {
  id: Brightness;
  label: string;
  dark: boolean;
  appBar: string;
  panel: string;
  panelDarker: string;
  input: string;
  inputBorder: string;
  divider: string;
  text: string;
  textStrong: string;
  textDim: string;
  textDisabled: string;
  icon: string;
  hover: string;
  toolActive: string;
  accent: string;
  accentStrong: string;
  rowSelected: string;
  pasteboard: string;
  ruler: string;
  rulerTick: string;
  rulerText: string;
  tabInactive: string;
  tabStrip: string;
  button: string;
  border: string;
  fieldBorder: string;
  well: string;
  wellRim: string;
  smartGuide: string;
}

export const BRIGHTNESS_OPTIONS: { id: Brightness; label: string }[] = [
  { id: 'dark', label: 'Dark' },
  { id: 'mediumDark', label: 'Medium Dark' },
  { id: 'mediumLight', label: 'Medium Light' },
  { id: 'light', label: 'Light' },
  { id: 'highContrast', label: 'High Contrast' },
];

export const THEMES: Record<Brightness, ThemeTokens> = {
  dark: {
    id: 'dark',
    label: 'Dark',
    dark: true,
    appBar: '#262626',
    panel: '#323232',
    panelDarker: '#282828',
    input: '#1f1f1f',
    inputBorder: '#4a4a4a',
    divider: '#1e1e1e',
    text: '#d8d8d8',
    textStrong: '#f2f2f2',
    textDim: '#a3a3a3',
    textDisabled: '#6a6a6a',
    icon: '#c8c8c8',
    hover: '#424242',
    toolActive: '#1b1b1b',
    accent: '#378ef0',
    accentStrong: '#1473e6',
    rowSelected: '#2d4f7c',
    pasteboard: '#232323',
    ruler: '#2e2e2e',
    rulerTick: '#9a9a9a',
    rulerText: '#d8d8d8',
    tabInactive: '#262626',
    tabStrip: '#282828',
    button: '#404040',
    border: '#1e1e1e',
    fieldBorder: '#5a5a5a',
    well: '#1b1b1b',
    wellRim: '#3a3a3a',
    smartGuide: '#00c853',
  },
  mediumDark: {
    id: 'mediumDark',
    label: 'Medium Dark',
    dark: true,
    appBar: '#535353',
    panel: '#535353',
    panelDarker: '#424242',
    input: '#454545',
    inputBorder: '#747474',
    divider: '#4b4b4b',
    text: '#f0f0f0',
    textStrong: '#ffffff',
    textDim: '#b8b8b8',
    textDisabled: '#8a8a8a',
    icon: '#c8c8c8',
    hover: '#606060',
    toolActive: '#303030',
    accent: '#378ef0',
    accentStrong: '#1473e6',
    rowSelected: '#4a6a92',
    pasteboard: '#5e5e5e',
    ruler: '#1f1f1f',
    rulerTick: '#858585',
    rulerText: '#e6e6e6',
    tabInactive: '#424242',
    tabStrip: '#424242',
    button: '#535353',
    border: '#383838',
    fieldBorder: '#747474',
    well: '#303030',
    wellRim: '#565656',
    smartGuide: '#00c853',
  },
  mediumLight: {
    id: 'mediumLight',
    label: 'Medium Light',
    dark: false,
    appBar: '#a8a8a8',
    panel: '#b8b8b8',
    panelDarker: '#aaaaaa',
    input: '#d6d6d6',
    inputBorder: '#8c8c8c',
    divider: '#9c9c9c',
    text: '#1e1e1e',
    textStrong: '#000000',
    textDim: '#3c3c3c',
    textDisabled: '#7a7a7a',
    icon: '#2a2a2a',
    hover: '#c8c8c8',
    toolActive: '#9a9a9a',
    accent: '#378ef0',
    accentStrong: '#1473e6',
    rowSelected: '#8eb2e0',
    pasteboard: '#a0a0a0',
    ruler: '#c0c0c0',
    rulerTick: '#3a3a3a',
    rulerText: '#1e1e1e',
    tabInactive: '#a6a6a6',
    tabStrip: '#a6a6a6',
    button: '#b8b8b8',
    border: '#8c8c8c',
    fieldBorder: '#7a7a7a',
    well: '#9a9a9a',
    wellRim: '#8a8a8a',
    smartGuide: '#008f3b',
  },
  light: {
    id: 'light',
    label: 'Light',
    dark: false,
    appBar: '#e4e4e4',
    panel: '#f0f0f0',
    panelDarker: '#e2e2e2',
    input: '#ffffff',
    inputBorder: '#b4b4b4',
    divider: '#d0d0d0',
    text: '#1e1e1e',
    textStrong: '#000000',
    textDim: '#555555',
    textDisabled: '#9a9a9a',
    icon: '#2c2c2c',
    hover: '#dddddd',
    toolActive: '#cfcfcf',
    accent: '#378ef0',
    accentStrong: '#1473e6',
    rowSelected: '#c4dbf7',
    pasteboard: '#d4d4d4',
    ruler: '#f2f2f2',
    rulerTick: '#4a4a4a',
    rulerText: '#1e1e1e',
    tabInactive: '#dcdcdc',
    tabStrip: '#e2e2e2',
    button: '#f0f0f0',
    border: '#c4c4c4',
    fieldBorder: '#a8a8a8',
    well: '#cfcfcf',
    wellRim: '#bdbdbd',
    smartGuide: '#008f3b',
  },
  highContrast: {
    id: 'highContrast',
    label: 'High Contrast',
    dark: true,
    appBar: '#000000',
    panel: '#000000',
    panelDarker: '#000000',
    input: '#000000',
    inputBorder: '#ffffff',
    divider: '#ffffff',
    text: '#ffffff',
    textStrong: '#ffffff',
    textDim: '#e6e6e6',
    textDisabled: '#a0a0a0',
    icon: '#ffffff',
    hover: '#3d3d00',
    toolActive: '#5c5c00',
    accent: '#ffeb3b',
    accentStrong: '#ffd600',
    rowSelected: '#5c5c00',
    pasteboard: '#1a1a1a',
    ruler: '#000000',
    rulerTick: '#ffffff',
    rulerText: '#ffffff',
    tabInactive: '#000000',
    tabStrip: '#000000',
    button: '#000000',
    border: '#ffffff',
    fieldBorder: '#ffffff',
    well: '#5c5c00',
    wellRim: '#ffeb3b',
    smartGuide: '#00ff6a',
  },
};
