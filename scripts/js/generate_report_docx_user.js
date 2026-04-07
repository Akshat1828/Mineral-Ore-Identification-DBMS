/*
Core file role:
- Purpose: Final DBMS project report generator.
- Behavior: Composes sections, diagrams, and tables into a DOCX artifact.
- Cross references: reports/MineralDB_Project_Report.docx, sql/schema.sql, sql/add_columns.sql, scripts/python/*.py.
*/

const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, LevelFormat, PageNumber, NumberFormat,
  HeadingLevel, BorderStyle, WidthType, ShadingType, VerticalAlign,
  PageBreak, TabStopType, TabStopPosition, TableOfContents,
  ExternalHyperlink, ImageRun
} = require('docx');
const fs = require('fs');
const { Resvg } = require('@resvg/resvg-js');

// â”€â”€ Color Palette â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const C = {
  black:    '1A1A1A',
  dark:     '2C2C2C',
  gray:     '555555',
  lightGray:'888888',
  codeBg:   'F2F2F2',
  headerBg: 'E8E8E8',
  diagBox:  'ECECEC',
  diagHead: 'CCCCCC',
  accent:   '444444',
  border:   'AAAAAA',
  white:    'FFFFFF',
  tableAlt: 'F8F8F8',
};

// â”€â”€ Utility: borders â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const bd = (color = C.border) => ({
  top:    { style: BorderStyle.SINGLE, size: 4, color },
  bottom: { style: BorderStyle.SINGLE, size: 4, color },
  left:   { style: BorderStyle.SINGLE, size: 4, color },
  right:  { style: BorderStyle.SINGLE, size: 4, color },
});

const noBorder = () => ({
  top:    { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left:   { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right:  { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
});

const bottomBd = () => ({
  top:    { style: BorderStyle.NONE, size: 0 },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: C.border },
  left:   { style: BorderStyle.NONE, size: 0 },
  right:  { style: BorderStyle.NONE, size: 0 },
});

// â”€â”€ Text helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const sp = (before = 0, after = 0, line = 240) => ({
  before, after, line, lineRule: 'exact',
});

function body(text, opts = {}) {
  return new Paragraph({
    spacing: sp(0, 100, 240),
    children: [new TextRun({
      text,
      font: 'Arial',
      size: 24,
      color: C.black,
      ...opts,
    })],
    ...opts.paraOpts,
  });
}

function bodyPara(runs, paraOpts = {}) {
  return new Paragraph({
    spacing: sp(0, 100, 240),
    children: runs,
    ...paraOpts,
  });
}

function run(text, opts = {}) {
  return new TextRun({ text, font: 'Arial', size: 24, color: C.black, ...opts });
}

function bold(text, size = 24) {
  return new TextRun({ text, font: 'Arial', size, bold: true, color: C.black });
}

function italic(text) {
  return new TextRun({ text, font: 'Arial', size: 24, italics: true, color: C.gray });
}

function code(text) {
  return new TextRun({ text, font: 'Courier New', size: 20, color: '222222' });
}

function gap(before = 80) {
  return new Paragraph({ spacing: { before, after: 0 }, children: [new TextRun('')] });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

// â”€â”€ Section heading (H1) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: sp(360, 160, 240),
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: C.border } },
    children: [new TextRun({
      text, font: 'Arial', size: 32, bold: true, color: C.dark,
      allCaps: false,
    })],
  });
}

// â”€â”€ Sub heading (H2) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: sp(280, 120, 240),
    children: [new TextRun({
      text, font: 'Arial', size: 28, bold: true, color: C.dark,
    })],
  });
}

// â”€â”€ H3 â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function h3(text) {
  return new Paragraph({
    spacing: sp(200, 80, 240),
    children: [new TextRun({
      text, font: 'Arial', size: 24, bold: true, color: C.dark,
      underline: {},
    })],
  });
}

// â”€â”€ Label (caption) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function caption(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: sp(80, 160, 240),
    children: [italic(text)],
  });
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function svgBox(x, y, w, h, lines, fill = '#F3F4F6') {
  const lineHeight = 22;
  const textY = y + (h / 2) - ((lines.length - 1) * lineHeight) / 2;
  const tspans = lines
    .map((line, i) => `<tspan x="${x + w / 2}" y="${textY + i * lineHeight}">${escapeXml(line)}</tspan>`)
    .join('');
  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" ry="10" fill="${fill}" stroke="#6B7280" stroke-width="2"/>
    <text font-family="Arial" font-size="20" font-weight="700" fill="#1F2937" text-anchor="middle">${tspans}</text>
  `;
}

function svgArrow(x1, y1, x2, y2) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 14;
  const hx = x2 - Math.cos(angle) * 8;
  const hy = y2 - Math.sin(angle) * 8;
  const p1x = hx - headLen * Math.cos(angle - Math.PI / 7);
  const p1y = hy - headLen * Math.sin(angle - Math.PI / 7);
  const p2x = hx - headLen * Math.cos(angle + Math.PI / 7);
  const p2y = hy - headLen * Math.sin(angle + Math.PI / 7);
  return `
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#4B5563" stroke-width="3"/>
    <polygon points="${hx},${hy} ${p1x},${p1y} ${p2x},${p2y}" fill="#4B5563"/>
  `;
}

function diagramSvgParagraph(svg, width = 620, height = 180, alt = 'Diagram') {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1400 },
    background: 'white',
  });
  const pngData = resvg.render().asPng();

  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 220, line: 276, lineRule: 'auto' },
    children: [
      new ImageRun({
        type: 'png',
        data: pngData,
        transformation: { width, height },
        altText: { title: alt, description: alt, name: alt },
      }),
    ],
  });
}

function makeArchitectureSvg() {
  const boxes = [];
  const arrows = [];
  boxes.push(svgBox(40, 60, 400, 110, ['Kaggle CSV Dataset', '(Minerals_Database.csv)']));
  boxes.push(svgBox(500, 60, 400, 110, ['Python ETL Pipeline', 'import_data.py', 'enrich_data.py', 'estimate_ri.py'], '#E5E7EB'));
  boxes.push(svgBox(960, 60, 400, 110, ['Supabase PostgreSQL', '(Cloud DB)', '3,112 rows x 140 cols']));
  boxes.push(svgBox(610, 220, 180, 70, ['REST API'], '#DDE7F3'));
  boxes.push(svgBox(60, 330, 290, 95, ['MineralContext', '(Global Cache)']));
  boxes.push(svgBox(390, 330, 320, 95, ['useMineralSearch', '(Filter Engine)']));
  boxes.push(svgBox(750, 330, 260, 95, ['React UI', 'Components'], '#E5E7EB'));
  boxes.push(svgBox(1070, 330, 290, 95, ['Vercel CDN', '(Deployment)']));

  arrows.push(svgArrow(440, 115, 500, 115));
  arrows.push(svgArrow(900, 115, 960, 115));
  arrows.push(svgArrow(680, 170, 680, 220));
  arrows.push(svgArrow(680, 290, 680, 330));
  arrows.push(svgArrow(350, 377, 390, 377));
  arrows.push(svgArrow(710, 377, 750, 377));
  arrows.push(svgArrow(1010, 377, 1070, 377));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="460" viewBox="0 0 1400 460">
    <rect x="0" y="0" width="1400" height="460" fill="#FFFFFF"/>
    <text x="700" y="30" text-anchor="middle" font-family="Arial" font-size="34" font-weight="700" fill="#111827">System Architecture Diagram</text>
    ${boxes.join('')}
    ${arrows.join('')}
  </svg>`;
}

function makeEtlSvg() {
  const boxes = [];
  const arrows = [];
  boxes.push(svgBox(40, 90, 240, 110, ['Stage 1', 'Raw CSV', 'Ingestion']));
  boxes.push(svgBox(320, 90, 240, 110, ['Stage 2', 'Schema', 'Extension'], '#E5E7EB'));
  boxes.push(svgBox(600, 90, 240, 110, ['Stage 3', 'Wikidata', 'Enrichment']));
  boxes.push(svgBox(880, 90, 240, 110, ['Stage 4', 'RI', 'Estimation'], '#E5E7EB'));
  boxes.push(svgBox(1160, 90, 200, 110, ['Final', 'DB']));
  arrows.push(svgArrow(280, 145, 320, 145));
  arrows.push(svgArrow(560, 145, 600, 145));
  arrows.push(svgArrow(840, 145, 880, 145));
  arrows.push(svgArrow(1120, 145, 1160, 145));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="290" viewBox="0 0 1400 290">
    <rect x="0" y="0" width="1400" height="290" fill="#FFFFFF"/>
    <text x="700" y="42" text-anchor="middle" font-family="Arial" font-size="34" font-weight="700" fill="#111827">ETL Pipeline Flow</text>
    ${boxes.join('')}
    ${arrows.join('')}
  </svg>`;
}

function makeSearchSvg() {
  const boxes = [];
  const arrows = [];
  boxes.push(svgBox(40, 85, 290, 120, ['App Load', 'Supabase paginated', 'bulk fetch (3 x 1000 rows)']));
  boxes.push(svgBox(370, 85, 290, 120, ['MineralContext', 'Global Cache', '(allMinerals[])'], '#E5E7EB'));
  boxes.push(svgBox(700, 85, 320, 120, ['useMineralSearch', 'Debounce 300ms', 'filterMinerals()']));
  boxes.push(svgBox(1060, 85, 290, 120, ['UI Results', '(instant)'], '#E5E7EB'));
  arrows.push(svgArrow(330, 145, 370, 145));
  arrows.push(svgArrow(660, 145, 700, 145));
  arrows.push(svgArrow(1020, 145, 1060, 145));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="290" viewBox="0 0 1400 290">
    <rect x="0" y="0" width="1400" height="290" fill="#FFFFFF"/>
    <text x="700" y="42" text-anchor="middle" font-family="Arial" font-size="34" font-weight="700" fill="#111827">Search and Filter Data Flow</text>
    ${boxes.join('')}
    ${arrows.join('')}
  </svg>`;
}

