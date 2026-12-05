#!/usr/bin/env node
/**
 * Generate a Mermaid ERD from the schema SQL.
 *
 * Usage (from backend/):
 *   npm run erd
 *   node db/erd/generate-erd.mjs [path-to-schema.sql]
 *
 * Reads the SQL, extracts tables/columns/keys/foreign keys, writes:
 *   - db/erd/erd.mmd  (standalone Mermaid source)
 *   - db/erd/ERD.md   (replaces the block between <!-- ERD:START --> and <!-- ERD:END -->)
 *
 * Only CREATE TABLE / inline REFERENCES / table-level FOREIGN KEY are parsed.
 * Views, triggers and functions are ignored (they are documented in SETUP.md / ERD.md).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const candidates = [
  process.argv[2],
  join(here, "schema.sql"),
  join(here, "schema_idempotent.sql"),
  join(here, "..", "schema.sql"),
  join(here, "..", "schema_idempotent.sql"),
].filter(Boolean);

const schemaPath = candidates.find((p) => existsSync(p));
if (!schemaPath) {
  console.error("No schema file found. Tried:", candidates.join(", "));
  process.exit(1);
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function stripComments(sql) {
  let out = "";
  let inString = false;

  for (let i = 0; i < sql.length; i += 1) {
    const c = sql[i];
    const n = sql[i + 1];

    if (inString) {
      out += c;
      if (c === "'") {
        if (n === "'") {
          out += n;
          i += 1;
        } else {
          inString = false;
        }
      }
      continue;
    }

    if (c === "'") {
      inString = true;
      out += c;
      continue;
    }
    if (c === "-" && n === "-") {
      while (i < sql.length && sql[i] !== "\n") i += 1;
      out += "\n";
      continue;
    }
    if (c === "/" && n === "*") {
      i += 2;
      while (i < sql.length && !(sql[i] === "*" && sql[i + 1] === "/")) i += 1;
      i += 1;
      continue;
    }
    out += c;
  }
  return out;
}

function findMatchingParen(text, openIndex) {
  let depth = 0;
  let inString = false;

  for (let i = openIndex; i < text.length; i += 1) {
    const c = text[i];
    if (inString) {
      if (c === "'") {
        if (text[i + 1] === "'") i += 1;
        else inString = false;
      }
      continue;
    }
    if (c === "'") {
      inString = true;
      continue;
    }
    if (c === "(") depth += 1;
    else if (c === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function splitTopLevel(text) {
  const parts = [];
  let current = "";
  let depth = 0;
  let inString = false;

  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];

    if (inString) {
      current += c;
      if (c === "'") {
        if (text[i + 1] === "'") {
          current += text[i + 1];
          i += 1;
        } else {
          inString = false;
        }
      }
      continue;
    }

    if (c === "'") {
      inString = true;
      current += c;
      continue;
    }
    if (c === "(") depth += 1;
    else if (c === ")") depth -= 1;

    if (c === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
      continue;
    }
    current += c;
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
}

function normalizeIdent(identifier) {
  return identifier
    .replace(/"/g, "")
    .replace(/^public\./i, "")
    .replace(/\./g, "_")
    .trim();
}

const TYPE_MAP = {
  "character varying": "varchar",
  "timestamp with time zone": "timestamptz",
  "timestamp without time zone": "timestamp",
  "double precision": "double",
};

function normalizeType(rawType) {
  const base = rawType
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
  return (TYPE_MAP[base] || base).replace(/\s+/g, "_");
}

function parseColumnList(text) {
  return splitTopLevel(text)
    .map((x) => normalizeIdent(x))
    .filter(Boolean);
}

/* ------------------------------------------------------------------ */
/* parse                                                               */
/* ------------------------------------------------------------------ */

const sql = stripComments(readFileSync(schemaPath, "utf8"));

/** @type {Map<string, {name: string, columns: Array<any>, colIndex: Map<string, any>}>} */
const tables = new Map();
/** @type {Array<{parent: string, child: string, label: string, unique: boolean, required: boolean}>} */
const relationships = [];
const externalTables = new Set();

