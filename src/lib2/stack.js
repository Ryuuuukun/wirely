import {UIEntity} from "@/lib2/uiecs/entity.js";
import {Draw} from "@/lib2/uiecs/systems/draw.js";
import {Index, Parent} from "@/lib2/uiecs/engine.js";
import {Shape} from "@/lib2/uiecs/systems/event.js";

export const StackStyle = {
    logParam: 0.6,
    logBase: 5,
    minAlpha: 0.05,
    baseSpace: 40
};

export class StackSystem {
    constructor() {
        this.id = 'stack-system';
        this.stack = UIEntity(() => ({
            components: [
                Index(-10),
                Parent(),

                Shape(() => false),
                Draw((e, ctx, cnv, delta, context) => {
                    ctx.save();
                    ctx.resetTransform();

                    const { scale, dx, dy } = context.transform;

                    const logScale = Math.log(StackStyle.logParam / scale) / Math.log(StackStyle.logBase);
                    const logFloor = Math.floor(logScale);

                    const step1 = StackStyle.baseSpace * Math.pow(StackStyle.logBase, logFloor) * scale;
                    const step2 = step1 * StackStyle.logBase;

                    const progress = logScale - logFloor;
                    const alpha1 = 1 - progress;
                    const alpha2 = progress;

                    const grid = (step, multiplier) => {
                        if (multiplier < StackStyle.minAlpha || step < 2) return;

                        const startx = ((dx % step) + step) % step;
                        const starty = ((dy % step) + step) % step;
                        const radius = 1 * multiplier + 1;

                        ctx.fillStyle = `rgba(255, 255, 255, ${0.15 * multiplier})`;
                        ctx.beginPath();

                        for (let x = startx; x < cnv.width; x += step) {
                            for (let y = starty; y < cnv.height; y += step) {
                                ctx.moveTo(x + radius, y); // +radius убирает лишнюю линию от центра к краю дуги
                                ctx.arc(x, y, radius, 0, 2 * Math.PI);
                            }
                        }
                        ctx.fill();
                    };

                    grid(step1, alpha1);
                    grid(step2, alpha2);

                    ctx.restore();
                })
            ]
        }))();
    }

    init(engine) {
        engine.addEntity(this.stack);
    }

    dispose(engine) {
        engine.removeEntity(this.stack.id);
    }
}
