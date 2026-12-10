// Helpers to build well-formed roadmap HTML from user/editor content.

const BLOCK_TAGS = ['P', 'DIV', 'UL', 'OL', 'LI', 'TABLE', 'BLOCKQUOTE', 'FIGURE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'PRE'];

function parseFragment(html: string): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = html || '';
  return container;
}

/** Escapes text (e.g. a user-typed title) so it can be inserted as HTML. */
export function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

function hasBlockChildren(container: HTMLElement): boolean {
  return Array.from(container.children).some(child => BLOCK_TAGS.includes(child.nodeName));
}

function isBlank(node: Node): boolean {
  return node.nodeType === Node.TEXT_NODE && !(node.textContent || '').trim();
}

/** Returns content as block-level HTML: inline-only content is wrapped in a paragraph. */
export function asBlock(html: string): string {
  const container = parseFragment(html);
  if (!container.textContent?.trim() && !container.querySelector('img')) {
    return '';
  }
  return hasBlockChildren(container) ? container.innerHTML : `<p>${container.innerHTML.trim()}</p>`;
}

/**
 * Returns content as one or more <li> items for a bullet list.
 * - Content that already is a list of <li> (optionally inside one <ul>/<ol>) keeps its items.
 * - Any other content (paragraphs, plain text, nested lists) becomes a single <li>.
 */
export function asListItems(html: string): string {
  let container = parseFragment(html);
  const significant = Array.from(container.childNodes).filter(node => !isBlank(node));
  if (significant.length === 1 && ['UL', 'OL'].includes(significant[0].nodeName)) {
    container = significant[0] as HTMLElement;
  }
  const nodes = Array.from(container.childNodes).filter(node => !isBlank(node));
  if (nodes.length === 0) {
    return '';
  }
  if (nodes.every(node => node.nodeName === 'LI')) {
    return nodes.map(node => (node as HTMLElement).outerHTML).join('');
  }
  return `<li>${container.innerHTML.trim()}</li>`;
}

/** Wraps every COUNTRY placeholder that is not already wrapped in a country span. */
export function wrapCountry(html: string): string {
  const container = parseFragment(html);
  // Unwrap existing country spans first so they are not nested.
  container.querySelectorAll('span.country').forEach(span => span.replaceWith(document.createTextNode('COUNTRY')));
  return container.innerHTML.replace(/COUNTRY/g, `<span class="country">COUNTRY</span>`);
}

/** Returns a title that is not yet used by any of the given items. */
export function uniqueTitle(base: string, existing: string[]): string {
  if (!existing.includes(base)) {
    return base;
  }
  let i = 2;
  while (existing.includes(`${base} (${i})`)) {
    i++;
  }
  return `${base} (${i})`;
}