function makeErSvg() {
  const boxes = [];
  const arrows = [];
  boxes.push(svgBox(40, 100, 300, 170, ['INDUSTRIES', 'PK id (UUID)', 'name (TEXT UNIQUE)']));
  boxes.push(svgBox(390, 70, 620, 230, ['MINERALS', 'PK id (UUID)', 'name (TEXT UNIQUE NOT NULL)', 'mohs_hardness, specific_gravity, refractive_index', 'molar_mass, molar_volume, dynamic_density', 'color, luster, transparency, aliases', '[H..Og] element columns, crystal_lattice (JSONB)'], '#E5E7EB'));
  boxes.push(svgBox(1060, 110, 300, 150, ['MINERAL_INDUSTRIES', 'FK mineral_id (UUID)', 'FK industry_id (UUID)', 'PK (mineral_id, industry_id)']));
  arrows.push(svgArrow(340, 185, 390, 185));
  arrows.push(svgArrow(1010, 185, 1060, 185));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="360" viewBox="0 0 1400 360">
    <rect x="0" y="0" width="1400" height="360" fill="#FFFFFF"/>
    <text x="700" y="40" text-anchor="middle" font-family="Arial" font-size="34" font-weight="700" fill="#111827">Entity-Relationship Diagram</text>
    <text x="365" y="172" text-anchor="middle" font-family="Arial" font-size="18" fill="#374151">M:N</text>
    <text x="1035" y="172" text-anchor="middle" font-family="Arial" font-size="18" fill="#374151">1:N</text>
    ${boxes.join('')}
    ${arrows.join('')}
  </svg>`;
}

function makeSchemaFlowSvg() {
  const boxes = [];
  const arrows = [];
  boxes.push(svgBox(60, 95, 260, 110, ['Raw CSV', '3,112 records']));
  boxes.push(svgBox(370, 95, 290, 110, ['Base Schema', 'schema.sql'], '#E5E7EB'));
  boxes.push(svgBox(710, 95, 300, 110, ['Schema Enrichment', 'add_columns.sql', '+118 element fields']));
  boxes.push(svgBox(1060, 95, 280, 110, ['Final Relational Schema', '140+ columns'], '#E5E7EB'));
  arrows.push(svgArrow(320, 150, 370, 150));
  arrows.push(svgArrow(660, 150, 710, 150));
  arrows.push(svgArrow(1010, 150, 1060, 150));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="290" viewBox="0 0 1400 290">
    <rect x="0" y="0" width="1400" height="290" fill="#FFFFFF"/>
    <text x="700" y="42" text-anchor="middle" font-family="Arial" font-size="34" font-weight="700" fill="#111827">Schema Evolution Flow</text>
    ${boxes.join('')}
    ${arrows.join('')}
  </svg>`;
}

// â”€â”€ Code block â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function codeBlock(lines) {
  const cells = lines.map(line =>
    new TableRow({
      children: [new TableCell({
        borders: noBorder(),
        shading: { fill: C.codeBg, type: ShadingType.CLEAR },
        margins: { top: 40, bottom: 40, left: 200, right: 200 },
        width: { size: 9360, type: WidthType.DXA },
        children: [new Paragraph({
          spacing: { before: 0, after: 0, line: 220, lineRule: 'exact' },
          children: [code(line)],
        })],
      })],
    })
  );

  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [9360],
    borders: {
      top:    { style: BorderStyle.SINGLE, size: 4, color: C.border },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: C.border },
      left:   { style: BorderStyle.SINGLE, size: 4, color: C.border },
      right:  { style: BorderStyle.SINGLE, size: 4, color: C.border },
      insideH:{ style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideV:{ style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: cells,
  });
}

// â”€â”€ Bullet item â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function bullet(text, bold_ = false) {
  return new Paragraph({
    numbering: { reference: 'bullets', level: 0 },
    spacing: sp(0, 60, 240),
    children: [new TextRun({ text, font: 'Arial', size: 24, bold: bold_, color: C.black })],
  });
}

function numbered(text) {
  return new Paragraph({
    numbering: { reference: 'numbers', level: 0 },
    spacing: sp(0, 60, 240),
    children: [run(text)],
  });
}

// â”€â”€ Screenshot placeholder â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function screenshotPlaceholder(label, heightCm = 8) {
  // 1 cm â‰ˆ 567 DXA
  const heightDxa = Math.round(heightCm * 567);
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [9360],
    rows: [new TableRow({
      height: { value: heightDxa, rule: 'exact' },
      children: [new TableCell({
        borders: bd(C.border),
        shading: { fill: 'F0F0F0', type: ShadingType.CLEAR },
        verticalAlign: VerticalAlign.CENTER,
        width: { size: 9360, type: WidthType.DXA },
        margins: { top: 160, bottom: 160, left: 200, right: 200 },
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: `[ Screenshot Placeholder ]`, font: 'Arial', size: 24, bold: true, color: C.lightGray }),
            new TextRun({ text: `\n${label}`, font: 'Arial', size: 20, color: C.lightGray, break: 1 }),
          ],
        })],
      })],
    })],
  });
}

// â”€â”€ Simple two-column info table â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function infoTable(rows) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [3000, 6360],
    rows: rows.map(([k, v], i) => new TableRow({
      children: [
        new TableCell({
          borders: bd(),
          shading: { fill: i % 2 === 0 ? C.headerBg : C.tableAlt, type: ShadingType.CLEAR },
          width: { size: 3000, type: WidthType.DXA },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [bold(k)] })],
        }),
        new TableCell({
          borders: bd(),
          shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR },
          width: { size: 6360, type: WidthType.DXA },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ children: [run(v)] })],
        }),
      ],
    })),
  });
}

// â”€â”€ Diagram box helper â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function diagCell(text, w, fill = C.diagBox, textBold = false) {
  const lines = String(text).split('\n');
  const runs = [];
  lines.forEach((line, idx) => {
    runs.push(new TextRun({
      text: line,
      font: 'Arial',
      size: idx === 0 ? 21 : 19,
      bold: idx === 0 ? true : textBold,
      color: C.dark,
    }));
    if (idx < lines.length - 1) {
      runs.push(new TextRun({ text: '', break: 1 }));
    }
  });

  return new TableCell({
    borders: bd(C.dark),
    shading: { fill, type: ShadingType.CLEAR },
    verticalAlign: VerticalAlign.CENTER,
    width: { size: w, type: WidthType.DXA },
    margins: { top: 120, bottom: 120, left: 120, right: 120 },
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 0, line: 260, lineRule: 'exact' },
      children: runs,
    })],
  });
}

function arrowCell(w = 500) {
  return new TableCell({
    borders: noBorder(),
    verticalAlign: VerticalAlign.CENTER,
    width: { size: w, type: WidthType.DXA },
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: '->', font: 'Arial', size: 28, bold: true, color: C.accent })],
    })],
  });
}

function downArrowRow(colW) {
  return new TableRow({
    children: [new TableCell({
      borders: noBorder(),
      width: { size: colW, type: WidthType.DXA },
      children: [new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: '\u2193', font: 'Arial', size: 24, bold: true, color: C.gray })],
      })],
    })],
  });
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// SECTION CONTENT
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

