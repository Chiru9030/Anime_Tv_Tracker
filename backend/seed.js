require('dotenv').config();
const runtime = require('./config/runtime');
const { createSqliteStore } = require('./config/sqliteStore');

const store = createSqliteStore(runtime.dataDir);
const stats = store.getStats();
console.log(JSON.stringify({ msg: 'SQLite WAL seed check complete', dbPath: store.dbPath, ...stats }));
