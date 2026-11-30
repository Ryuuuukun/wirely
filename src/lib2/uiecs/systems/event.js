import {UIComponent} from "@/lib2/uiecs/component.js";
import {UIEntity} from "@/lib2/uiecs/entity.js";
import {Draw} from "@/lib2/uiecs/systems/draw.js";
import {Index} from "@/lib2/uiecs/engine.js";

export const Position = UIComponent({ schema: (x, y) => ({ x, y }), tag: 'position' });
export const Size = UIComponent({ schema: (x, y) => ({ x, y }), tag: 'size' })

export const Shape = UIComponent({ schema: callback => callback, tag: 'shape' });
export const RectShape = () => Shape((entity, event) => {
    return Math.abs(entity.position.x - event.mouseX) <= entity.size.x / 2 &&
        Math.abs(entity.position.y - event.mouseY) <= entity.size.y / 2;
});
export const CircleShape = () => Shape((entity, event) => {
    const dx = entity.position.x - event.mouseX;
    const dy = entity.position.y - event.mouseY;

    return dx * dx + dy * dy <= entity.size.x * entity.size.x;
});

const StateEvent = (tag, state = false) => UIComponent({ schema: () => state, tag });
const CallbackEvent = (tag) => UIComponent({ schema: callback => callback, tag });

export const onClick = CallbackEvent('click');

export const isPressed = StateEvent('pressed');
export const onPressOn = CallbackEvent('presson');
export const onPressOff = CallbackEvent('pressoff');

export const isHover = StateEvent('hover');
export const onHoverOn = CallbackEvent('hoveron');
export const onHoverOff = CallbackEvent('hoveroff');

export const isSelect = StateEvent('select');
export const onSelectOn = CallbackEvent('selecton');
export const onSelectOff = CallbackEvent('selectoff');

export const isDrag = StateEvent('drag');
export const onDragOn = CallbackEvent('dragon');
export const onDragOff = CallbackEvent('dragoff');
export const onDragMove = CallbackEvent('dragmove');

export function convertCoordinates(canvas, transform, x, y) {
    const rect = canvas.getBoundingClientRect();
    const canvasX = x - rect.left;
    const canvasY = y - rect.top;

    return {
        x: (canvasX - transform.dx) / transform.scale,
        y: (canvasY - transform.dy) / transform.scale,
    };
}

export function revertCoordinates(canvas, transform, x, y) {
    const rect = canvas.getBoundingClientRect();
    const canvasX = x * transform.scale + transform.dx;
    const canvasY = y * transform.scale + transform.dy;

    return {
        x: canvasX + rect.left,
        y: canvasY + rect.top,
    };
}

const stripePattern = (() => {
    const pCanvas = document.createElement('canvas');
    const pCtx = pCanvas.getContext('2d');
    const size = 16; // Размер тайла (влияет на ширину полос)
    pCanvas.width = size;
    pCanvas.height = size;

    pCtx.strokeStyle = 'rgb(56 106 215 / 0.25)';
    pCtx.lineWidth = 4;

    pCtx.beginPath();
    pCtx.moveTo(-size / 2, size / 2);
    pCtx.lineTo(size / 2, size * 1.5);

    pCtx.moveTo(0, 0);
    pCtx.lineTo(size, size);

    pCtx.moveTo(size / 2, -size / 2);
    pCtx.lineTo(size * 1.5, size / 2);
    pCtx.stroke();

    return pCtx.createPattern(pCanvas, 'repeat');
})();

export class EventSystem {
    static _expandEvent(engine, event) {
        const { x, y } = convertCoordinates(engine.cnv, engine.context.transform, event.clientX, event.clientY);
        event.mouseX = x;
        event.mouseY = y;
    }

    constructor() {
        this.id = 'event-system';
        this.area = UIEntity(() => ({
            components: [
                Position(0, 0),
                Size(0, 0),

                Index(-5),

                Shape(() => false),
                Draw(function (e, ctx, cnv) {
                    ctx.save();
                    ctx.resetTransform();

                    ctx.fillStyle = stripePattern;
                    ctx.fillRect(e.position.x, e.position.y, e.size.x, e.size.y);

                    ctx.strokeStyle = '#386AD7';
                    ctx.lineWidth = 4;
                    ctx.setLineDash([10, 5]);
                    ctx.lineDashOffset = performance.now() / 50;

                    ctx.strokeRect(e.position.x, e.position.y, e.size.x, e.size.y);

                    ctx.fillStyle = '#386AD7';

                    ctx.beginPath();
                    ctx.arc(e.position.x, e.position.y, 6, 0, 2 * Math.PI);
                    ctx.moveTo(e.position.x, e.position.y + e.size.y);
                    ctx.arc(e.position.x, e.position.y + e.size.y, 6, 0, 2 * Math.PI);
                    ctx.moveTo(e.position.x + e.size.x, e.position.y);
                    ctx.arc(e.position.x + e.size.x, e.position.y, 6, 0, 2 * Math.PI);
                    ctx.moveTo(e.position.x + e.size.x, e.position.y + e.size.y);
                    ctx.arc(e.position.x + e.size.x, e.position.y + e.size.y, 6, 0, 2 * Math.PI);

                    ctx.fill();

                    ctx.restore();
                })
            ]
        }))();
    }

