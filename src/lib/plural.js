// `3 files`, `1 file`
export default function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}
