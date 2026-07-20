// Generic residential-proxy config for Playwright.
// Works with any provider that exposes a rotating endpoint:
//
//   PROXY_SERVER=http://gate.provider.com:7000   (host:port, http or socks)
//   PROXY_USERNAME=your-user            (often encodes the rotation/session)
//   PROXY_PASSWORD=your-pass
//
// When PROXY_SERVER is unset, scraping runs direct (no proxy).
export function getProxyConfig() {
  const server = process.env.PROXY_SERVER;
  if (!server) return null;

  const proxy = { server };
  if (process.env.PROXY_USERNAME) proxy.username = process.env.PROXY_USERNAME;
  if (process.env.PROXY_PASSWORD) proxy.password = process.env.PROXY_PASSWORD;
  return proxy;
}

export function proxyEnabled() {
  return Boolean(process.env.PROXY_SERVER);
}
