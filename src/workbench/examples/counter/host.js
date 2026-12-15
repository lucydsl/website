// Every `use` import comes from here, whatever its path.
export const increment = (context) => (context.count ?? 0) + 1;

// The context the machine is created with.
export const context = { count: 0 };
