import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import sirv from 'sirv';

const server = createServer(sirv('dist', {
  dev: true,
  dotfiles: true,
  onNoMatch(req, res) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(readFileSync('dist/404.html'));
  }
}));
server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
  console.log(`http://127.0.0.1:${server.address().port}/`);
});