// â”€â”€ Page 1: Abstract â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const abstractContent = [
  h1('Abstract'),
  body('This report documents the design, implementation, and evaluation of The Mineral Database - a full-stack web application built as a Database Management Systems (DBMS) project. The system provides an interactive, feature-rich interface to query, visualize, and analyze over 3,100 distinct minerals, gemstones, and crystalline elements drawn from a comprehensive Kaggle dataset. The application integrates a cloud-hosted PostgreSQL database (Supabase), a Next.js 14 frontend with React 18, server-side and client-side filtering, real-time search, interactive 3D crystal visualizations, side-by-side comparative analysis, and a virtualized dataset preview modal.'),
  gap(120),
  body('The backend pipeline encompasses multi-stage Extract-Transform-Load (ETL) processes, Wikidata enrichment via SPARQL queries, Gladstone-Dale based refractive index estimation for missing optical data, and market price heuristics. The final database schema covers 140+ columns including element composition (full periodic table), optical properties, polyatomic ion content, and economic valuation fields. The frontend delivers a high-performance, pixel-perfect UI with glassmorphism aesthetics, GSAP hero animations, and WebGL-powered 3D crystal lattice rendering.'),
  gap(80),
  body('Keywords: DBMS, PostgreSQL, Supabase, Next.js, ETL, mineralogy, WebGL, React, full-stack.', { italics: true }),
];

// â”€â”€ Page 2: Introduction â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const introContent = [
  h1('1. Introduction'),
  h2('1.1 Background & Motivation'),
  body('Mineralogy - the scientific study of minerals, their chemistry, crystal structure, and physical properties - underpins fields ranging from geology and materials science to gemology and industrial manufacturing. Despite the richness of mineralogical data in academic literature, publicly accessible interactive databases remain sparse, often presenting raw tabular data without search, filter, or visualization capabilities suited to non-expert users.'),
  gap(80),
  body('This project addresses that gap by building a production-quality, full-stack mineralogy database application. It transforms a comprehensive CSV dataset sourced from Kaggle (originally compiled from academic mineralogy references) into a structured, queryable, enriched PostgreSQL database, and exposes that database through a modern React frontend with advanced UX features including real-time search, multi-parameter filtering, 3D crystal rendering, and side-by-side mineral comparison.'),

  h2('1.2 Problem Statement'),
  body('Existing mineralogy resources suffer from several limitations:'),
  bullet('Static datasets with no interactive querying or filtering capability'),
  bullet('No visual representations of crystallographic structure or optical behavior'),
  bullet('Missing or inconsistent data (optical indices, element composition) with no imputation strategy'),
  bullet('No mechanism to compare multiple minerals side-by-side on scientific parameters'),
  bullet('No market pricing intelligence for gemstone varieties'),
  gap(80),
  body('This project resolves each of these by combining robust database engineering with a carefully engineered UI and data enrichment pipeline.'),

  h2('1.3 Scope'),
  body('The application covers:'),
  bullet('3,112 mineral records with up to 140 attributes each'),
  bullet('Full periodic table element composition (% by weight) for each mineral'),
  bullet('Multi-dimensional filter engine (hardness, density, refractive index, molar mass, crystal system, element composition)'),
  bullet('Interactive 3D WebGL crystal lattice viewer mapped to seven crystal systems'),
  bullet('Comparative engine with virtualized column rendering for up to unlimited minerals'),
  bullet('Market valuation for 15+ gemstone varieties in INR'),
  bullet('Dataset preview modal with CSV export capability'),
];

// â”€â”€ Page 3: Objectives & Team â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const objectivesContent = [
  h1('2. Objectives'),
  body('The primary objectives of this project are:'),
  gap(40),
  numbered('Design and implement a normalized relational database schema capable of representing over 140 physical, chemical, and optical attributes per mineral record.'),
  numbered('Build a robust ETL pipeline to ingest, clean, enrich, and store 3,112 mineral records from a raw CSV source into a cloud-hosted PostgreSQL instance.'),
  numbered('Implement a high-performance client-side search and filter engine supporting multi-dimensional queries across numerical ranges, categorical fields, and chemical element presence.'),
  numbered('Create an interactive frontend with real-time search, advanced filter panels, and mineral detail modals.'),
  numbered('Develop an interactive 3D WebGL crystal structure viewer that dynamically adapts geometry and material properties based on crystal system and optical data.'),
  numbered('Build a comparative analysis engine enabling side-by-side evaluation of multiple minerals across all tracked properties.'),
  numbered('Achieve production-level deployment with sub-500ms search response times through client-side caching and indexing strategies.'),
  gap(120),

  h1('3. Team Contributions'),
  gap(40),
  new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [2400, 2000, 4960],
    rows: [
      new TableRow({
        children: [
          new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 2400, type: WidthType.DXA }, margins: { top: 100, bottom: 100, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Member')] })] }),
          new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 2000, type: WidthType.DXA }, margins: { top: 100, bottom: 100, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Roll Number')] })] }),
          new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 4960, type: WidthType.DXA }, margins: { top: 100, bottom: 100, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Primary Responsibilities')] })] }),
        ],
      }),
      ...[
        ['Akshat Srivastava', 'RA2411003030069', 'System architecture, UX design, client-side search engine logic, performance optimization, Vercel deployment'],
        ['Atharva Kumar',     'RA2411003030079', 'Database architecture, schema design, ETL pipeline (import, enrich, estimate RI), SQL query logic, Supabase setup'],
        ['Abhinav Rana',      'RA2411003030062', 'Frontend UI implementation, 3D crystal visualization (Three.js/R3F), component wiring, dataset modal, compare section'],
      ].map(([name, roll, resp], i) =>
        new TableRow({
          children: [
            new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 2400, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold(name, 22)] })] }),
            new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 2000, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [run(roll)] })] }),
            new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 4960, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [run(resp)] })] }),
          ],
        })
      ),
    ],
  }),
  gap(100),
  infoTable([
    ['Class',       'CSE Core B - 2nd Year, 4th Semester'],
    ['Course',      'Database Management Systems'],
    ['GitHub',      'https://github.com/Akshat1828/Mineral-Ore-Identification-DBMS.git'],
    ['Live Demo',   'https://stegnographer-project.vercel.app/'],
    ['Data Source', 'Kaggle - Comprehensive Database of Minerals (vinven7)'],
  ]),
];

// â”€â”€ Page 4: System Architecture â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const archContent = [
  h1('4. System Architecture'),
  h2('4.1 High-Level Overview'),
  body('The application follows a three-tier client-server architecture with an additional offline-enrichment tier for data pipeline operations. The three primary tiers are: (1) the Data Tier - a cloud-hosted PostgreSQL database managed via Supabase; (2) the Application/API Tier - Supabase PostgREST auto-generated REST API; and (3) the Presentation Tier - a Next.js 14 frontend application deployed on Vercel.'),
  gap(80),
  diagramSvgParagraph(makeArchitectureSvg(), 620, 204, 'System Architecture Diagram'),
  caption('Figure 4.1: High-level three-tier system architecture'),
  gap(100),

  h2('4.2 Technology Stack'),
  new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [2400, 2400, 4560],
    rows: [
      new TableRow({ children: [
        new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 2400, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Layer')] })] }),
        new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 2400, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Technology')] })] }),
        new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 4560, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Purpose')] })] }),
      ]}),
      ...[
        ['Database',       'PostgreSQL / Supabase',         'Relational cloud DB, auto REST API, row-level security'],
        ['Backend API',    'Supabase PostgREST',             'Auto-generated REST endpoints, pagination, filtering'],
        ['Frontend',       'Next.js 14 + React 18',         'App Router, SSR/CSR hybrid, component architecture'],
        ['Styling',        'Tailwind CSS v4',               'Utility-first CSS, glassmorphism UI system'],
        ['3D Rendering',   'React Three Fiber + Three.js',  'WebGL crystal geometry, PBR materials, orbital controls'],
        ['Animations',     'GSAP (GreenSock)',               'Hero section entrance animations, timeline control'],
        ['ETL Scripts',    'Python + pandas + supabase-py', 'CSV ingestion, data enrichment, Supabase upsertion'],
        ['Wikidata',       'SPARQL endpoint',               'Mineral color, luster, transparency, image enrichment'],
        ['Deployment',     'Vercel',                        'Automatic CI/CD, global CDN edge network'],
        ['Data Source',    'Kaggle Dataset',                '3,112 mineral records, 140 columns raw CSV'],
      ].map(([l, t, p], i) =>
        new TableRow({ children: [
          new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 2400, type: WidthType.DXA }, margins: { top: 70, bottom: 70, left: 120, right: 120 }, children: [new Paragraph({ children: [bold(l, 22)] })] }),
          new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 2400, type: WidthType.DXA }, margins: { top: 70, bottom: 70, left: 120, right: 120 }, children: [new Paragraph({ children: [run(t)] })] }),
          new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 4560, type: WidthType.DXA }, margins: { top: 70, bottom: 70, left: 120, right: 120 }, children: [new Paragraph({ children: [run(p)] })] }),
        ]})
      ),
    ],
  }),
];

