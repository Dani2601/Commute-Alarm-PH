const { getDefaultConfig } = require('@react-native/metro-config');
const { withNativeWind } = require('nativewind/metro');

// Serve the same versioned region files in development before they reach main.
const config = getDefaultConfig(__dirname);
const { createReadStream } = require('node:fs');
const { join } = require('node:path');
const enhance = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhance ? enhance(middleware, server) : middleware;
  return (req, res, done) => {
    const match = req.url.match(/^\/map-regions\/v1\/([a-z]+)\.geojson$/);
    if (!match) return next(req, res, done);
    res.setHeader('Content-Type', 'application/geo+json');
    createReadStream(
      join(__dirname, 'map-regions', 'v1', match[1] + '.geojson'),
    )
      .on('error', () => {
        res.statusCode = 404;
        res.end();
      })
      .pipe(res);
  };
};
module.exports = withNativeWind(config, {
  input: './global.css',
  inlineRem: 16,
});
