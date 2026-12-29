const { Buffer } = require('node:buffer');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
exports.file = id =>
  readFileSync(join(__dirname, '../map-regions/v1', id + '.geojson'), 'utf8');
exports.bytes = text => Buffer.byteLength(text);
