export type ArrayElement<T> = T extends (infer E)[] ? E : never;
export type MaybeArray<T> = T extends any[] ? T[number] : T;
