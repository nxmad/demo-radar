import { run, publish } from './server.js';
import { findClosestTick, findLatestTick, findLatestTick2, getLatestInfo, readDemo, watchDemo } from './demo.js';
import { measure } from './perf.js';
import { loadEnvFile } from 'node:process';

loadEnvFile();

let latestTick = 0;
let inProgress = false;

const server = run();

// OPTION 1
setInterval(() => triggerUpdate(), 250);

// OPTION 2
// watchDemo(() => triggerUpdate());

server.on("connection", (ws, request) => {
  const client_address = request.socket.remoteAddress?.replace("::ffff:", "");
  console.info(`${client_address} connected`);

  ws.send(JSON.stringify({ alert: { type: 'error', text: 'TEST' } }))
  ws.send(JSON.stringify({ m_map: 'de_mirage' }))

  ws.on("close", () => {
    console.info(`${client_address} disconnected \n`);
  });

  ws.on("error", (error) => {
    console.error(error);
  });
});

const updateState = async () => {
  let buf;

  try {
    const { result } = await measure('Load demo', readDemo);

    buf = result;
  } catch (e) {
    if (e.code === 'ENOENT') {
      return publish({
        alert: {
          type: 'error',
          text: 'No demo file found'
        }
      });
    }

    throw e;
  }

  if (latestTick === 0) {
    await measure('Find closest tick', () => {
      latestTick = findLatestTick2(buf);
    })
  }

  const { result: data, latency } = await measure('Processing', () => getLatestInfo(buf, latestTick));

  latestTick = data.tick;

  publish({
    ...data,
    alert: {
      type: 'info',
      text: `Processing took: ${Math.ceil(latency)}ms`
    }
  });
}

const triggerUpdate = async () => {
  if (inProgress) {
    return;
  }

  inProgress = true;

  try {
    await updateState();
  } catch (e) {
    const msg = 'Error parsing demo:' + e;

    console.log(msg);

    publish({
      alert: {
        type: 'error',
        text: msg,
      },
    });
  }

  inProgress = false;
}
