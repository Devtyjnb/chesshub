// Counts open connections per user, so we know who is online
const counts = new Map();

export const goOnline = (id) => {
  id = String(id);
  counts.set(id, (counts.get(id) || 0) + 1);
};

export const goOffline = (id) => {
  id = String(id);
  const n = (counts.get(id) || 0) - 1;
  if (n <= 0) counts.delete(id);
  else counts.set(id, n);
};

export const isOnline = (id) => counts.has(String(id));

export const onlineCount = () => counts.size;