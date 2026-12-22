export const APP_VERSION = '0.1.0';

export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes?: string;
  downloadUrl?: string;
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function checkForUpdates(): Promise<UpdateCheckResult> {
  const endpoint =
    process.env.NEXT_PUBLIC_UPDATE_URL || '/version.json';
  try {
    const res = await fetch(endpoint, { cache: 'no-store' });
    if (!res.ok) {
      return {
        hasUpdate: false,
        currentVersion: APP_VERSION,
        latestVersion: APP_VERSION,
      };
    }
    const data = await res.json();
    // Supports either GitHub Releases API (tag_name, html_url, body) or /version.json
    const latest = String(
      data.tag_name || data.version || APP_VERSION
    ).replace(/^v/, '');
    const downloadUrl = String(
      data.html_url || data.downloadUrl || 'https://github.com'
    );
    const releaseNotes = String(data.body || data.releaseNotes || '');

    return {
      hasUpdate: compareSemver(latest, APP_VERSION) > 0,
      currentVersion: APP_VERSION,
      latestVersion: latest,
      releaseNotes,
      downloadUrl,
    };
  } catch {
    return {
      hasUpdate: false,
      currentVersion: APP_VERSION,
      latestVersion: APP_VERSION,
    };
  }
}
