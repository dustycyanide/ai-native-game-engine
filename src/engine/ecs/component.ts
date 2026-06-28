export type ComponentData = object;

export type ComponentType<TData extends ComponentData = ComponentData> = {
  readonly kind: "component";
  readonly name: string;
  readonly __data?: TData;
};

export type ComponentKey<TData extends ComponentData = ComponentData> =
  | string
  | ComponentType<TData>;

export function defineComponent<TData extends ComponentData>(
  name: string
): ComponentType<TData> {
  if (name.trim().length === 0) {
    throw new Error("Component name is required.");
  }

  return Object.freeze({
    kind: "component",
    name
  }) as ComponentType<TData>;
}

export function componentName(key: ComponentKey): string {
  return typeof key === "string" ? key : key.name;
}
