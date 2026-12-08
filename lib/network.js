'use strict';

const dns = require('dns');

/**
 * `dns.lookup` replacement that resolves host names to IPv4 addresses only.
 *
 * Passed as the `lookup` option to `http(s).Agent` and to `ws`, so it applies
 * to the connecting socket without changing `dns` for the rest of the process.
 *
 * @param {String} hostname
 * @param {Object|Number|Function} [options]
 * @param {Function} [callback]
 */
function ipv4Lookup(hostname, options, callback) {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  } else if (typeof options === 'number') {
    options = { family: options };
  }

  // Never rewrite lookups for IP literals; a host name cannot contain a colon.
  if (typeof hostname === 'string' && hostname.indexOf(':') !== -1) {
    return dns.lookup(hostname, options, callback);
  }

  return dns.lookup(hostname, Object.assign({}, options, { family: 4 }), callback);
}

/**
 * Connection options shared by the HTTP and WebSocket clients.
 *
 * @param {Boolean} enableIpv6 - When true the operating system picks the
 *   address family (dual stack); otherwise only IPv4 is used.
 * @returns {Object} options for `https.Agent` / `ws`
 */
function lookupOptions(enableIpv6) {
  return enableIpv6 ? {} : { lookup: ipv4Lookup };
}

module.exports = { ipv4Lookup, lookupOptions };
