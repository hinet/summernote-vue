/** Load toolbar icons from `src/font/icons/*.svg`. */

const iconModules = import.meta.glob('../../font/icons/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function kebabToCamel(name: string): string {
  return name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

function camelToKebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/** Normalize raw SVG for inline use with currentColor. */
export function processIconSvg(raw: string): string {
  return raw
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s(width|height)="[^"]*"/gi, '')
    .replace(/\s(width|height)='[^']*'/gi, '')
    .replace(/fill\s*:\s*#[0-9a-fA-F]{3,8}/g, 'fill: currentColor')
    .replace(/fill="#[0-9a-fA-F]{3,8}"/gi, 'fill="currentColor"')
    .replace(/fill='#[0-9a-fA-F]{3,8}'/gi, "fill='currentColor'")
    .trim();
}

/** Map: camelCase key + kebab-case key + filename → processed SVG markup */
export const iconSvg: Record<string, string> = {};

for (const [path, raw] of Object.entries(iconModules)) {
  const file = path.replace(/\\/g, '/').split('/').pop() || '';
  const base = file.replace(/\.svg$/i, '');
  const processed = processIconSvg(typeof raw === 'string' ? raw : String(raw));
  iconSvg[base] = processed;
  iconSvg[kebabToCamel(base)] = processed;
}

export function resolveIconKey(name: string, icons?: Record<string, string>): string {
  if (icons?.[name]) {
    const cls = icons[name];
    return cls.replace(/^note-icon-/, '').replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  }
  if (name.startsWith('note-icon-')) {
    return name.replace(/^note-icon-/, '').replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  }
  return name;
}

export function getIconSvg(name: string, icons?: Record<string, string>): string {
  const key = resolveIconKey(name, icons);
  return (
    iconSvg[key] ||
    iconSvg[camelToKebab(key)] ||
    iconSvg[name] ||
    iconSvg[camelToKebab(name)] ||
    ''
  );
}
