// The playground's address: what's in the editor, written into the URL's
// hash so a link opens it again. Used in the browser (the workbench) and in
// Node (the docs' "Open in the playground" links), so only what both have.
//
//   #example=toggle            one of the examples, by id
//   #lucy=<b64>&host=<b64>     source of your own (base64url, UTF-8)

export interface Source {
  lucy: string;
  host: string;
}

function toBase64Url(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): string {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

export function encodeSource({ lucy, host }: Source): string {
  const params = [`lucy=${toBase64Url(lucy)}`];
  if (host.trim()) params.push(`host=${toBase64Url(host)}`);
  return params.join('&');
}

// What a hash asks for: an example's id, some source, or nothing usable.
export function decodeHash(hash: string): { example: string } | Source | undefined {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const example = params.get('example');
  if (example) return { example };
  const lucy = params.get('lucy');
  if (lucy === null) return undefined;
  try {
    const host = params.get('host');
    return { lucy: fromBase64Url(lucy), host: host ? fromBase64Url(host) : '' };
  } catch {
    return undefined;
  }
}
