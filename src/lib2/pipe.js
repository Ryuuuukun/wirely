import {UIComponent} from "@/lib2/uiecs/component.js";
import {UIEntity} from "@/lib2/uiecs/entity.js";
import {Index, Meta, Parent} from "@/lib2/uiecs/engine.js";
import {isDrag, isHover, isPressed, isSelect, Shape} from "@/lib2/uiecs/systems/event.js";
import {Draw} from "@/lib2/uiecs/systems/draw.js";
import {Tick} from "@/lib2/uiecs/systems/tick.js";
import {Entity} from "@/lib/ecs.js";

export const PipeStyle = {
    dotSize: 5,

    defaultLineWidth: 4,
    aberrationLineWidth: 4,

    defaultBackgroundColor: '#000000',
    aberrationBackgroundColor: '#000000',

    defaultStrokeColor: '#6c6c6c',
    aberrationStrokeColor: '#244fac'
};

export const PipeMarker = UIComponent({ tag: 'pipe' });

function Point(x, y) {
    return { x, y };
}

export const Pipe = UIEntity(({ start, end, posstart, posend }) => ({
    components: [
        PipeMarker(),
        Meta({
            start,
            end,
            posstart,
            posend,
            route: []
        }),

        Index(-2, false),

        isPressed(),
        isHover(),
        isSelect(),
        isDrag(),

        Draw(function (e, ctx, cnv) {
            const start = e.meta.start;
            const end = e.meta.end;

            const state = start?.parent.state || false;
            const style = start?.parent.meta.style;

            const route = e.meta.route;

            ctx.save();

            ctx.beginPath();
            ctx.moveTo(route[0].x, route[0].y);
            for (let i = 1; i < route.length; ++i) {
                ctx.lineTo(route[i].x, route[i].y);
            }

            ctx.strokeStyle = (state && !e.select) ? style.activeStrokeColor2 : PipeStyle.defaultBackgroundColor;
            ctx.lineWidth = PipeStyle.defaultLineWidth;
            ctx.stroke();

            ctx.strokeStyle = PipeStyle.defaultStrokeColor;
            ctx.setLineDash([10, 10]);

            if (e.select) {
                ctx.strokeStyle = PipeStyle.aberrationStrokeColor;
            } else if (state) {
                ctx.strokeStyle = style.activeStrokeColor1;
            }

            if (e.select || state) {
                ctx.lineDashOffset = -performance.now() / 50;
            }

            ctx.stroke();

            if (state && !e.select) {
                ctx.strokeStyle = style.activeSocketColor;
            } else {
                ctx.strokeStyle = e.select ? PipeStyle.aberrationStrokeColor : PipeStyle.defaultStrokeColor;
            }
            ctx.setLineDash([]);
            ctx.fillStyle = 'black';

            for (let i = 0; i < route.length; ++i) {
                ctx.beginPath();
                ctx.arc(route[i].x, route[i].y, PipeStyle.dotSize, 0, Math.PI * 2);

                ctx.fill();
                ctx.stroke();
            }

            ctx.restore();
        }),
        Shape(function (e, event) {
            const route = e.meta.route;
            const distance = (a, b) => {
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const length = dx * dx + dy * dy;
                const t = length === 0 ? 0 : Math.max(0, Math.min(1,
                    ((event.mouseX - a.x) * dx + (event.mouseY - a.y) * dy) / length
                ));

                const x = a.x + t * dx;
                const y = a.y + t * dy;
                const dx2 = event.mouseX - x;
                const dy2 = event.mouseY - y;

                return dx2 * dx2 + dy2 * dy2;
            };

            for (let i = 1; i < route.length; ++i) {
                if (distance(route[i - 1], route[i]) <= 36) return true;
            }

            return false;
        }),
        Tick(function (e, delta) {
            const start = e.meta.start?.position || e.meta.posstart;
            const end = e.meta.end?.position || e.meta.posend;

            const offset = 30;

            if (start.x + offset * 2 < end.x || (end.x > start.x && Math.abs(start.y - end.y) < 100)) {
                if (Math.abs(start.y - end.y) < 10e-2) {
                    e.meta.route = [start, end];
                } else {
                    e.meta.route = [start, Point((start.x + end.x) / 2, start.y), Point((start.x + end.x) / 2, end.y), end];
                }
            } else {
                if (Math.abs(start.y - end.y) >= 100) {
                    e.meta.route = [
                        start,
                        Point(start.x + offset, start.y),
                        Point(start.x + offset, (start.y + end.y) / 2),
                        Point(end.x   - offset, (start.y + end.y) / 2),
                        Point(end.x   - offset, end.y),
                        end
                    ];
                } else {
                    e.meta.route = [
                        start,
                        Point(start.x + offset, start.y),
                        Point(start.x + offset, Math.min(start.y, end.y) - 80),
                        Point(end.x   - offset, Math.min(start.y, end.y) - 80),
                        Point(end.x   - offset, end.y),
                        end
                    ];
                }
            }
        })
    ]
}));