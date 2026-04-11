/**
 * Html5Qrcode#stop() throws or rejects with "Cannot stop, scanner is not running or paused"
 * if called when already stopped — e.g. success callback + modal unmount race.
 */
export function safeStopHtml5Qrcode(scanner) {
  if (!scanner) return Promise.resolve();
  try {
    const out = scanner.stop();
    if (out != null && typeof out.then === 'function') {
      return out.catch(() => {});
    }
  } catch {
    /* sync throw */
  }
  return Promise.resolve();
}
