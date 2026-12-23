/** Like crypto.randomUUID, which browsers only offer on https and localhost. This also works when testing on a phone over Wi-Fi. */
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
