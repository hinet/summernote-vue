export interface LangFont {
  bold: string;
  italic: string;
  underline: string;
  clear: string;
  height: string;
  name: string;
  strikethrough: string;
  subscript: string;
  superscript: string;
  size: string;
  sizeunit?: string;
}

export interface LangInfo {
  font: LangFont;
  image: Record<string, string>;
  video: Record<string, string>;
  link: Record<string, string>;
  table: Record<string, string>;
  hr: Record<string, string>;
  style: Record<string, string>;
  lists: Record<string, string>;
  options: Record<string, string>;
  paragraph: Record<string, string>;
  color: Record<string, string>;
  shortcut: Record<string, string>;
  help: Record<string, string>;
  history: Record<string, string>;
  specialChar?: Record<string, string>;
  output?: Record<string, string>;
}

export type ToolbarDef = Array<[string, string[]]>;

export interface PopoverOptions {
  image: ToolbarDef;
  link: ToolbarDef;
  table: ToolbarDef;
  air: ToolbarDef;
}

export interface SummernoteCallbacks {
  onBeforeCommand?: ((...args: unknown[]) => void) | null;
  onBlur?: ((...args: unknown[]) => void) | null;
  onBlurCodeview?: ((...args: unknown[]) => void) | null;
  onChange?: ((html: string, editable: HTMLElement) => void) | null;
  onChangeCodeview?: ((...args: unknown[]) => void) | null;
  onDialogShown?: ((...args: unknown[]) => void) | null;
  onEnter?: ((...args: unknown[]) => void) | null;
  onFocus?: ((...args: unknown[]) => void) | null;
  onImageLinkInsert?: ((url: string) => void) | null;
  onImageUpload?: ((files: File[]) => void) | null;
  onImageUploadError?: ((...args: unknown[]) => void) | null;
  onInit?: ((...args: unknown[]) => void) | null;
  onKeydown?: ((...args: unknown[]) => void) | null;
  onKeyup?: ((...args: unknown[]) => void) | null;
  onMousedown?: ((...args: unknown[]) => void) | null;
  onMouseup?: ((...args: unknown[]) => void) | null;
  onPaste?: ((...args: unknown[]) => void) | null;
  onScroll?: ((...args: unknown[]) => void) | null;
  onApplyCustomStyle?: ((...args: unknown[]) => void) | null;
}

export interface LayoutInfo {
  note: HTMLElement;
  editor: HTMLElement;
  toolbar: HTMLElement | null;
  editingArea: HTMLElement | null;
  editable: HTMLElement;
  codable: HTMLTextAreaElement | null;
  statusbar: HTMLElement | null;
}

export interface ModuleInstance {
  shouldInitialize?: () => boolean;
  initialize?: () => void;
  destroy?: () => void;
  events?: Record<string, EventListenerOrEventListenerObject>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ModuleFactory = new (context: any) => ModuleInstance;

export interface MarkdownOptions {
  /** Options forwarded to TurndownService */
  turndown?: Record<string, unknown>;
  /** Options forwarded to marked.parse */
  marked?: Record<string, unknown>;
}

export interface SummernoteOptions {
  id?: string;
  langInfo: LangInfo;
  editing: boolean;
  modules: Record<string, ModuleFactory>;
  buttons: Record<string, unknown>;
  lang: string;
  /** Markdown mode conversion options */
  markdown?: MarkdownOptions;
  followingToolbar: boolean;
  toolbarPosition: 'top' | 'bottom';
  otherStaticBar: string;
  codeviewKeepButton: boolean;
  toolbar: ToolbarDef;
  popatmouse: boolean;
  popover: PopoverOptions;
  linkAddNoReferrer: boolean;
  addLinkNoOpener: boolean;
  airMode: boolean;
  overrideContextMenu: boolean;
  width: number | string | null;
  height: number | string | null;
  linkTargetBlank: boolean;
  disableLinkTarget?: boolean;
  focus: boolean;
  tabDisable: boolean;
  tabSize: number;
  styleWithCSS: boolean;
  shortcuts: boolean;
  textareaAutoSync: boolean;
  tooltip: boolean | 'auto';
  container: HTMLElement | string | null;
  maxTextLength: number;
  blockquoteBreakingLevel: number;
  spellCheck: boolean;
  disableGrammar: boolean;
  placeholder: string | null;
  inheritPlaceholder: boolean;
  recordEveryKeystroke: boolean;
  historyLimit: number;
  showDomainOnlyForAutolink: boolean;
  hintMode: string;
  hintSelect: string;
  hintDirection: string;
  styleTags: Array<string | { title: string; tag: string; className?: string; value?: string }>;
  fontNames: string[];
  fontNamesIgnoreCheck: string[];
  addDefaultFonts: boolean;
  fontSizes: string[];
  fontSizeUnits: string[];
  colors: string[][];
  colorsName: string[][];
  colorButton: { foreColor: string; backColor: string };
  lineHeights: string[];
  tableClassName: string;
  insertTableMaxSize: { col: number; row: number };
  dialogsInBody: boolean;
  dialogsFade: boolean;
  maximumImageFileSize: number | null;
  acceptImageFileTypes: string;
  allowClipboardImagePasting: boolean;
  callbacks: SummernoteCallbacks;
  codemirror: Record<string, unknown>;
  codeviewFilter: boolean;
  codeviewFilterRegex: RegExp;
  codeviewIframeFilter: boolean;
  codeviewIframeWhitelistSrc: string[];
  codeviewIframeWhitelistSrcBase: string[];
  keyMap: { pc: Record<string, string>; mac: Record<string, string> };
  icons: Record<string, string>;
  hint?: unknown;
  onCreateLink?: (url: string) => string;
  [key: string]: unknown;
}

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type SummernoteEventMap = {
  init: [layoutInfo: LayoutInfo];
  change: [html: string, editable: HTMLElement];
  focus: [event: FocusEvent];
  blur: [event: FocusEvent];
  enter: [event: KeyboardEvent];
  keydown: [event: KeyboardEvent];
  keyup: [event: KeyboardEvent];
  mousedown: [event: MouseEvent];
  mouseup: [event: MouseEvent];
  paste: [event: ClipboardEvent];
  scroll: [event: Event];
  imageUpload: [files: File[]];
  imageUploadError: [error: unknown];
  imageLinkInsert: [url: string];
  changeCodeview: [code: string];
  changeMarkdown: [markdown: string];
  dialogShown: [];
  disable: [disabled: boolean];
  destroy: [];
  'update.popover': [];
};
