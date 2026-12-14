'use strict';

const fs = require('fs');
const path = require('path');
const { createDatabase } = require('./src/db');
const { createServer } = require('./src/http/router');
const { logInfo, logError } = require('./src/utils/logger');

if (require.main === module) {
  process.on('uncaughtException', err => {
    logError('server/process', err, { event: 'uncaughtException' });
    process.exitCode = 1;
  });

  process.on('unhandledRejection', reason => {
    const err = reason instanceof Error ? reason : new Error(String(reason));
    logError('server/process', err, { event: 'unhandledRejection' });
  });

  const port = Number(process.env.PORT) || 8000;
  const host = process.env.HOST || '0.0.0.0';
  const db = createDatabase();
  const server = createServer(db);
  server.listen(port, host, () => {
    logInfo('server', `TRD-SC Portal listening at http://${host}:${port}`, { host, port });
  });
}

let cachedServer;
function handler(req, res) {
  if (!cachedServer) {
    let dbPath;
    if (process.env.VERCEL) {
      dbPath = '/tmp/trdsc.db';
      const srcDb = path.join(__dirname, 'data', 'trdsc.db');
      if (!fs.existsSync(dbPath) && fs.existsSync(srcDb)) {
        fs.copyFileSync(srcDb, dbPath);
      }
    }
    cachedServer = createServer(createDatabase(dbPath));
  }
  return cachedServer.emit('request', req, res);
}

handler.createServer = createServer;
module.exports = handler;
