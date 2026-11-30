import { UIComponent } from "@/lib2/uiecs/component.js";

export const Tick = UIComponent({ schema: call => call, tag: 'tick' });

export class TickSystem {
    constructor() {
        this.id = 'tick-system';
    }

    update(engine, delta) {
        engine.pool.forEach(entity => {
            entity.tick?.(entity, delta);
        });
    }
}