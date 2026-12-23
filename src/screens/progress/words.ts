export const SMALL = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];

/** "Seven sessions", with numerals above twenty. */
export const countWords = (n: number) => `${SMALL[n] ?? n} ${n === 1 ? 'session' : 'sessions'}`;

export function dayWords(timestamp: string): string {
  const d = new Date(timestamp);
  const year = d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year });
}
