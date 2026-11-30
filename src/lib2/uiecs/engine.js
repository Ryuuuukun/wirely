import {UIComponent} from "@/lib2/uiecs/component.js";

export const Meta = UIComponent({
    schema: obj => ({
        ...obj
    }),
    tag: 'meta'
});
export const Index = UIComponent({
    schema: (value, tobottom = true) => ({
        listener: undefined,
        value,
        tobottom,
        set(value) {
            this.value = value;
            this.listener?.();
        },
        get() {
            return this.value;
        }
    }),
    tag: 'index'
});
export const Parent = UIComponent({
    schema: parent => parent,
    tag: 'parent'
});

export class UIEngine {
    constructor(ctx, cnv) {
        this.ctx = ctx;
        this.cnv = cnv;
        this.context = {
            transform: {
                scale: 1,
                dx:    0,
                dy:    0
            },
            eventsCan: {
                click:  true,
                press:  true,
                hover:  true,
                select: true,
                drag:   true
            }
        };

        this.entities = new Map();
        this.systems = new Map();
        this.parent = new Map();
        this.pool = [];

        this.flushEntities = new Set();
        this.flushSystems = new Set();
        this.needSort = false;

        this.running = false;
        this.frameId = null;
    }

    addEntity(entity) {
        if (!this.entities.has(entity.id)) {
            this.entities.set(entity.id, entity);
            this.pool.push(entity);

            entity.children.forEach(child => {
                this._addEntity(child, entity);
            });

            entity.index.listener = () => this.needSort = true;
            this._topologicalSort();
        }
    }

    _addEntity(entity, parent) {
        if (!this.entities.has(entity.id)) {
            this.entities.set(entity.id, entity);
            this.parent.set(entity.id, parent);
            this.pool.push(entity);

            if (entity.has('parent')) entity.parent = parent;

            entity.index.listener = () => this.needSort = true;
            entity.children.forEach(child => {
                this._addEntity(child, entity)
            });
        }
    }

    removeEntity(id) {
        if (this.entities.has(id)) {
            this.flushEntities.add(id);
        }
    }

    _removeEntity(id) {
        if (this.entities.has(id)) {
            const entity = this.entities.get(id);
            this.entities.delete(id);
            this.parent.delete(id);
            this.pool = this.pool.filter(e => e.id !== id);

            entity.children?.forEach(child => {
                this._removeEntity(child.id);
            });
        }
    }

    getEntities(predicate) {
        return [...this.entities.values()].filter(predicate);
    }

    addSystem(system) {
        if (!this.systems.has(system.id)) {
            this.systems.set(system.id, system);
        }
    }

    removeSystem(id) {
        if (this.systems.has(id)) {
            this.flushSystems.add(id);
        }
    }

    _removeSystem(id) {
        const system = this.systems.get(id);
        if (system) {
            system.dispose?.();
            this.systems.delete(id);
        }
    }

    update(delta) {
        this.systems.forEach(system => {
            system.update?.(this, delta);
        });
        this._flushEntities();
        this._flushSystems();
        if (this.needSort) {
            this._topologicalSort();
            this.needSort = false;
        }
    }

    _pushBranchToBottom(id) {
        let root = this.entities.get(id);
        if (!root) return;

        while (this.parent.has(root.id)) {
            root = this.parent.get(root.id);
        }

        const branchIds = new Set();
        const collectBranch = (entity) => {
            branchIds.add(entity.id);
            entity.children?.forEach(child => {
                if (this.entities.has(child.id)) {
                    collectBranch(child);
                }
            });
        };
        collectBranch(root);

        const others = [];
        const branch = [];

        for (const entity of this.pool) {
            if (branchIds.has(entity.id)) {
                branch.push(entity);
            } else {
                others.push(entity);
            }
        }

        this.pool = [...others, ...branch];
    }

    _topologicalSort() {
        const sorted = [];
        const visited = new Set();

        const getIndex = (entity) => entity.index?.get?.() ?? 0;

        const visit = (entity) => {
            if (visited.has(entity.id)) return;
            visited.add(entity.id);

            sorted.push(entity);

            if (entity.children && entity.children.size > 0) {
                const sortedChildren = [...entity.children.values()].sort((a, b) => getIndex(a) - getIndex(b));
                for (const child of sortedChildren) {
                    if (this.entities.has(child.id)) {
                        visit(child);
                    }
                }
            }
        };

        const roots = [];
        for (const entity of this.entities.values()) {
            if (!this.parent.has(entity.id)) {
                roots.push(entity);
            }
        }
        roots.sort((a, b) => getIndex(a) - getIndex(b));

        for (const root of roots) {
            visit(root);
        }

        this.pool = sorted;
    }

    _flushEntities() {
        if (this.flushEntities.size > 0) {
            this.flushEntities.forEach(id => this._removeEntity(id));
            this.flushEntities.clear();

            this._topologicalSort();
        }
    }

    _flushSystems() {
        if (this.flushSystems.size > 0) {
            this.flushSystems.forEach(id => this._removeSystem(id));
            this.flushSystems.clear();
        }
    }

    launch() {
        if (this.running) return;

        this.running = true;
        this.frameId = null;

        let timestamp = performance.now();
        const frame = (time) => {
            this.update(time - timestamp);
            timestamp = time;

            if (this.running) {
                this.frameId = requestAnimationFrame(frame);
            }
        };

        this.systems.forEach(system => system.init?.(this));
        this.frameId = requestAnimationFrame(frame);
    }

    dispose() {
        this.running = false;
        cancelAnimationFrame(this.frameId);
        this.frameId = null;

        this.systems.forEach(system => system.dispose?.(this));

        this.systems.clear();
        this.entities.clear();
        this.parent.clear();
    }
}