// â”€â”€ Page 5-6: Database Design â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const dbContent = [
  h1('5. Database Design'),
  h2('5.1 Entity-Relationship (ER) Diagram'),
  body('The database schema is built around a central minerals entity with optional many-to-many relationships to industries. The primary entity captures all physical, chemical, and optical attributes, while supporting junction tables handle normalized categorical associations.'),
  gap(80),
  diagramSvgParagraph(makeErSvg(), 620, 159, 'Entity Relationship Diagram'),
  caption('Figure 5.1: Entity-Relationship Diagram - Minerals Database'),
  h2('5.2 Relational Schema Evolution Diagram'),
  body('The schema evolved from a compact base model into a broad analytical schema with 140+ attributes through scripted migrations and enrichment passes.'),
  diagramSvgParagraph(makeSchemaFlowSvg(), 620, 128, 'Relational Schema Evolution Diagram'),
  caption('Figure 5.2: Relational schema evolution flow'),
  gap(100),

  h2('5.3 Schema Design Details'),
  body('The schema was engineered with the following considerations:'),
  gap(40),
  h3('Primary Key Strategy'),
  body('All entities use UUID primary keys generated via the uuid-ossp PostgreSQL extension. This ensures globally unique identifiers suitable for distributed systems and prevents sequential ID enumeration.'),
  gap(40),
  codeBlock([
    'CREATE EXTENSION IF NOT EXISTS "uuid-ossp";',
    '',
    'CREATE TABLE IF NOT EXISTS minerals (',
    '    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),',
    '    name TEXT UNIQUE NOT NULL,',
    '    crystal_structure TEXT,',
    '    mohs_hardness NUMERIC(5, 3),',
    '    specific_gravity NUMERIC(8, 3),',
    '    refractive_index TEXT,  -- stored as TEXT (may be range e.g. "1.544-1.553")',
    '    molar_mass NUMERIC(10, 3),',
    '    molar_volume NUMERIC(10, 3),',
    '    calculated_density NUMERIC(8, 3),',
    '    dynamic_density NUMERIC(8, 3) GENERATED ALWAYS AS (',
    '        CASE WHEN molar_volume IS NOT NULL AND molar_volume != 0',
    '             THEN ROUND((molar_mass / molar_volume), 3)',
    '             ELSE NULL END',
    '    ) STORED,',
    '    crystal_lattice JSONB',
    ');',
  ]),
  gap(80),
  h3('Generated Column'),
  body('The dynamic_density column is a GENERATED ALWAYS AS STORED column that automatically computes density from molar_mass and molar_volume. This eliminates redundant application logic and ensures consistency across all read paths without additional query complexity.'),
  gap(40),
  h3('Element Composition Storage'),
  body('A deliberate design decision was made to store element composition as individual NUMERIC(10,6) columns (one per element across the full 118-element periodic table) rather than a JSONB document or a separate composition table. This decision trades storage width for query simplicity, enabling efficient server-side and client-side range filters on individual element presence without JSON unpacking or JOIN operations.'),
  gap(80),

  h2('5.4 Indexing Strategy'),
  body('Three targeted B-tree indexes were created on the most frequently queried numerical columns to support fast range scans:'),
  gap(40),
  codeBlock([
    '-- Fast text search on mineral name',
    'CREATE INDEX idx_minerals_name ON minerals (name);',
    '',
    '-- Fast range filter on physical properties',
    'CREATE INDEX idx_minerals_hardness ON minerals (mohs_hardness);',
    'CREATE INDEX idx_minerals_density  ON minerals (calculated_density);',
  ]),
  gap(80),
  body('These indexes reduce full-table scans during searches from O(n) to O(log n) for indexed columns, supporting the application\'s target of sub-500ms initial data fetch from the cloud database.'),

  h2('5.5 Normalization'),
  body('The schema achieves Third Normal Form (3NF) for the core entity. The minerals table contains atomic attributes with no partial or transitive dependencies. Categorical relationships (industries) are normalized into separate tables with junction tables for M:N relationships. The deliberate denormalization of element columns into the minerals table is justified by the read-heavy query pattern and the need for multi-element compound filter queries.'),
];

// â”€â”€ Page 7-8: ETL Pipeline â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const etlContent = [
  h1('6. Data Pipeline (ETL)'),
  h2('6.1 Overview'),
  body('The data pipeline transforms raw CSV mineralogical data through four sequential stages: (1) Initial Import, (2) Schema Extension, (3) Wikidata Enrichment, and (4) Refractive Index Estimation. Each stage is implemented as an independent Python script, making the pipeline modular and re-runnable.'),
  gap(80),

  diagramSvgParagraph(makeEtlSvg(), 620, 128, 'ETL Pipeline Flow'),
  caption('Figure 6.1: Four-stage ETL data pipeline'),
  gap(100),

  h2('6.2 Stage 1 - Raw CSV Ingestion (import_data.py)'),
  body('The initial import reads the 3,112-row Minerals_Database.csv using pandas, applies type-safe cleaning functions, and performs bulk upsert operations to Supabase in 500-row chunks. Key design decisions:'),
  bullet('clean_float() converts pandas NaN values and zero floats to None (Python), mapping to PostgreSQL NULL'),
  bullet('Chunked upsert (500 rows per batch) prevents timeout errors on large uploads'),
  bullet('name column acts as the natural unique key for upsert conflict resolution'),
  gap(40),
  codeBlock([
    'def clean_float(val):',
    '    if pd.isna(val): return None',
    '    f_val = float(val)',
    '    if f_val == 0.0 or math.isnan(f_val): return None',
    '    return round(f_val, 3)',
    '',
    '# Chunked bulk upsert to avoid timeout',
    'chunk_size = 500',
    'for i in range(0, len(batch), chunk_size):',
    '    chunk = batch[i:i + chunk_size]',
    '    supabase.table("minerals").upsert(chunk).execute()',
  ]),

  h2('6.3 Stage 2 - Schema Extension (import_missing_columns.py + add_columns.sql)'),
  body('The base schema only includes 8 columns. The import_missing_columns.py script auto-generates ALTER TABLE SQL to add all remaining CSV columns (element percentages, optical properties, polyatomic ion flags). The script introspects the CSV column list, maps names to safe snake_case PostgreSQL identifiers, and assigns NUMERIC(10,6) type for element columns and TEXT for categorical columns.'),
  gap(40),
  codeBlock([
    '-- Auto-generated schema extension (excerpt)',
    'ALTER TABLE minerals ADD COLUMN IF NOT EXISTS hydrogen   NUMERIC(10,6);',
    'ALTER TABLE minerals ADD COLUMN IF NOT EXISTS oxygen     NUMERIC(10,6);',
    'ALTER TABLE minerals ADD COLUMN IF NOT EXISTS silicon    NUMERIC(10,6);',
    'ALTER TABLE minerals ADD COLUMN IF NOT EXISTS iron       NUMERIC(10,6);',
    '-- ... 114 more element columns ...',
    'ALTER TABLE minerals ADD COLUMN IF NOT EXISTS diaphaneity TEXT;',
    'ALTER TABLE minerals ADD COLUMN IF NOT EXISTS optical     TEXT;',
    'ALTER TABLE minerals ADD COLUMN IF NOT EXISTS carbonate   TEXT;',
  ]),

  h2('6.4 Stage 3 - Wikidata Enrichment (enrich_data.py)'),
  body('A SPARQL query fetches mineral visual and physical properties from the Wikidata knowledge graph for all known mineralogy entries. Properties enriched include: color, luster, streak, transparency/diaphaneity, aliases (common names), and image URL. The query uses federated GROUP_CONCAT aggregations to collect multiple values per mineral:'),
  gap(40),
  codeBlock([
    'SELECT xmineralLabel',
    '       (GROUP_CONCAT(DISTINCT xcolorLabel;     separator=", ") AS xcolors)',
    '       (GROUP_CONCAT(DISTINCT xlusterLabel;    separator=", ") AS xlusters)',
    '       (GROUP_CONCAT(DISTINCT xstreakLabel;    separator=", ") AS xstreaks)',
    '       (GROUP_CONCAT(DISTINCT xdiaphaneityLabel; separator=", ") AS xdiaphaneities)',
    '       (SAMPLE(ximage) AS ximageUrl)',
    'WHERE {',
    '  xmineral wdt:P31/wdt:P279* wd:Q7946.',
    '  OPTIONAL { xmineral wdt:P462 xcolor. xcolor rdfs:label xcolorLabel. FILTER(LANG(xcolorLabel)="en") }',
    '  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }',
    '}',
    'GROUP BY xmineralLabel',
  ]),
  gap(60),
  body('For minerals not matched by Wikidata, heuristic name-based color and transparency inference is applied. The enrichment script also computes price_live_inr for 15 well-known gemstone varieties (Diamond, Ruby, Emerald, Sapphire, etc.) and derives estimated market values for all others using a scientific heuristic based on refractive index and Mohs hardness.'),

  h2('6.5 Stage 4 - Gladstone-Dale RI Estimation (estimate_ri.py)'),
  body('Approximately 40% of minerals in the dataset lack empirical refractive index (RI) data. The Gladstone-Dale relation provides a physics-based estimation method:'),
  gap(40),
  new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [9360],
    rows: [new TableRow({ children: [new TableCell({ borders: bd(), shading: { fill: C.codeBg, type: ShadingType.CLEAR }, width: { size: 9360, type: WidthType.DXA }, margins: { top: 120, bottom: 120, left: 200, right: 200 }, children: [
      new Paragraph({ alignment: AlignmentType.CENTER, children: [
        new TextRun({ text: 'n  =  1  +  k \u00D7 \u03C1', font: 'Arial', size: 28, bold: true, color: C.dark }),
      ]}),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 0 }, children: [
        new TextRun({ text: 'where  n = refractive index,  \u03C1 = density (g/cm\u00B3),  k = specific refractivity', font: 'Arial', size: 20, italics: true, color: C.gray }),
      ]}),
    ]})]})]
  }),
  gap(80),
  body('Empirical Gladstone-Dale k constants are applied per oxide component (k = 0.208 for SiO\u2082, 0.226 for CaO, etc.) using element composition data. A weighted mean k is computed from known element percentages, and the resulting estimated RI is stored with a ri_is_estimated flag. Accuracy is +/-0.003 to +/-0.005 for most silicate minerals.'),
];

