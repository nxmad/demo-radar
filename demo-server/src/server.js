import { WebSocketServer } from "ws";
import http from "http";

console.log("web_server started")

const port = 1337;
const server = http.createServer();
const ws = new WebSocketServer({
  server,
  path: "/putingoida",
});

export const publish = (message) => {
  ws.clients.forEach((client) => {
    client.send(JSON.stringify(message));
  });
}

export const run = () => {
  server.listen(port, '0.0.0.0');
  console.info(`listening on port '${port}'`);

  return ws;
}
