/**
 * Context menu engine.
 *
 * Menus are data: every surface registers a definition and the renderer
 * (Radix DropdownMenu) draws it. Actions are ordinary functions, so the same
 * definition powers keyboard, touch and nested (submenu) navigation.
 */

export interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  shortcut?: string;
  variant?: "default" | "danger";
  disabled?: boolean;
  checked?: boolean;
  separatorBefore?: boolean;
  submenu?: MenuItem[];
  onSelect?: () => void | Promise<void>;
}

export interface MenuDefinition<C = unknown> {
  id: string;
  /** Return an empty array to hide the trigger's menu entirely. */
  items: (context: C) => MenuItem[];
}

export class ContextMenuEngine {
  private definitions = new Map<string, MenuDefinition<never>>();
  private listeners = new Set<() => void>();

  register<C>(definition: MenuDefinition<C>): () => void {
    this.definitions.set(definition.id, definition as MenuDefinition<never>);
    this.notify();
    return () => {
      this.definitions.delete(definition.id);
      this.notify();
    };
  }

  has(id: string): boolean {
    return this.definitions.has(id);
  }

  resolve<C>(id: string, context: C): MenuItem[] {
    const definition = this.definitions.get(id) as MenuDefinition<C> | undefined;
    return definition ? definition.items(context) : [];
  }

  list(): string[] {
    return [...this.definitions.keys()];
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of [...this.listeners]) listener();
  }
}

/** Removes separators that would render at the top or bottom of a menu. */
export function normalizeMenuItems(items: MenuItem[]): MenuItem[] {
  const visible = items.filter((item) => item.label);
  return visible.map((item, index) => ({
    ...item,
    separatorBefore: index === 0 ? false : item.separatorBefore,
    ...(item.submenu ? { submenu: normalizeMenuItems(item.submenu) } : {}),
  }));
}
