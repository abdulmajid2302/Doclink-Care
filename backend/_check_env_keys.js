import fs from 'fs';
const lines = fs.readFileSync('.env', 'utf8').split(/\r?\n/);
lines.forEach((line, i) => {
  if (/TAVILY|NCBI|PUBMED|OPENAI_API/i.test(line) && !line.trim().startsWith('#')) {
    const eq = line.indexOf('=');
    const name = eq >= 0 ? line.slice(0, eq).trim() : line.trim();
    const val = eq >= 0 ? line.slice(eq + 1).trim() : '';
    const cleaned = val.replace(/^["']|["']$/g, '');
    console.log(`${i + 1}: ${name} => ${cleaned ? `HAS_VALUE(${cleaned.length})` : 'EMPTY'}`);
  }
});
