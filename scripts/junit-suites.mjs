// Agrupa en un <testsuite> los <testcase> que el reporter JUnit de node:test deja sueltos bajo
// <testsuites> (las pruebas declaradas con test() fuera de un describe()). Jenkins los acepta,
// pero CircleCI rechaza el archivo con "invalid testsuites element: testcase".
// Uso: node scripts/junit-suites.mjs <archivo.xml>   (lo reescribe en el mismo lugar)
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
const lines = readFileSync(file, 'utf8').split('\n');
const out = [];
let suite = null; // líneas del grupo de testcase sueltos en curso
let insideCase = false;

const flush = () => {
  if (!suite) return;
  const tests = suite.filter((l) => l.startsWith('\t<testcase')).length;
  const failures = suite.filter((l) => l.startsWith('\t\t<failure')).length;
  const fileMatch = /file="([^"]*)"/.exec(suite[0]);
  const name = fileMatch ? fileMatch[1].replace(/^\/build\//, '') : 'pruebas';
  out.push(`\t<testsuite name="${name}" tests="${tests}" failures="${failures}">`);
  out.push(...suite.map((l) => `\t${l}`));
  out.push('\t</testsuite>');
  suite = null;
};

for (const line of lines) {
  if (insideCase) {
    suite.push(line);
    if (line.startsWith('\t</testcase>')) insideCase = false;
    continue;
  }
  if (line.startsWith('\t<testcase')) {
    const fileOf = (l) => /file="([^"]*)"/.exec(l)?.[1];
    if (suite && fileOf(suite[0]) !== fileOf(line)) flush();
    suite ??= [];
    suite.push(line);
    if (!line.trimEnd().endsWith('/>')) insideCase = true;
    continue;
  }
  flush();
  out.push(line);
}
flush();
writeFileSync(file, out.join('\n'));