// â”€â”€ Page 9-10: Search Engine â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const searchContent = [
  h1('7. Search & Filter Engine'),
  h2('7.1 Architecture'),
  body('The search and filter engine operates entirely client-side after an initial paginated bulk fetch of the complete dataset into the React context (MineralProvider). This eliminates per-keystroke network round-trips and enables instant filter feedback with debounce-controlled re-evaluation.'),
  gap(40),

  diagramSvgParagraph(makeSearchSvg(), 620, 128, 'Search and Filter Data Flow'),
  caption('Figure 7.1: Client-side search and filter data flow'),
  gap(100),

  h2('7.2 Filter Dimensions'),
  body('The filterMinerals() function supports the following filter dimensions simultaneously:'),
  gap(40),
  new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [2800, 6560],
    rows: [
      new TableRow({ children: [
        new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 2800, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Filter Dimension')] })] }),
        new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 6560, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Description')] })] }),
      ]}),
      ...[
        ['Text Search',       'Fuzzy match on name, general_name (Ruby/Emerald etc.), aliases, and crystal system name (e.g. "hexa" matches all hexagonal minerals)'],
        ['Mohs Hardness',     'Bi-directional range slider (0-10, step 0.5); filters on mohs_hardness column'],
        ['Density',           'Range filter using specific_gravity with fallback to calculated_density / 1000'],
        ['Refractive Index',  'Range filter across empirical refractive_index with fallback to estimated_refractive_index'],
        ['Molar Mass',        'Numerical range (0-2000 g/mol) on molar_mass column'],
        ['Molar Volume',      'Numerical range (0-1 L/mol) on molar_volume column'],
        ['Specific Gravity',  'Independent range slider distinct from density filter'],
        ['Crystal System',    'Enum filter mapping system name to numeric code (1=Triclinic ... 7=Cubic)'],
        ['Element Presence',  'Multi-select; each selected element must have column value > 0 (AND logic)'],
        ['High Quality',      'Boolean flag requiring mohs_hardness, refractive_index, and valid density simultaneously'],
        ['Include Nulls',     'Toggle to include records with missing values for range-filtered properties'],
      ].map(([k, v], i) =>
        new TableRow({ children: [
          new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 2800, type: WidthType.DXA }, margins: { top: 70, bottom: 70, left: 120, right: 120 }, children: [new Paragraph({ children: [bold(k, 22)] })] }),
          new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 6560, type: WidthType.DXA }, margins: { top: 70, bottom: 70, left: 120, right: 120 }, children: [new Paragraph({ children: [run(v)] })] }),
        ]})
      ),
    ],
  }),
  gap(100),

  h2('7.3 Exact Match Prioritization'),
  body('When a user types a search term, the engine first identifies an exact match (case-insensitive on name or general_name) and prepends it to the filtered result list. This ensures that searching "Diamond" always shows the Diamond record first regardless of alphabetical ordering:'),
  gap(40),
  codeBlock([
    '// Exact match detection and prepend',
    'const exact = allMinerals.find(m =>',
    '  m.name.toLowerCase() === lowerSearch ||',
    '  (m.general_name && m.general_name.toLowerCase().includes(lowerSearch))',
    ');',
    '',
    '// Prepend exact match, deduplicate rest',
    'const finalResults = exactMatch',
    '  x [exactMatch, ...filtered.filter(m => m.id !== exactMatch.id)]',
    '  : filtered;',
  ]),
  gap(80),

  h2('7.4 Crystal System Code Mapping'),
  body('The dataset stores crystal system as a numeric code (0-8). The search engine supports natural language queries (e.g., "hexa" matching all hexagonal minerals) through a prefix-match lookup table:'),
  gap(40),
  codeBlock([
    'const CRYSTAL_SYSTEM_NAMES = {',
    "  'triclinic': '1',  'monoclinic': '2',  'orthorhombic': '3',",
    "  'tetragonal': '4', 'hexagonal':  '5',  'trigonal':     '6',",
    "  'cubic':      '7', 'amorphous':  '8',  'unknown':      '0',",
    '};',
    '',
    '// Prefix match: "hexa" -> matches "hexagonal" -> code "5"',
    'const matchedCodes = lowerSearch.length >= 3',
    '  ? Object.entries(CRYSTAL_SYSTEM_NAMES)',
    '      .filter(([name]) => name.startsWith(lowerSearch))',
    '      .map(([, code]) => code)',
    '  : [];',
  ]),
];

// â”€â”€ Page 11-12: Frontend â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const frontendContent = [
  h1('8. Frontend Architecture'),
  h2('8.1 Next.js App Router Structure'),
  body('The frontend follows the Next.js 14 App Router convention with a src/ directory layout. Client components are co-located with their hooks and context providers. The global MineralProvider wraps the entire application to provide a shared dataset cache accessible to all nested components without prop-drilling.'),
  gap(40),
  codeBlock([
    'src/',
    '+-- app/',
    '|   +-- layout.tsx          # Root layout + MineralProvider wrapper',
    '|   +-- page.tsx            # Main search page (hero, results, 3D viewer)',
    '|   +-- globals.css         # Tailwind + CSS custom properties',
    '|   \-- dataset/page.tsx    # Full raw dataset table view',
    '+-- components/',
    '|   +-- MineralCard.tsx     # Search result card (memo-optimized)',
    '|   +-- MineralModal.tsx    # Full mineral profile modal',
    '|   +-- CrystalViewer.tsx   # WebGL 3D crystal renderer',
    '|   +-- CompareSection.tsx  # Side-by-side comparison engine',
    '|   +-- DatasetPreviewModal.tsx  # Virtualized dataset table',
    '|   +-- FilterDropdown.tsx  # Portal-based custom dropdown',
    '|   \-- StyledRange.tsx     # Custom range slider',
    '+-- context/MineralContext.tsx   # Global dataset cache provider',
    '+-- hooks/',
    '|   +-- useMineralSearch.ts # Filter engine + debounce integration',
    '|   \-- useDebounce.ts      # Generic 300ms debounce hook',
    '+-- lib/supabase.ts         # Supabase client initialization',
    '\-- types/mineral.ts        # Full TypeScript Mineral interface (140+ fields)',
  ]),
  gap(80),

  h2('8.2 Global Dataset Cache'),
  body('The MineralContext fetches the entire dataset once on application load via three sequential paginated Supabase requests (1000 rows per page). This data is stored in React state and shared application-wide, enabling all subsequent search and filter operations to run in-memory without additional network requests:'),
  gap(40),
  codeBlock([
    '// MineralContext.tsx - paginated bulk fetch',
    'let from = 0, to = 999, hasMore = true;',
    'while (hasMore) {',
    '  const { data } = await supabase',
    '    .from("minerals")',
    '    .select("*")',
    '    .range(from, to)',
    '    .order("name", { ascending: true });',
    '  if (datax.length > 0) {',
    '    allData = [...allData, ...data];',
    '    from += 1000; to += 1000;',
    '  } else { hasMore = false; }',
    '}',
  ]),
  gap(80),

  h2('8.3 Component Architecture'),
  body('All frequently re-rendered components (MineralCard, DatasetPreviewModal rows) are wrapped with React.memo() to prevent unnecessary re-renders during filter interactions. The MemoizedRow component in the dataset modal specifically prevents 2000+ <td> DOM nodes from re-rendering when the compare list state changes:'),
  gap(40),
  codeBlock([
    '// Memoized to prevent unnecessary re-renders during compare state changes',
    'const MemoizedRow = memo(function MemoizedRow({',
    '  mineral, index, columns, isInCompare, onToggleCompare',
    '}) {',
    '  return (',
    '    <tr className="hover:bg-white/[0.04] transition-colors group">',
    '      <td>{index + 1}</td>',
    '      {/* ... column cells ... */}',
    '    </tr>',
    '  );',
    '});',
  ]),
  gap(80),

  h2('8.4 UI Design System'),
  body('The UI is built on a custom glassmorphism design system defined via CSS custom properties and Tailwind CSS v4. Key design elements include:'),
  bullet('Glass panels: backdrop-filter: blur(12px) with rgba(255,255,255,0.05) background'),
  bullet('Gradient backgrounds: fixed radial-gradient overlays in purple and cyan for depth'),
  bullet('Custom range sliders with dynamic linear-gradient fill tracking slider thumb position'),
  bullet('Portal-based dropdown menus that calculate position before paint to prevent layout flash'),
  bullet('Progressive loading with skeleton loaders and animated spinners'),
  gap(40),
  codeBlock([
    '/* globals.css - glass panel utility class */',
    '.glass-panel {',
    '  background: rgba(255, 255, 255, 0.05);',
    '  backdrop-filter: blur(12px);',
    '  -webkit-backdrop-filter: blur(12px);',
    '  border: 1px solid rgba(255, 255, 255, 0.1);',
    '  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);',
    '}',
  ]),
];

