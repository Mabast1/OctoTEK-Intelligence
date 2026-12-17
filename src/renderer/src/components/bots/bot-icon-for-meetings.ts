// Colleagues whose Meetings tab opened this session: their call tile shows the same drawing as their
// Slack icon, so it is drawn for them with or without a connector, and kept current for the session.
const wanted = new Set<string>();
// Told when a drawing reached its host, so a Meetings tab can send it on to the meeting service.
const listeners = new Set<(key: string) => void>();

export function wantIconForMeetings(key: string): void {
  wanted.add(key);
}

export function iconWantedForMeetings(key: string): boolean {
  return wanted.has(key);
}

export function iconUploaded(key: string): void {
  listeners.forEach((listener) => listener(key));
}

/** Runs `onUploaded` each time a new drawing for `key` reaches its host, until the returned stop. */
export function onIconUploaded(
  key: string,
  onUploaded: () => void,
): () => void {
  const listener = (uploaded: string): void => {
    if (uploaded === key) {
      onUploaded();
    }
  };
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
