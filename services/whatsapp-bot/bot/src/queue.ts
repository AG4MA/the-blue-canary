type Job = () => Promise<void>;

const seen = new Map<string, number>();
const maxSeen = 1_000;
let chain = Promise.resolve();
let pending = 0;

function remember(id: string): boolean {
  if (seen.has(id)) return false;
  seen.set(id, Date.now());
  if (seen.size > maxSeen) {
    const oldest = [...seen.entries()].sort((a, b) => a[1] - b[1]).slice(0, 100);
    oldest.forEach(([key]) => seen.delete(key));
  }
  return true;
}

export function enqueue(id: string, job: Job): boolean {
  if (!remember(id)) return false;
  pending += 1;
  chain = chain
    .then(job)
    .catch((err) => console.error(`[queue] job ${id} failed:`, err))
    .finally(() => {
      pending -= 1;
    });
  return true;
}

export function queueDepth(): number {
  return pending;
}
