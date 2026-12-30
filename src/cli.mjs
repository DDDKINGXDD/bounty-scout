import fs from 'node:fs/promises';
import { buildBrief, briefToMarkdown } from './brief.mjs';

const brief = await buildBrief();
const md = briefToMarkdown(brief);
await fs.mkdir(new URL('../data/', import.meta.url), { recursive: true });
await fs.writeFile(new URL('../data/brief.json', import.meta.url), JSON.stringify(brief, null, 2));
await fs.writeFile(new URL('../data/brief.md', import.meta.url), md);
console.log(md);
if (brief.errors.length) console.error('\n[fetch errors]', brief.errors);
process.exit(0);
