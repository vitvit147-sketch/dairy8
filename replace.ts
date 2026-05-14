import fs from 'fs';

const files = [
  './src/services/aiService.ts',
  './src/components/Journals.tsx',
  './server.ts',
  './api/chat.js'
];

for (const file of files) {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace(/gemini-2\.5-flash/g, 'gemini-2.0-flash');
    fs.writeFileSync(file, content);
  }
}
console.log('Replaced successfully');
