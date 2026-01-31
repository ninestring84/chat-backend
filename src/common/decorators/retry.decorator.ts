export function Retry(options: { attempts: number; delay: number }) {
  return function <T>(
    _target: any,
    _property: string,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value as (...args: any[]) => Promise<T>;

    descriptor.value = async function (...args: any[]): Promise<T> {
      let lastError: unknown;

      for (let i = 0; i < options.attempts; i++) {
        try {
          return await originalMethod.apply(this, args);
        } catch (error) {
          lastError = error;

          await new Promise((resolve) => setTimeout(resolve, options.delay));
        }
      }

      throw lastError;
    };

    return descriptor;
  };
}
