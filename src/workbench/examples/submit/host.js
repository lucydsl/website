// The :symbols the machine names, supplied when it's created.
// Send `submit` with some data to get past the guard.

export function canSubmit(context, event) {
  return Boolean(event.data);
}

export function thank(context, event) {
  console.log(`Thanks, ${event.data}!`);
}
