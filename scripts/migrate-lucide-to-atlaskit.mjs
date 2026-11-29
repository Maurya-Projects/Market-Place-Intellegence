import fs from 'fs';
import path from 'path';

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, acc);
    else if (/\.(tsx|ts|jsx|js)$/.test(entry.name)) acc.push(p);
  }
  return acc;
}

const files = walk('src').filter((f) => fs.readFileSync(f, 'utf8').includes("from 'lucide-react'"));

for (const file of files) {
  let source = fs.readFileSync(file, 'utf8');
  source = source.replace(/from 'lucide-react'/g, "from '@/components/ui/icons'");
  fs.writeFileSync(file, source);
  console.log('updated', file);
}

console.log('done', files.length);