// â”€â”€ Page 13: 3D Visualization â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const crystalContent = [
  h1('9. 3D Crystal Visualization'),
  h2('9.1 Crystallographic Geometry Mapping'),
  body('The CrystalViewer component renders physics-based 3D crystal specimens using React Three Fiber (a React renderer for Three.js). Seven crystal systems recognized in mineralogy are each mapped to a corresponding Three.js geometry with appropriate scaling to simulate the natural crystal habit:'),
  gap(40),
  new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [1600, 1600, 2200, 3960],
    rows: [
      new TableRow({ children: [
        new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 1600, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Crystal System')] })] }),
        new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 1600, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Code')] })] }),
        new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 2200, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Three.js Geometry')] })] }),
        new TableCell({ borders: bd(), shading: { fill: C.headerBg, type: ShadingType.CLEAR }, width: { size: 3960, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('Crystal Habit / Example')] })] }),
      ]}),
      ...[
        ['Triclinic',     '1', 'IcosahedronGeometry (scale 0.8x1.3x1.0)', 'Asymmetric prism - Feldspar, Albite'],
        ['Monoclinic',    '2', 'DodecahedronGeometry (scale 0.7x1.5x0.9)', 'Oblique prism - Gypsum, Malachite'],
        ['Orthorhombic',  '3', 'OctahedronGeometry (scale 1.0x1.5x0.7)', 'Dipyramidal - Topaz, Sulfur'],
        ['Tetragonal',    '4', 'OctahedronGeometry (scale 1.0x1.8x1.0)', 'Tall bipyramid - Zircon, Rutile'],
        ['Hexagonal',     '5', 'CylinderGeometry (6 sides, h=2.4)', 'Hexagonal prism - Quartz, Beryl'],
        ['Trigonal',      '6', 'OctahedronGeometry (scale 1.0x1.2x0.85)', 'Rhombohedron - Calcite, Tourmaline'],
        ['Cubic',         '7', 'OctahedronGeometry (radius=1.5)', 'Octahedron - Diamond, Garnet, Spinel'],
        ['Amorphous',     '8', 'IcosahedronGeometry (subdivisions=2)', 'Smooth blob - Obsidian, Opal'],
      ].map(([sys, code, geo, habit], i) =>
        new TableRow({ children: [
          new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 1600, type: WidthType.DXA }, margins: { top: 60, bottom: 60, left: 120, right: 120 }, children: [new Paragraph({ children: [bold(sys, 22)] })] }),
          new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 1600, type: WidthType.DXA }, margins: { top: 60, bottom: 60, left: 120, right: 120 }, children: [new Paragraph({ children: [run(code)] })] }),
          new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 2200, type: WidthType.DXA }, margins: { top: 60, bottom: 60, left: 120, right: 120 }, children: [new Paragraph({ children: [new TextRun({ text: geo, font: 'Courier New', size: 18 })] })] }),
          new TableCell({ borders: bd(), shading: { fill: i % 2 === 0 ? C.white : C.tableAlt, type: ShadingType.CLEAR }, width: { size: 3960, type: WidthType.DXA }, margins: { top: 60, bottom: 60, left: 120, right: 120 }, children: [new Paragraph({ children: [run(habit)] })] }),
        ]})
      ),
    ],
  }),
  gap(80),

  h2('9.2 Physically Based Rendering'),
  body('Each crystal specimen is rendered using Three.js MeshPhysicalMaterial - the highest-fidelity PBR (Physically Based Rendering) material in Three.js. Material parameters are dynamically derived from the selected mineral\'s database properties:'),
  bullet('color: mapped from mineral name heuristics (Ruby -> #ef4444, Sapphire -> #3b82f6, etc.)'),
  bullet('ior (Index of Refraction): parsed directly from the mineral\'s refractive_index field'),
  bullet('transmission: set to 1.0 for colorless/transparent minerals (quartz, halite, moissanite)'),
  bullet('roughness: 0.0 for colorless minerals, 0.05-0.1 for colored gemstones'),
  bullet('clearcoat: 1.0 for maximum surface gloss on transparent specimens'),
  gap(40),
  codeBlock([
    '<meshPhysicalMaterial',
    '  color={color}',
    '  metalness={0.0}',
    '  roughness={isColorless x 0.0 : roughness}',
    '  transmission={isColorless x 1.0 : transmission}',
    '  thickness={thickness}',
    '  ior={ior}               // Set from mineral.refractive_index',
    '  envMapIntensity={2.0}',
    '  clearcoat={isColorless x 1.0 : 0.5}',
    '  attenuationColor={color}',
    '  flatShading={true}      // Faceted look for crystal faces',
    '  side={THREE.DoubleSide}',
    '/>',
  ]),
  gap(80),

  h2('9.3 Animation'),
  body('The crystal specimen undergoes continuous dual-axis rotation (Y-axis at 0.2 rad/s, X-axis at 0.05 rad/s) via the useFrame() hook, combined with a Float component providing gentle breathing animation (floatIntensity=2, rotationIntensity=0.8). OrbitControls allow user-driven rotation with damping enabled for smooth interaction.'),
  gap(80),
  screenshotPlaceholder('CrystalViewer.tsx - 3D Crystal Lattice Specimen (Cubic / Hexagonal examples)', 7),
  caption('Figure 9.1: Interactive 3D crystal viewer with physically based rendering'),
];

// â”€â”€ Page 14: Compare Section â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const compareContent = [
  h1('10. Comparative Engine'),
  h2('10.1 Architecture'),
  body('The CompareSection component enables side-by-side analysis of multiple minerals simultaneously. It supports two view modes: a horizontally-scrollable property table and a card grid layout (available for up to 3 minerals). For performance, the table implements horizontal virtualization - only rendering columns within the visible viewport.'),
  gap(80),

  h2('10.2 Horizontal Virtualization'),
  body('When many minerals are added to the comparison list, the table could accumulate hundreds of DOM columns. The component uses a ResizeObserver to track the container width and computes the visible column range from the scroll offset:'),
  gap(40),
  codeBlock([
    '// Compute visible column window based on scroll position',
    'const startCol = Math.max(0,',
    '  Math.floor((scrollLeft - PROPERTY_COL_WIDTH) / COL_WIDTH) - 2',
    ');',
    'const endCol = Math.min(minerals.length,',
    '  Math.ceil((scrollLeft + containerWidth - PROPERTY_COL_WIDTH) / COL_WIDTH) + 2',
    ');',
    '',
    '// Spacers maintain correct scrollable width without DOM nodes',
    'const leftPad  = startCol * COL_WIDTH;',
    'const rightPad = (minerals.length - endCol) * COL_WIDTH;',
    'const visibleMinerals = minerals.slice(startCol, endCol);',
  ]),
  gap(80),

  h2('10.3 Compared Property Matrix'),
  body('The comparison engine evaluates 19 property dimensions for each mineral. A precomputed display matrix (attribute x mineral) is memoized with useMemo() to prevent re-computation on scroll events:'),
  gap(40),
  bullet('General Name, Crystal System, Crystal Shape'),
  bullet('Mohs Hardness, Specific Gravity, Refractive Index'),
  bullet('Calculated Density, Molar Mass, Molar Volume'),
  bullet('Color, Luster, Transparency, Streak, Diaphaneity'),
  bullet('Optical Type, Dispersion, Cleavage, Aliases'),
  bullet('Elements Present (computed from element composition columns)'),
  gap(80),
  screenshotPlaceholder('CompareSection.tsx - Side-by-Side Mineral Comparison Table', 7),
  caption('Figure 10.1: Comparative engine showing multiple minerals in table mode'),
  gap(80),

  h2('10.4 Dataset Preview Modal'),
  body('The DatasetPreviewModal presents the full 3,112-row dataset in a virtualized scrollable table. Vertical virtualization renders only the rows within the visible viewport (BUFFER_ROWS = 10 above and below), keeping the DOM lightweight regardless of dataset size. Key features:'),
  bullet('Real-time search and filter integration (shared state with main page)'),
  bullet('Per-row compare toggle with batch "Add All" functionality'),
  bullet('CSV export of currently filtered result set'),
  bullet('Fullscreen mode toggle'),
  bullet('Active filter count badge on filter panel toggle'),
  gap(40),
  codeBlock([
    '// Vertical virtualization for 3112-row table',
    'const startIdx = Math.max(0,',
    '  Math.floor((scrollTop - headerHeight) / ROW_HEIGHT) - BUFFER_ROWS',
    ');',
    'const endIdx = Math.min(filtered.length,',
    '  Math.ceil((scrollTop + containerHeight) / ROW_HEIGHT) + BUFFER_ROWS',
    ');',
    'const visibleRows = filtered.slice(startIdx, endIdx);',
    '',
    '// Top/bottom spacers maintain scroll height without rendering rows',
    '{startIdx > 0 && <tr><td style={{height: startIdx * ROW_HEIGHT}} /></tr>}',
    '{visibleRows.map((r, i) => <MemoizedRow key={r.id} ... />)}',
    '{endIdx < filtered.length && <tr><td style={{height: ...}} /></tr>}',
  ]),
];

