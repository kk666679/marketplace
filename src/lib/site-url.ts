export function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const deploymentUrl = process.env.VERCEL_URL?.trim();
  const url =
    configuredUrl ||
    (deploymentUrl ? `https://${deploymentUrl}` : "http://localhost:3000");

  return url.replace(/\/+$/, "");
}
