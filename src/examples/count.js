// The function counter.lucy uses: the count after one more click.
export function increment(context) {
  return (context.count ?? 0) + 1;
}
