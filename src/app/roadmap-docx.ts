// Converts the roadmap HTML into a native .docx document (no embedded HTML/altChunk),
// so it opens in Word, LibreOffice, Google Docs and Pages.
import {
  AlignmentType, Document, ExternalHyperlink, HeadingLevel, ImageRun, LevelFormat, Packer,
  PageOrientation, Paragraph, ParagraphChild, Table, TableCell, TableRow, TextRun, WidthType
} from 'docx';

export interface DiagramImage {
  title: string;
  dataUrl: string;
  width: number;
  height: number;
}

type Block = Paragraph | Table;

interface InlineStyle {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  highlight?: boolean;
  strike?: boolean;
}

const HEADINGS: { [tag: string]: typeof HeadingLevel[keyof typeof HeadingLevel] } = {
  H1: HeadingLevel.TITLE,
  H2: HeadingLevel.HEADING_1,
  H3: HeadingLevel.HEADING_2,
  H4: HeadingLevel.HEADING_3,
  H5: HeadingLevel.HEADING_4,
  H6: HeadingLevel.HEADING_5,
};

const BLOCK_TAGS = ['P', 'DIV', 'UL', 'OL', 'LI', 'TABLE', 'FIGURE', 'BLOCKQUOTE', 'PRE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HR'];

// Usable page widths in pixels (96 dpi) with 1 inch margins.
const PORTRAIT_WIDTH_PX = 624;
const LANDSCAPE_WIDTH_PX = 864;
const LANDSCAPE_HEIGHT_PX = 500;
const PORTRAIT_HEIGHT_PX = 820;

function inlineRuns(node: Node, style: InlineStyle = {}): ParagraphChild[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent || '').replace(/\s+/g, ' ');
    if (!text) {
      return [];
    }
    return [new TextRun({
      text,
      bold: style.bold,
      italics: style.italics,
      underline: style.underline ? {} : undefined,
      strike: style.strike,
      highlight: style.highlight ? 'yellow' : undefined,
    })];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return [];
  }
  const element = node as HTMLElement;
  const tag = element.nodeName;
  if (tag === 'BR') {
    return [new TextRun({ text: '', break: 1 })];
  }
  const childStyle: InlineStyle = { ...style };
  if (tag === 'B' || tag === 'STRONG') { childStyle.bold = true; }
  if (tag === 'I' || tag === 'EM') { childStyle.italics = true; }
  if (tag === 'U') { childStyle.underline = true; }
  if (tag === 'S' || tag === 'DEL') { childStyle.strike = true; }
  if (tag === 'MARK') { childStyle.highlight = true; }
  const children = Array.from(element.childNodes).flatMap(child => inlineRuns(child, childStyle));
  if (tag === 'A' && element.getAttribute('href')) {
    const runs = Array.from(element.childNodes).flatMap(child => inlineRuns(child, { ...childStyle, underline: true }));
    return [new ExternalHyperlink({ link: element.getAttribute('href')!, children: runs as TextRun[] })];
  }
  return children;
}

function trimRuns(nodes: Node[]): Node[] {
  return nodes.filter(node => !(node.nodeType === Node.TEXT_NODE && !(node.textContent || '').trim()));
}

interface ListContext {
  level: number;
  ordered: boolean;
}

class HtmlToDocx {
  private orderedInstance = 0;

  convert(html: string): Block[] {
    const container = document.createElement('div');
    container.innerHTML = html;
    return this.blocks(container);
  }

  /** Converts the children of an element into block-level docx elements. */
  private blocks(parent: HTMLElement, list?: ListContext, indentLevel = 0): Block[] {
    const result: Block[] = [];
    let inlineBuffer: Node[] = [];
    const flush = () => {
      const nodes = trimRuns(inlineBuffer);
      inlineBuffer = [];
      if (nodes.length === 0) {
        return;
      }
      const runs = nodes.flatMap(node => inlineRuns(node));
      if (runs.length) {
        result.push(this.paragraph(runs, undefined, indentLevel));
      }
    };
    Array.from(parent.childNodes).forEach(node => {
      if (node.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.includes(node.nodeName)) {
        flush();
        result.push(...this.block(node as HTMLElement, list, indentLevel));
      } else {
        inlineBuffer.push(node);
      }
    });
    flush();
    return result;
  }

