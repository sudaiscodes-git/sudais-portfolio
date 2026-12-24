// Local preview server. Run with: node server.cjs
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
const files = new Set(['index.html','style.css','app.js','site-data.js','mark.svg','portrait.jpg']);
http.createServer((req,res) => {
  const name = new URL(req.url,'http://localhost').pathname.replace(/^\//,'') || 'index.html';
  if (!files.has(name)) {res.writeHead(404);res.end('Not found');return;}
  fs.readFile(path.join(__dirname,name),(err,body)=>{if(err){res.writeHead(404);res.end('Not found');return;}res.writeHead(200,{'Content-Type':types[path.extname(name)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(body);});
}).listen(process.env.PORT || 4173,'127.0.0.1',()=>console.log('Portfolio preview: http://127.0.0.1:'+(process.env.PORT||4173)));
