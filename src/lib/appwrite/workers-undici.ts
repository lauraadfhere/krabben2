export const fetch = globalThis.fetch.bind(globalThis);
export const FormData = globalThis.FormData;
export const File = globalThis.File;

export class Agent {
  constructor() {
    throw new Error('Custom Undici agents are not supported in Cloudflare Workers.');
  }
}