  private block(element: HTMLElement, list: ListContext | undefined, indentLevel: number): Block[] {
    const tag = element.nodeName;
    if (HEADINGS[tag]) {
      return [new Paragraph({ heading: HEADINGS[tag], children: Array.from(element.childNodes).flatMap(n => inlineRuns(n)) })];
    }
    if (tag === 'P' || tag === 'PRE' || tag === 'BLOCKQUOTE') {
      const runs = Array.from(element.childNodes).flatMap(n => inlineRuns(n));
      return runs.length ? [this.paragraph(runs, undefined, indentLevel)] : [];
    }
    if (tag === 'DIV' || tag === 'FIGURE') {
      return this.blocks(element, list, indentLevel);
    }
    if (tag === 'UL' || tag === 'OL') {
      const ordered = tag === 'OL';
      const level = list ? list.level + 1 : 0;
      const context: ListContext = { level, ordered };
      if (ordered) {
        this.orderedInstance++;
      }
      const instance = this.orderedInstance;
      return Array.from(element.children)
        .filter(child => child.nodeName === 'LI')
        .flatMap(li => this.listItem(li as HTMLElement, context, instance));
    }
    if (tag === 'LI') {
      // A stray <li> outside a list: treat it as a bullet item.
      return this.listItem(element, { level: list ? list.level + 1 : 0, ordered: false }, 0);
    }
    if (tag === 'TABLE') {
      return [this.table(element)];
    }
    if (tag === 'HR') {
      return [new Paragraph({ border: { bottom: { color: 'auto', space: 1, style: 'single' as any, size: 6 } } })];
    }
    return this.blocks(element, list, indentLevel);
  }

  /**
   * The first paragraph of a list item carries the bullet; any further block content
   * (paragraphs, nested lists) is indented under it so nesting is preserved.
   */
  private listItem(li: HTMLElement, list: ListContext, instance: number): Block[] {
    const content = this.blocks(li, list, list.level + 1);
    const bulletParagraph = (runs: ParagraphChild[]) => list.ordered
      ? new Paragraph({ children: runs, numbering: { reference: 'ordered-list', level: Math.min(list.level, 8), instance } })
      : new Paragraph({ children: runs, bullet: { level: Math.min(list.level, 8) } });

    // Find the first paragraph produced from the item's own content and turn it into the bullet.
    const first = content[0];
    if (first instanceof Paragraph && (first as any).__runs) {
      content[0] = bulletParagraph((first as any).__runs);
    }
    // Items that start with a heading or a table (e.g. step groups) keep their content without a bullet.
    return content;
  }

  private paragraph(runs: ParagraphChild[], heading?: any, indentLevel = 0): Paragraph {
    const paragraph = new Paragraph({
      children: runs,
      heading,
      indent: indentLevel > 0 ? { left: 720 * indentLevel } : undefined,
    });
    // Keep the runs so a list item can rebuild this paragraph with a bullet.
    (paragraph as any).__runs = runs;
    return paragraph;
  }

  private table(element: HTMLElement): Table {
    const rows = Array.from(element.querySelectorAll('tr')).map(tr => new TableRow({
      children: Array.from(tr.children).map(cell => new TableCell({
        children: this.cellBlocks(cell as HTMLElement),
      })),
    }));
    return new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } });
  }

  private cellBlocks(cell: HTMLElement): Paragraph[] {
    const blocks = this.blocks(cell).filter(block => block instanceof Paragraph) as Paragraph[];
    return blocks.length ? blocks : [new Paragraph({ children: [] })];
  }
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function fit(image: DiagramImage, maxWidth: number, maxHeight: number) {
  const ratio = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
  return { width: Math.round(image.width * ratio), height: Math.round(image.height * ratio) };
}

export async function roadmapToDocxBlob(html: string, diagrams: DiagramImage[]): Promise<Blob> {
  const body = new HtmlToDocx().convert(html);
  const sections: any[] = [{ children: body }];

  diagrams.forEach(diagram => {
    const landscape = diagram.width > diagram.height;
    const size = landscape
      ? fit(diagram, LANDSCAPE_WIDTH_PX, LANDSCAPE_HEIGHT_PX)
      : fit(diagram, PORTRAIT_WIDTH_PX, PORTRAIT_HEIGHT_PX);
    sections.push({
      properties: landscape ? { page: { size: { orientation: PageOrientation.LANDSCAPE } } } : {},
      children: [
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(diagram.title)] }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new ImageRun({ data: dataUrlToBytes(diagram.dataUrl), transformation: size })],
        }),
      ],
    });
  });

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22 },
          paragraph: { spacing: { after: 120 } },
        },
      },
    },
    numbering: {
      config: [{
        reference: 'ordered-list',
        levels: Array.from({ length: 9 }, (_, level) => ({
          level,
          format: LevelFormat.DECIMAL,
          text: `%${level + 1}.`,
          alignment: AlignmentType.START,
          style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } },
        })),
      }],
    },
    sections,
  });
  return Packer.toBlob(doc);
}
