'use strict';
const fs = require('node:fs');
const path = require('node:path');
const files = ['index.html', 'demo.html', 'app.js', 'styles.css', 'manifest.json', 'sw.js', 'icon-192.png', 'icon-512.png'];
const out = path.join(__dirname, 'dist');
fs.mkdirSync(out, { recursive: true });
for (const file of files) fs.copyFileSync(path.join(__dirname, file), path.join(out, file));
console.log('Built ' + files.length + ' local assets in dist/');