    init(engine) {
        this.controller = new AbortController();

        // click event
        document.addEventListener('mousedown', event => {
            if (document.elementFromPoint(event.clientX, event.clientY) !== engine.cnv || !engine.context.eventsCan.click) return;

            EventSystem._expandEvent(engine, event);

            const entity = engine.pool.findLast(entity => entity.shape(entity, event));
            if (entity) {
                entity.click?.(entity, event);
            }
        }, { signal: this.controller.signal });

        // press event
        this.pressedEntity = null;
        document.addEventListener('mousedown', event => {
            if (document.elementFromPoint(event.clientX, event.clientY) !== engine.cnv || !engine.context.eventsCan.press) return;

            EventSystem._expandEvent(engine, event);

            const entity = engine.pool.findLast(entity => entity.shape(entity, event));
            if (entity) {
                if (entity.index.tobottom) engine._pushBranchToBottom(entity.id);

                entity.pressed = true;
                entity.presson?.(entity, event);

                this.pressedEntity = entity;
            }
        }, { signal: this.controller.signal });
        document.addEventListener('mouseup', event => {
            if (!engine.context.eventsCan.press || !this.pressedEntity) return;

            EventSystem._expandEvent(engine, event);

            this.pressedEntity.pressed = false;
            this.pressedEntity.pressoff?.(this.pressedEntity, event);

            this.pressedEntity = null;
        }, { signal: this.controller.signal });

        // hover event
        document.addEventListener('mousemove', event => {
            if (!engine.context.eventsCan.hover) return;

            EventSystem._expandEvent(engine, event);

            engine.pool.forEach(entity => {
                if (entity.hover === undefined) return;

                const inside = entity.shape(entity, event);
                if (inside !== entity.hover) {
                    entity.hover = inside;
                    entity.get(inside ? 'hoveron' : 'hoveroff')?.(entity, event);
                }
            });
        }, { signal: this.controller.signal });

        // drag event
        this.pressed = false;
        this.lastMouseMoveX = null;
        this.lastMouseMoveY = null;
        document.addEventListener('mousedown', event => {
            if (document.elementFromPoint(event.clientX, event.clientY) !== engine.cnv || !engine.context.eventsCan.drag) return;

            if (event.button === 0) this.pressed = true;
        }, { signal: this.controller.signal });
        document.addEventListener('mouseup', event => {
            if (!engine.context.eventsCan.drag) return;

            EventSystem._expandEvent(engine, event);

            this.pressed = false;
            this.selected.forEach(entity => {
                entity.drag = false;
                entity.dragoff?.(entity, event);
            });
        }, { signal: this.controller.signal });
        document.addEventListener('mousemove', event => {
            if (!engine.context.eventsCan.drag) return;

            EventSystem._expandEvent(engine, event);

            if (!this.lastMouseMoveX) this.lastMouseMoveX = event.mouseX;
            if (!this.lastMouseMoveY) this.lastMouseMoveY = event.mouseY;
            event.mouseDX = event.mouseX - this.lastMouseMoveX;
            event.mouseDY = event.mouseY - this.lastMouseMoveY;

            if (this.pressed) {
                this.selected.forEach(entity => {
                    if (entity.drag === undefined) return;

                    if (!entity.drag) entity.dragon?.(entity, event);
                    entity.drag = true;

                    entity.dragmove?.(entity, event);
                });
            }

            this.lastMouseMoveX = event.mouseX;
            this.lastMouseMoveY = event.mouseY;
        }, { signal: this.controller.signal });

        // select event
        this.selected = new Set();
        this.selecting = false;
        document.addEventListener('mousedown', event => {
            if (document.elementFromPoint(event.clientX, event.clientY) !== engine.cnv || !engine.context.eventsCan.select) return;

            EventSystem._expandEvent(engine, event);

            const entity = engine.pool.findLast(entity => entity.has('select') && entity.shape(entity, event));
            if (entity) {
                if (entity.index.tobottom) engine._pushBranchToBottom(entity.id);

                if (!event.shiftKey && !entity.select) {
                    this._clearSelected(event);
                }

                event.shiftKey ?
                    entity.select = !entity.select :
                    entity.select = true;

                entity.select ?
                    this.selected.add(entity) :
                    this.selected.delete(entity);

                entity.get(entity.select ? 'selecton' : 'selectoff')?.(entity, event);
            } else {
                this._clearSelected(event);

                if (!this.selecting) {
                    this.area.position.x = event.clientX;
                    this.area.position.y = event.clientY;
                    this.area.size.x = 0;
                    this.area.size.y = 0;

                    engine.addEntity(this.area);
                    this.selecting = true;
                }
            }
        }, { signal: this.controller.signal });
        document.addEventListener('mouseup', event => {
            if (this.selecting) {
                this.selecting = false;
                engine.removeEntity(this.area.id);

                EventSystem._expandEvent(engine, event);

                engine.pool.forEach(entity => {
                    if (!entity.has('element')) return;

                    const pos = entity.position;
                    if (pos) {
                        const { x: _x, y: _y } = this.area.position;
                        const { x: sx, y: sy } = this.area.size;
                        const { x, y } = revertCoordinates(engine.cnv, engine.context.transform, pos.x, pos.y);

                        const minX = Math.min(_x, _x + sx);
                        const maxX = Math.max(_x, _x + sx);
                        const minY = Math.min(_y, _y + sy);
                        const maxY = Math.max(_y, _y + sy);

                        if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
                            this.selected.add(entity);
                            entity.select = true;
                            entity.selecton?.(entity, event);
                        }
                    }
                });
            }
        }, { signal: this.controller.signal });
        document.addEventListener('mousemove', event => {
            if (this.selecting) {
                this.area.size.x = event.clientX - this.area.position.x;
                this.area.size.y = event.clientY - this.area.position.y;
            }
        }, { signal: this.controller.signal });
    }

    dispose() {
        this.controller.abort();
        this.selected.clear();
    }

    _clearSelected(event) {
        this.selected.forEach(entity => {
            entity.select = false;
            entity.selectoff?.(entity, event);
        });
        this.selected.clear();
    }
}