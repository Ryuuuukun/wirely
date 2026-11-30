export class UIEntityImpl {
    constructor(id, components, children) {
        this.id = id || crypto.randomUUID();
        this.children = new Map(children
            .map(child => [child.id, child.entity]));
        this.components = new Map(components
            .map(component => [component.tag, component]));
    }

    has(tag) {
        return this.components.has(tag);
    }

    add(component) {
        this.components.set(component.tag, component);
    }

    get(tag) {
        return this.components.get(tag)?.value;
    }

    remove(tag) {
        this.components.delete(tag);
    }
}

export function UIEntity(schema) {
    return (...args) => {
        const reference = schema(...args);
        const id = reference.id;
        const children = reference.children || [];
        const components = reference.components || [];

        return new Proxy(new UIEntityImpl(id, components, children), {
            set(target, prop, value) {
                if (prop in target) {
                    target[prop] = value;
                    return true;
                }

                target.components.get(prop).value = value;
                return true;
            },
            get(target, prop) {
                if (typeof prop === 'symbol' || prop.startsWith?.('__v_') || prop in target) {
                    return typeof target[prop] === 'function' ? target[prop].bind(target) : target[prop];
                }

                return target.get(prop);
            }
        });
    };
}