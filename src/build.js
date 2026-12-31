/* Joins the source parts into the single playable file: node src/build.js */
const fs = require('fs'), path = require('path'), d = __dirname;
const parts = ['head.html', 'gl_section.js', 'core.js', 'net.js', 'render.js', 'flow.js'].map(f => fs.readFileSync(path.join(d, f), 'utf8'));
const out = parts.join('\n') + '\n</script>\n</body>\n</html>\n';
fs.writeFileSync(path.join(d, '..', 'index.html'), out);
console.log('built index.html,', out.length, 'bytes');
