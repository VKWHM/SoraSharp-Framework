// config-overrides.js
const path = require("path");

module.exports = function override(config, env) {
  // Add a fallback for the 'http' module
  config.resolve.fallback = {
    ...config.resolve.fallback,
    "http": false,
    "https": false,
    "url": false,
    "buffer": false,
  };

  return config;
};