// â”€â”€ Page 15: Performance â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const perfContent = [
  h1('11. Performance Optimizations'),
  h2('11.1 Summary'),
  infoTable([
    ['Initial DB Fetch',    '~1.2s - 3 paginated requests x 1000 rows each (one-time cost)'],
    ['Post-cache Search',   '<10ms - client-side in-memory filter over 3,112 objects'],
    ['Filter Debounce',     '300ms - prevents per-keystroke recomputation during typing'],
    ['Table Virtualization','~constant DOM size regardless of result count (rows) or compare count (columns)'],
    ['React.memo()',        'Prevents MineralCard and MemoizedRow re-renders on unrelated state changes'],
    ['useMemo()',           'Memoizes filter results and comparison matrix - only recomputes on dependency changes'],
  ]),
  gap(100),

  h2('11.2 Progressive Grid Loading'),
  body('The expanded mineral grid implements tiered progressive loading to prevent browser jank when rendering large result sets. The initial grid renders 90 cards; subsequent "Show More" clicks advance through tiers of 300 and 900, with the final tier loading all results:'),
  gap(40),
  codeBlock([
    'const EXPAND_TIERS = [90, 300, 900];',
    '',
    '// Advance to next tier on button click',
    'const nextTier = EXPAND_TIERS.find(t => t > visibleCount);',
    'setVisibleCount(nextTier || results.length);',
  ]),
  gap(80),

  h2('11.3 IntersectionObserver Auto-Load'),
  body('The horizontal scroll view auto-loads additional cards as the user scrolls to the end, using an IntersectionObserver on a sentinel div element:'),
  gap(40),
  codeBlock([
    'const observer = new IntersectionObserver(',
    '  (entries) => {',
    '    if (entries[0].isIntersecting) {',
    '      setScrollVisibleCount(prev => Math.min(prev + 100, results.length));',
    '    }',
    '  },',
    '  { root: scrollContainerRef.current, threshold: 0.1 }',
    ');',
    'observer.observe(scrollSentinelRef.current);',
  ]),
  gap(80),

  h2('11.4 Supabase Database Indexing'),
  body('Three PostgreSQL B-tree indexes on the most frequently range-queried columns ensure that even if server-side filtering were re-enabled in future, queries would execute efficiently. The name index supports prefix searches in PostgreSQL LIKE queries. The hardness and density indexes support ORDER BY and range filter clauses in O(log n) time.'),
];

// â”€â”€ Page 16: Screenshots â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const screenshotsContent = [
  h1('12. Screenshots & UI Walkthrough'),
  h2('12.1 Home Page - Hero Section'),
  screenshotPlaceholder('Home page hero with search bar, glassmorphism UI, animated gradient background', 7),
  caption('Figure 12.1: Application home page with real-time mineral search'),
  gap(80),
  h2('12.2 Search Results & Mineral Cards'),
  screenshotPlaceholder('Mineral cards grid showing Hardness, Density, Refractive Index for each result', 7),
  caption('Figure 12.2: Search results grid with High Quality badges and compare toggles'),
  gap(80),
  pageBreak(),
  h2('12.3 Advanced Filter Panel'),
  screenshotPlaceholder('Advanced filter panel with range sliders, crystal system dropdown, element multi-select', 7),
  caption('Figure 12.3: Advanced filter panel - 11 filter dimensions'),
  gap(80),
  h2('12.4 Mineral Detail Modal'),
  screenshotPlaceholder('Full mineral profile modal showing all optical, chemical, and market data fields', 7),
  caption('Figure 12.4: Mineral detail modal with Gladstone-Dale estimated RI and pricing'),
  gap(80),
  pageBreak(),
  h2('12.5 Dataset Preview Modal'),
  screenshotPlaceholder('Virtualized 3112-row dataset table with search, filter, compare, and CSV export', 7),
  caption('Figure 12.5: Full dataset preview modal with virtualized scrolling'),
  gap(80),
  h2('12.6 Comparative Engine'),
  screenshotPlaceholder('Side-by-side mineral comparison table showing Diamond vs Ruby vs Emerald properties', 7),
  caption('Figure 12.6: Comparative engine in table mode with hide-unknowns toggle'),
];

// â”€â”€ Page 17: SQL Queries â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const sqlContent = [
  h1('13. Notable SQL Queries & Database Operations'),
  h2('13.1 Analytical Queries'),
  h3('Hardest Transparent Minerals'),
  body('Find all transparent minerals with Mohs hardness above 7 (gemstone quality), ordered by refractive index:'),
  gap(40),
  codeBlock([
    'SELECT name, mohs_hardness, refractive_index, specific_gravity,',
    '       transparency, color',
    'FROM minerals',
    'WHERE mohs_hardness >= 7',
    '  AND transparency ILIKE \'%transparent%\'',
    '  AND refractive_index IS NOT NULL',
    '  AND refractive_index != \'0\'',
    'ORDER BY CAST(SPLIT_PART(refractive_index, \'-\', 1) AS NUMERIC) DESC',
    'LIMIT 20;',
  ]),
  gap(80),
  h3('Element Composition Statistics'),
  body('Aggregate average and maximum element percentages to identify the most compositionally significant elements across all minerals:'),
  gap(40),
  codeBlock([
    'SELECT',
    '  ROUND(AVG(oxygen),   4) AS avg_oxygen,',
    '  ROUND(AVG(silicon),  4) AS avg_silicon,',
    '  ROUND(AVG(iron),     4) AS avg_iron,',
    '  ROUND(MAX(uranium),  4) AS max_uranium,',
    '  ROUND(MAX(lead),     4) AS max_lead,',
    '  COUNT(*) FILTER (WHERE iron > 10)    AS iron_rich_count,',
    '  COUNT(*) FILTER (WHERE carbon > 0)   AS carbon_minerals',
    'FROM minerals;',
  ]),
  gap(80),
  h3('Crystal System Distribution'),
  body('Report the count and average hardness of minerals in each crystal system for statistical analysis:'),
  gap(40),
  codeBlock([
    'SELECT',
    '  CASE crystal_structure',
    "    WHEN '1' THEN 'Triclinic'    WHEN '2' THEN 'Monoclinic'",
    "    WHEN '3' THEN 'Orthorhombic' WHEN '4' THEN 'Tetragonal'",
    "    WHEN '5' THEN 'Hexagonal'    WHEN '6' THEN 'Trigonal'",
    "    WHEN '7' THEN 'Cubic'        WHEN '8' THEN 'Amorphous'",
    "    ELSE 'Unknown'",
    '  END AS system_name,',
    '  COUNT(*)                             AS mineral_count,',
    '  ROUND(AVG(mohs_hardness), 2)         AS avg_hardness,',
    '  ROUND(AVG(specific_gravity), 2)      AS avg_density',
    'FROM minerals',
    'GROUP BY crystal_structure',
    'ORDER BY mineral_count DESC;',
  ]),
  gap(80),
  h3('Price vs Hardness Correlation'),
  body('Identify minerals with market pricing data and compute a price-to-hardness ratio to quantify gemological value efficiency:'),
  gap(40),
  codeBlock([
    'SELECT',
    '  name, mohs_hardness,',
    '  COALESCE(price_live_inr, price_estimate_inr) AS price_inr,',
    '  ROUND(',
    '    COALESCE(price_live_inr, price_estimate_inr) / NULLIF(mohs_hardness, 0), 2',
    '  ) AS inr_per_hardness_unit',
    'FROM minerals',
    'WHERE COALESCE(price_live_inr, price_estimate_inr) IS NOT NULL',
    '  AND mohs_hardness IS NOT NULL',
    'ORDER BY inr_per_hardness_unit DESC',
    'LIMIT 15;',
  ]),
];

