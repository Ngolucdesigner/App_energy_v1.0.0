export function useClientOnlyValue<T>(client: T, server: T): T {
  return server;
} 