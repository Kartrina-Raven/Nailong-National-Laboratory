import { fileURLToPath } from 'node:url';
import { scanToys } from './toy-index.ts';

const { toys, errors } = scanToys(fileURLToPath(new URL('../public/toys/', import.meta.url)));
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`已校验 ${toys.length} 个作品。`);
}