// â”€â”€ Page 18: Future Scope â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const futureContent = [
  h1('14. Future Scope'),
  body('Several enhancements are planned for subsequent development phases:'),
  gap(60),
  h2('14.1 Database Enhancements'),
  bullet('Full-text search index (PostgreSQL tsvector / GIN) for description and notes fields'),
  bullet('Materialized views for pre-computed crystal system statistics, refreshed nightly'),
  bullet('Spatial extensions (PostGIS) for geographic mineral occurrence mapping'),
  bullet('Versioned data import with change tracking to support dataset updates without data loss'),
  gap(80),
  h2('14.2 Feature Additions'),
  bullet('User authentication (Supabase Auth) enabling personal mineral collections and saved searches'),
  bullet('AI-powered mineral identification from uploaded specimen photographs'),
  bullet('Geolocation-based mining site map using Mapbox GL with Supabase spatial queries'),
  bullet('Advanced analytics dashboard with Chart.js: hardness histograms, element co-occurrence matrices'),
  bullet('3D crystal structure export to STL for 3D printing mineral specimens'),
  bullet('Mobile-optimized responsive layouts with touch-gesture crystal rotation'),
  gap(80),
  h2('14.3 Performance Improvements'),
  bullet('Server-side filtering fallback for result sets exceeding 10,000 records'),
  bullet('WebWorker-based filter computation to prevent main-thread blocking'),
  bullet('Service Worker caching strategy for progressive web app (PWA) offline support'),
  bullet('Database connection pooling via PgBouncer for improved concurrent query throughput'),
];

// â”€â”€ Page 19: Conclusion â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const conclusionContent = [
  h1('15. Conclusion'),
  body('This project successfully demonstrates the design and implementation of a production-quality, full-stack relational database application centered on a rich mineralogical domain. The system achieves all stated objectives:'),
  gap(60),
  numbered('A fully normalized PostgreSQL schema with 140+ columns, generated columns, B-tree indexing, and M:N junction tables is deployed and actively serving queries via Supabase PostgREST.'),
  numbered('A four-stage Python ETL pipeline ingests, cleans, enriches (Wikidata SPARQL), and imputes missing refractive indices (Gladstone-Dale equation) for 3,112 mineral records.'),
  numbered('A client-side filter engine supporting 11 simultaneous filter dimensions with 300ms debounce delivers sub-10ms filter response times after initial dataset cache load.'),
  numbered('An interactive 3D WebGL crystal viewer with physics-based materials dynamically reflects each mineral\'s optical and crystallographic database properties.'),
  numbered('A comparative engine with horizontal column virtualization enables simultaneous analysis of unlimited minerals with constant DOM size.'),
  numbered('The application is deployed to production on Vercel with global CDN distribution.'),
  gap(100),
  body('The project demonstrates practical application of core DBMS concepts - schema design, normalization, indexing, relational integrity, query optimization - in a real-world engineering context. It also showcases how modern web technologies (React, WebGL, GSAP) can be combined with robust backend data infrastructure to create experiences that make complex scientific datasets accessible and engaging.'),
  gap(80),
  body('The codebase maintains high software engineering standards: TypeScript for type safety, React.memo() and useMemo() for render optimization, modular ETL scripts with clear separation of concerns, and a scalable component architecture capable of accommodating future feature additions without structural refactoring.'),
];

// â”€â”€ Page 20: References â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const refContent = [
  h1('16. References'),
  gap(40),
  ...[
    ['Dataset Source',       'Vinven7. (2023). Comprehensive Database of Minerals. Kaggle. https://www.kaggle.com/datasets/vinven7/comprehensive-database-of-minerals'],
    ['Supabase',             'Supabase Inc. (2024). Supabase Documentation. https://supabase.com/docs'],
    ['Next.js',              'Vercel Inc. (2024). Next.js 14 Documentation - App Router. https://nextjs.org/docs'],
    ['React Three Fiber',    'Poimandres. (2024). React Three Fiber Documentation. https://docs.pmnd.rs/react-three-fiber'],
    ['Three.js',             'Three.js Authors. (2024). Three.js Documentation - MeshPhysicalMaterial. https://threejs.org/docs'],
    ['Gladstone-Dale',       'Mandarino, J.A. (1976). The Gladstone-Dale relationship. Canadian Mineralogist, 14(4), 498-502.'],
    ['Wikidata SPARQL',      'Wikimedia Foundation. (2024). Wikidata Query Service. https://query.wikidata.org'],
    ['GSAP',                 'GreenSock Animation Platform. (2024). GSAP Documentation. https://gsap.com/docs'],
    ['Tailwind CSS',         'Tailwind Labs. (2024). Tailwind CSS v4 Documentation. https://tailwindcss.com/docs'],
    ['PostgreSQL',           'PostgreSQL Global Development Group. (2024). PostgreSQL 16 Documentation. https://www.postgresql.org/docs/16'],
    ['GitHub Repo',          'Akshat Srivastava et al. (2025). Mineral-Ore-Identification-DBMS. https://github.com/Akshat1828/Mineral-Ore-Identification-DBMS.git'],
    ['Live Deployment',      'Akshat Srivastava et al. (2025). The Mineral Database. https://stegnographer-project.vercel.app'],
  ].map(([label, ref]) =>
    bodyPara(
      [bold(label + ': ', 24), run(ref)],
      { spacing: sp(0, 120, 240), numbering: { reference: 'numbers', level: 0 } }
    )
  ),
];

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// ASSEMBLE DOCUMENT
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const allContent = [
  // Section 1: Abstract
  ...abstractContent,
  pageBreak(),

  // Section 2-3: Intro + Team
  ...introContent,
  pageBreak(),
  ...objectivesContent,
  pageBreak(),

  // Section 4: Architecture
  ...archContent,
  pageBreak(),

  // Section 5: Database
  ...dbContent,
  pageBreak(),

  // Section 6: ETL
  ...etlContent,
  pageBreak(),

  // Section 7: Search
  ...searchContent,
  pageBreak(),

  // Section 8: Frontend
  ...frontendContent,
  pageBreak(),

  // Section 9: 3D
  ...crystalContent,
  pageBreak(),

  // Section 10: Compare
  ...compareContent,
  pageBreak(),

  // Section 11: Performance
  ...perfContent,
  pageBreak(),

  // Section 12: Screenshots
  ...screenshotsContent,
  pageBreak(),

  // Section 13: SQL
  ...sqlContent,
  pageBreak(),

  // Section 14: Future
  ...futureContent,
  pageBreak(),

  // Section 15: Conclusion
  ...conclusionContent,
  pageBreak(),

  // Section 16: References
  ...refContent,
];

const doc = new Document({
  numbering: {
    config: [
      {
        reference: 'bullets',
        levels: [{
          level: 0, format: LevelFormat.BULLET, text: '\u2022',
          alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 600, hanging: 300 } } },
        }],
      },
      {
        reference: 'numbers',
        levels: [{
          level: 0, format: LevelFormat.DECIMAL, text: '%1.',
          alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } },
        }],
      },
    ],
  },

  styles: {
    default: {
      document: {
        run: { font: 'Arial', size: 24, color: C.black },
        paragraph: { spacing: { line: 240, lineRule: 'exact' } },
      },
    },
    paragraphStyles: [
      {
        id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 32, bold: true, font: 'Arial', color: C.dark },
        paragraph: { spacing: { before: 360, after: 160, line: 240, lineRule: 'exact' }, outlineLevel: 0 },
      },
      {
        id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 28, bold: true, font: 'Arial', color: C.dark },
        paragraph: { spacing: { before: 280, after: 120, line: 240, lineRule: 'exact' }, outlineLevel: 1 },
      },
    ],
  },

  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1440, right: 1260, bottom: 1440, left: 1260 },
      },
    },

    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            border: { top: { style: BorderStyle.SINGLE, size: 4, color: C.border } },
            spacing: { before: 120, after: 0 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'Page No. ', font: 'Arial', size: 20, color: C.gray }),
              PageNumber.CURRENT,
            ],
          }),
        ],
      }),
    },

    children: allContent,
  }],
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync('./MineralDB_Project_Report.docx', buf);
  console.log('Report generated successfully.');
});