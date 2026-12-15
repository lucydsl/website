// `type` is sent with the DOM input event as its data.
export const inputValue = (context, event) => event.data.target.value;

export const context = { draft: 'Carve the pumpkin' };