const tableRe =
  /create\s+table\s+(?:if\s+not\s+exists\s+)?([A-Za-z_][\w."]*)\s*\(/gi;
let tableMatch;

while ((tableMatch = tableRe.exec(sql))) {
  const tableName = normalizeIdent(tableMatch[1]);
  const openIndex = tableMatch.index + tableMatch[0].length - 1;
  const closeIndex = findMatchingParen(sql, openIndex);
  if (closeIndex === -1) continue;

  const body = sql.slice(openIndex + 1, closeIndex);
  const table = { name: tableName, columns: [], colIndex: new Map() };
  tables.set(tableName, table);

  const primaryKeys = [];
  const uniqueGroups = [];
  const foreignKeys = [];

  for (const rawItem of splitTopLevel(body)) {
    let item = rawItem.trim();
    if (!item) continue;

    // "constraint <name> ..." -> drop the name and inspect the rest
    if (/^constraint\b/i.test(item)) {
      item = item.replace(/^constraint\s+("[^"]+"|[A-Za-z_][\w$]*)\s+/i, "");
    }

    if (/^primary\s+key\s*\(/i.test(item)) {
      primaryKeys.push(
        parseColumnList(item.slice(item.indexOf("(") + 1, item.lastIndexOf(")"))),
      );
      continue;
    }

    if (/^unique\s*\(/i.test(item)) {
      uniqueGroups.push(
        parseColumnList(item.slice(item.indexOf("(") + 1, item.lastIndexOf(")"))),
      );
      continue;
    }

    const tableFk = item.match(
      /^foreign\s+key\s*\(([^)]*)\)\s*references\s+([A-Za-z_][\w."]*)\s*\(([^)]*)\)/i,
    );
    if (tableFk) {
      foreignKeys.push({
        columns: parseColumnList(tableFk[1]),
        refTable: normalizeIdent(tableFk[2]),
        refColumns: parseColumnList(tableFk[3]),
      });
      continue;
    }

    if (/^(check|exclude)\b/i.test(item)) continue;

    // column definition
    const columnMatch = item.match(
      /^("(?:[^"]|"")+"|[A-Za-z_][\w$]*)\s+([\s\S]+)$/,
    );
    if (!columnMatch) continue;

    const columnName = columnMatch[1].replace(/"/g, "");
    const rest = columnMatch[2];
    const lower = rest.toLowerCase();

    const typeMatch = rest.match(/^([A-Za-z_][A-Za-z0-9_]*(?:\s*\([^)]*\))?)/);
    const inlineFk = rest.match(
      /\breferences\s+([A-Za-z_][\w."]*)\s*\(\s*([A-Za-z_][\w$]*)\s*\)/i,
    );

    const column = {
      name: columnName,
      type: normalizeType(typeMatch ? typeMatch[1] : "text"),
      pk: /\bprimary\s+key\b/.test(lower),
      uk: /\bunique\b/.test(lower),
      required: /\bnot\s+null\b/.test(lower),
      generated: /\bgenerated\s+always\s+as\b/.test(lower),
      fk: inlineFk
        ? {
            table: normalizeIdent(inlineFk[1]),
            column: normalizeIdent(inlineFk[2]),
          }
        : null,
      fkKey: Boolean(inlineFk),
    };

    table.columns.push(column);
    table.colIndex.set(column.name, column);
  }

  // apply table-level keys
  for (const cols of primaryKeys) {
    for (const name of cols) {
      const column = table.colIndex.get(name);
      if (column) column.pk = true;
    }
  }
  for (const cols of uniqueGroups) {
    if (cols.length === 1) {
      const column = table.colIndex.get(cols[0]);
      if (column) column.uk = true;
    }
  }

  // relationships from column-level REFERENCES
  for (const column of table.columns) {
    if (!column.fk) continue;
    relationships.push({
      parent: column.fk.table,
      child: table.name,
      label: column.name,
      unique: column.pk || column.uk,
      required: column.pk || column.required,
    });
  }

  // relationships + FK markers from table-level FOREIGN KEY(...)
  for (const fk of foreignKeys) {
    for (const name of fk.columns) {
      const column = table.colIndex.get(name);
      if (column) column.fkKey = true;
    }
    relationships.push({
      parent: fk.refTable,
      child: table.name,
      label: fk.columns.join(" + "),
      unique: false,
      required: false,
    });
  }

  tableRe.lastIndex = closeIndex + 1;
}

// full unique indexes (skip partial indexes, e.g. "... where is_current")
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const uniqueIndexRe =
  /create\s+unique\s+index\s+(?:if\s+not\s+exists\s+)?[A-Za-z_][\w$]*\s+on\s+([A-Za-z_][\w."]*)\s*\(/gi;
let indexMatch;

while ((indexMatch = uniqueIndexRe.exec(sql))) {
  const table = tables.get(normalizeIdent(indexMatch[1]));
  const openIndex = indexMatch.index + indexMatch[0].length - 1;
  const closeIndex = findMatchingParen(sql, openIndex);
  if (closeIndex === -1) continue;

  const expression = sql.slice(openIndex + 1, closeIndex);
  const after = sql.slice(closeIndex + 1, closeIndex + 200);

  // partial index -> not a table-wide uniqueness guarantee
  if (!/^\s*where\b/i.test(after) && table) {
    const referenced = table.columns.filter((column) =>
      new RegExp(`\\b${escapeRegExp(column.name)}\\b`, "i").test(expression),
    );
    if (referenced.length === 1) {
      const column = table.colIndex.get(referenced[0].name);
      if (column) column.uk = true;
    }
  }

  uniqueIndexRe.lastIndex = closeIndex + 1;
}

// any FK target that is not defined in this schema (e.g. auth.users)
for (const rel of relationships) {
  if (!tables.has(rel.parent)) externalTables.add(rel.parent);
}

function childCardinality(rel) {
  if (rel.unique) return rel.required ? "||" : "o|";
  return "o{";
}

/* ------------------------------------------------------------------ */
/* render                                                              */
/* ------------------------------------------------------------------ */

function renderEntity(table) {
  const lines = [`    ${table.name} {`];
  for (const column of table.columns) {
    const keys = [];
    if (column.pk) keys.push("PK");
    if (column.uk) keys.push("UK");
    if (column.fkKey) keys.push("FK");

    let line = `        ${column.type} ${column.name}`;
    if (keys.length) line += ` ${keys.join(", ")}`;
    if (column.generated) line += ' "generated"';
    else if (column.note) line += ` "${column.note}"`;
    lines.push(line);
  }
  lines.push("    }");
  return lines;
}

const mermaid = ["erDiagram"];

for (const rel of relationships) {
  mermaid.push(
    `    ${rel.parent} ||--${childCardinality(rel)} ${rel.child} : "${rel.label}"`,
  );
}
mermaid.push("");

// external tables first (Supabase Auth)
for (const name of [...externalTables].sort()) {
  if (name === "auth_users") {
    mermaid.push("    auth_users {");
    mermaid.push('        uuid id PK "Supabase Auth"');
    mermaid.push("        text email");
    mermaid.push("    }");
  } else {
    mermaid.push(`    ${name} {`);
    mermaid.push('        uuid id PK "external"');
    mermaid.push("    }");
  }
}

for (const table of tables.values()) {
  mermaid.push(...renderEntity(table));
}

const mermaidText = mermaid.join("\n") + "\n";

/* ------------------------------------------------------------------ */
/* write                                                               */
/* ------------------------------------------------------------------ */

const mmdPath = join(here, "erd.mmd");
writeFileSync(mmdPath, mermaidText, "utf8");

const erdPath = join(here, "ERD.md");
const START = "<!-- ERD:START -->";
const END = "<!-- ERD:END -->";

if (existsSync(erdPath)) {
  const markdown = readFileSync(erdPath, "utf8");
  const lines = markdown.split(/\r?\n/);
  const startLine = lines.findIndex((line) => line.trim() === START);
  const endLine = lines.findIndex(
    (line, index) => index > startLine && line.trim() === END,
  );

  if (startLine !== -1 && endLine !== -1) {
    const block = [
      START,
      "",
      "```mermaid",
      ...mermaidText.replace(/\n$/, "").split("\n"),
      "```",
      "",
      END,
    ];
    lines.splice(startLine, endLine - startLine + 1, ...block);
    writeFileSync(erdPath, lines.join("\n"), "utf8");
  } else {
    console.warn("ERD.md: markers not found, skipped the Markdown update.");
  }
} else {
  writeFileSync(
    erdPath,
    `# ERD\n\n${START}\n\n\`\`\`mermaid\n${mermaidText}\`\`\`\n\n${END}\n`,
    "utf8",
  );
}

console.log(`Schema:      ${schemaPath}`);
console.log(`Mermaid:     ${mmdPath}`);
console.log(`Markdown:    ${erdPath}`);
console.log(
  `Generated ${tables.size} tables, ${relationships.length} relationships.`,
);
