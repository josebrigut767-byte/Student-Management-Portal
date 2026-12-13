// Netlify Function: runs the same Express API as a serverless function.
const serverless = require('serverless-http');
const { createApp } = require('../../server/src/app.js');

exports.handler = serverless(createApp({ serveClient: false }));
