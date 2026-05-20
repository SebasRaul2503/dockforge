interface HighlightSegment {
  readonly text: string;
  readonly kind: 'key' | 'string' | 'number' | 'bool' | 'comment' | 'punct' | 'plain';
}

const BOOLEAN_TOKENS = new Set(['true', 'false', 'null', '~']);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function tokenizeLine(rawLine: string): readonly HighlightSegment[] {
  const segments: HighlightSegment[] = [];

  const commentIndex = findCommentStart(rawLine);
  const content = commentIndex >= 0 ? rawLine.slice(0, commentIndex) : rawLine;
  const comment = commentIndex >= 0 ? rawLine.slice(commentIndex) : '';

  const indentMatch = /^\s*/.exec(content);
  const indent = indentMatch ? indentMatch[0] : '';
  let rest = content.slice(indent.length);
  if (indent.length > 0) {
    segments.push({ text: indent, kind: 'plain' });
  }

  if (rest.startsWith('- ')) {
    segments.push({ text: '-', kind: 'punct' });
    segments.push({ text: ' ', kind: 'plain' });
    rest = rest.slice(2);
  } else if (rest === '-') {
    segments.push({ text: '-', kind: 'punct' });
    rest = '';
  }

  const keyMatch = /^([A-Za-z_][\w./-]*)\s*:(\s*)/.exec(rest);
  if (keyMatch) {
    segments.push({ text: keyMatch[1]!, kind: 'key' });
    segments.push({ text: ':', kind: 'punct' });
    if (keyMatch[2]!.length > 0) {
      segments.push({ text: keyMatch[2]!, kind: 'plain' });
    }
    rest = rest.slice(keyMatch[0].length);
  }

  segments.push(...tokenizeValue(rest));

  if (comment.length > 0) {
    segments.push({ text: comment, kind: 'comment' });
  }

  return segments;
}

function findCommentStart(line: string): number {
  let inString: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inString) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === inString) {
        inString = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      continue;
    }
    if (ch === '#') {
      if (i === 0 || /\s/.test(line[i - 1] ?? ' ')) {
        return i;
      }
    }
  }
  return -1;
}

function tokenizeValue(value: string): readonly HighlightSegment[] {
  if (value.length === 0) {
    return [];
  }
  const out: HighlightSegment[] = [];
  const stringRegex = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = stringRegex.exec(value)) !== null) {
    if (match.index > lastIndex) {
      out.push(...classifyPlain(value.slice(lastIndex, match.index)));
    }
    out.push({ text: match[0], kind: 'string' });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < value.length) {
    out.push(...classifyPlain(value.slice(lastIndex)));
  }
  return out;
}

function classifyPlain(text: string): readonly HighlightSegment[] {
  if (text.trim().length === 0) {
    return [{ text, kind: 'plain' }];
  }
  const out: HighlightSegment[] = [];
  const wordRegex = /(\s+|[,[\]{}])|([^\s,[\]{}]+)/g;
  let match: RegExpExecArray | null;
  while ((match = wordRegex.exec(text)) !== null) {
    const sep = match[1];
    const word = match[2];
    if (typeof sep === 'string') {
      if (sep === '[' || sep === ']' || sep === '{' || sep === '}' || sep === ',') {
        out.push({ text: sep, kind: 'punct' });
      } else {
        out.push({ text: sep, kind: 'plain' });
      }
    } else if (typeof word === 'string') {
      if (BOOLEAN_TOKENS.has(word.toLowerCase())) {
        out.push({ text: word, kind: 'bool' });
      } else if (/^-?\d+(\.\d+)?$/.test(word)) {
        out.push({ text: word, kind: 'number' });
      } else {
        out.push({ text: word, kind: 'plain' });
      }
    }
  }
  return out;
}

export function highlightYaml(source: string): string {
  return source
    .split('\n')
    .map((line) => {
      const tokens = tokenizeLine(line);
      return tokens
        .map((token) => {
          const text = escapeHtml(token.text);
          if (token.kind === 'plain') {
            return text;
          }
          return `<span class="yaml-${token.kind}">${text}</span>`;
        })
        .join('');
    })
    .join('\n');
}
