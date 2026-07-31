import JSZip from 'jszip';

const MAX_SKILL_ARCHIVE_BYTES = 10 * 1024 * 1024;
const MAX_SKILL_ARCHIVE_FILES = 250;

export interface ParsedSkillArchive {
  slug: string;
  name: string;
  description: string;
  instructions: string;
  files: string[];
  sourceZipName: string;
}

interface SkillFrontmatter {
  name?: string;
  description?: string;
}

function unquote(value: string) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
    || (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseSkillMarkdown(markdown: string) {
  const normalized = markdown.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const lines = normalized.split('\n');
  if (lines[0]?.trim() !== '---') {
    return { frontmatter: {} as SkillFrontmatter, instructions: normalized.trim() };
  }

  const closingIndex = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (closingIndex < 0) {
    return { frontmatter: {} as SkillFrontmatter, instructions: normalized.trim() };
  }

  const frontmatterLines = lines.slice(1, closingIndex);
  const frontmatter: SkillFrontmatter = {};

  for (let index = 0; index < frontmatterLines.length; index += 1) {
    const match = frontmatterLines[index].match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!match) continue;
    const [, key, rawValue] = match;

    if ((rawValue === '|' || rawValue === '|-' || rawValue === '>' || rawValue === '>-')) {
      const block: string[] = [];
      while (index + 1 < frontmatterLines.length && /^\s+/.test(frontmatterLines[index + 1])) {
        index += 1;
        block.push(frontmatterLines[index].trim());
      }
      const separator = rawValue.startsWith('>') ? ' ' : '\n';
      if (key === 'name' || key === 'description') {
        frontmatter[key] = block.join(separator).trim();
      }
      continue;
    }

    if (key === 'name' || key === 'description') {
      frontmatter[key] = unquote(rawValue);
    }
  }

  return {
    frontmatter,
    instructions: lines.slice(closingIndex + 1).join('\n').trim(),
  };
}

function fallbackDescription(instructions: string) {
  return instructions
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/^#+\s*/gm, '').trim())
    .find(Boolean)
    ?.slice(0, 500) ?? '';
}

export function normalizeSkillSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}

function archiveFileNameSlug(fileName: string) {
  return fileName.replace(/\.zip$/i, '');
}

function isIgnoredArchiveEntry(path: string) {
  const segments = path.split('/').filter(Boolean);
  return segments.some((segment) => segment === '__MACOSX')
    || segments.at(-1) === '.DS_Store';
}

export async function parseSkillArchive(file: File): Promise<ParsedSkillArchive> {
  if (!file.name.toLowerCase().endsWith('.zip')) {
    throw new Error('Choose a ZIP archive.');
  }
  if (file.size > MAX_SKILL_ARCHIVE_BYTES) {
    throw new Error('Skill ZIPs must be 10 MB or smaller.');
  }

  let archive: JSZip;
  try {
    archive = await JSZip.loadAsync(file);
  } catch {
    throw new Error('This ZIP could not be read. Choose a valid skill archive.');
  }

  const entries = Object.values(archive.files)
    .filter((entry) => !entry.dir && !isIgnoredArchiveEntry(entry.name));
  if (entries.length === 0) {
    throw new Error('The skill ZIP is empty.');
  }
  if (entries.length > MAX_SKILL_ARCHIVE_FILES) {
    throw new Error(`Skill ZIPs can contain at most ${MAX_SKILL_ARCHIVE_FILES} files.`);
  }
  if (entries.some((entry) => (
    entry.name.startsWith('/')
    || entry.name.split('/').some((segment) => segment === '..')
  ))) {
    throw new Error('The skill ZIP contains an unsafe file path.');
  }

  const skillMarkdownEntry = entries
    .filter((entry) => entry.name.split('/').at(-1)?.toLowerCase() === 'skill.md')
    .sort((left, right) => left.name.split('/').length - right.name.split('/').length)[0];
  if (!skillMarkdownEntry) {
    throw new Error('The ZIP must contain a SKILL.md file.');
  }

  const skillMarkdown = await skillMarkdownEntry.async('string');
  const { frontmatter, instructions } = parseSkillMarkdown(skillMarkdown);
  const skillRoot = skillMarkdownEntry.name.includes('/')
    ? skillMarkdownEntry.name.slice(0, skillMarkdownEntry.name.lastIndexOf('/') + 1)
    : '';
  const rootSlug = skillRoot.split('/').filter(Boolean).at(-1);
  const slug = normalizeSkillSlug(
    frontmatter.name || rootSlug || archiveFileNameSlug(file.name),
  );
  if (!slug) {
    throw new Error('The skill slug could not be derived from SKILL.md or the ZIP folder.');
  }

  const files = entries
    .map((entry) => (
      skillRoot && entry.name.startsWith(skillRoot)
        ? entry.name.slice(skillRoot.length)
        : entry.name
    ))
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right));

  return {
    slug,
    name: slug,
    description: frontmatter.description?.trim() || fallbackDescription(instructions),
    instructions,
    files,
    sourceZipName: file.name,
  };
}
