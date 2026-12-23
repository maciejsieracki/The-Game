// Deklaracje top-level (AST TypeScript) plików z podanego katalogu, jako JSON na stdout.
// Użycie: node spans.cjs <ścieżka do pakietu typescript> <katalog z *.ts>
// Pola: file, start, end, doc (pierwsza linia komentarza stykającego się od góry), kind, names,
//       text (treść bez komentarzy i nadmiarowych odstępów), nested (nazwane funkcje wewnętrzne).
const ts = require(process.argv[2]);
const fs = require('fs');
const path = require('path');
const dir = process.argv[3];
const out = [];
const printer = ts.createPrinter({ removeComments: true });
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.ts')).sort()) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const lines = src.split('\n');
  const sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const ln = (p) => sf.getLineAndCharacterOfPosition(p).line + 1;
  for (const st of sf.statements) {
    const imp = ts.isImportDeclaration(st) || ts.isImportEqualsDeclaration(st);
    const start = ln(st.getStart(sf));
    const end = ln(st.getEnd());
    let doc = start;
    while (doc > 1) {
      const t = lines[doc - 2].trim();
      if (t.startsWith('//') || t.startsWith('/*') || t.startsWith('*')) doc--;
      else break;
    }
    let names = [];
    if (st.name) names.push(st.name.text);
    else if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) names.push(d.name.getText(sf));
    else if (ts.isExportDeclaration(st)) names = st.exportClause && st.exportClause.elements ? st.exportClause.elements.map((e) => e.name.text) : ['*'];
    const fnLike = (n) => n && (ts.isArrowFunction(n) || ts.isFunctionExpression(n));
    let kind = ts.SyntaxKind[st.kind];
    if (ts.isVariableStatement(st) && st.declarationList.declarations.some((d) => fnLike(d.initializer))) kind = 'ArrowFunction';
    const nested = [];
    const walk = (n) => {
      if (n !== st && ts.isFunctionDeclaration(n) && n.name) nested.push(n.name.text);
      else if (ts.isVariableDeclaration(n) && fnLike(n.initializer) && n.parent.parent !== st) nested.push(n.name.getText(sf));
      ts.forEachChild(n, walk);
    };
    if (!imp) walk(st);
    out.push({ file: f, start, end, doc, kind: imp ? 'Import' : kind, names, nested,
      text: printer.printNode(ts.EmitHint.Unspecified, st, sf).replace(/\s+/g, ' ') });
  }
  out.push({ file: f, kind: 'EOF', lines: lines.length - (src.endsWith('\n') ? 1 : 0) });
}
console.log(JSON.stringify(out));
