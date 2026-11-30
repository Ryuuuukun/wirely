import {UIComponent} from "@/lib2/uiecs/component.js";

export const Follow = UIComponent({ schema: (dx = 0, dy = 0) => ({ dx, dy }), tag: 'follow' });

export class FollowSystem {
    constructor() {
        this.id = 'follow-system';
    }

    update(engine, delta) {
        engine.pool.forEach(entity => {
            if (entity.has('follow')) {
                const parent = engine.parent.get(entity.id);

                if (parent) {
                    entity.position.x = parent.position.x + entity.follow.dx;
                    entity.position.y = parent.position.y + entity.follow.dy;
                }
            }
        });
    }
}