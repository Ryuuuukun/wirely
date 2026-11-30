import {UIComponent} from "@/lib2/uiecs/component.js";

export const Draw = UIComponent({ schema: call => call, tag: 'draw' });

export class DrawSystem {
    constructor() {
        this.id = 'draw-system';
    }

    update(engine, delta) {
        engine.ctx.resetTransform();
        engine.ctx.clearRect(0, 0, engine.cnv.width, engine.cnv.height);

        engine.ctx.translate(engine.context.transform.dx, engine.context.transform.dy);
        engine.ctx.scale(engine.context.transform.scale, engine.context.transform.scale);

        engine.pool.forEach(entity => {
            entity.draw?.(entity, engine.ctx, engine.cnv, delta, engine.context);
        });
    }
}