import {UIEntity} from "@/lib2/uiecs/entity.js";
import {
    CircleShape,
    isDrag,
    isHover,
    isPressed,
    isSelect, onClick, onDragMove, onHoverOff, onHoverOn, onPressOff, onPressOn,
    Position,
    RectShape,
    Size
} from "@/lib2/uiecs/systems/event.js";
import {Index, Meta, Parent} from "@/lib2/uiecs/engine.js";
import {Draw} from "@/lib2/uiecs/systems/draw.js";
import {UIComponent} from "@/lib2/uiecs/component.js";
import {Follow} from "@/lib2/uiecs/systems/follow.js";
import {Animate, NumberAnimate} from "@/lib2/uiecs/systems/anime.js";
import {Tick} from "@/lib2/uiecs/systems/tick.js";

export const SocketMarker = UIComponent({ schema: type => ({ type }), tag: 'socket' });

export const Socket = UIEntity((type, x, y) => ({
    components: [
        SocketMarker(type),

        CircleShape(),
        Position(x, y),
        Size(8, 8),

        Follow(type === 'in' ? -40 : 40, 0),
        Index(0),
        Parent(),

        Animate({
            size: new NumberAnimate(1)
        }),

        onHoverOn(entity => entity.animate.get('size').to({ to: 1.5 })),
        onHoverOff(entity => entity.animate.get('size').to({ to: 1 })),

        isPressed(),
        isHover(),
        isSelect(),
        isDrag(),

        Tick(function (entity, delta) {
            const size = entity.animate.get('size');

            entity.size.x = 8 * size.value;
            entity.size.y = 8 * size.value;
        }),
        Draw(function (e, ctx, cnv) {
            ctx.save();

            const state = e.parent.state;
            const style = e.parent.meta.style;

            if (e.hover) {
                ctx.fillStyle = style.hoverSocketColor;
            } else if (state) {
                ctx.fillStyle = style.activeSocketColor;
            } else {
                ctx.fillStyle = style.defaultSocketColor;
            }

            ctx.beginPath();
            ctx.arc(e.position.x, e.position.y, e.size.x, 0, Math.PI * 2, false);
            ctx.fill();

            ctx.font = '12px JetBrains Mono';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.textAlign = 'center';

            ctx.fillText(e.socket.type, e.position.x + e.size.x * (e.socket.type === 'in' ? -2 : 2), e.position.y - e.size.y);

            ctx.restore();
        })
    ]
}));

export const DefaultStyle = {
    space: 8,

    defaultSocketColor: '#6c6c6c',
    activeSocketColor: '#386AD7',
    hoverSocketColor: '#386AD7',

    lineWidth0: 4,
    lineWidth1: 4,
    lineWidth2: 4,

    defaultBackgroundColor: '#000000',
    activeBackgroundColor: '#445C54',

    defaultStrokeColor1: '#080808',
    activeStrokeColor1: '#334E54',

    defaultStrokeColor2: '#292929',
    activeStrokeColor2: '#445C54',

    aberrationWidth: 4,
    aberrationRadius: 6,

    aberrationColor1: '#386AD7',
    aberrationColor2: '#1F386E',
};

function buildLinesBlock(e, ctx, cnv) {
    const startx = e.position.x - e.size.x / 2;
    const starty = e.position.y - e.size.y / 2;

    const style = e.meta.style;
    const count = Math.floor(e.size.x / style.space);

    ctx.beginPath();
    for (let i = 0; i <= count; ++i) {
        ctx.moveTo(startx + i * style.space, starty);
        ctx.lineTo(startx + e.size.x, starty + e.size.y - i * style.space);
        ctx.moveTo(startx, starty + i * style.space);
        ctx.lineTo(startx + e.size.x - i * style.space, starty + e.size.y);
    }
}

function drawBaseShape(e, ctx, cnv, delta) {
    const startx = e.position.x - e.size.x / 2;
    const starty = e.position.y - e.size.y / 2;

    const style = e.meta.style;
    const state = e.state;

    ctx.save();

    // substrate
    if (state) {
        ctx.shadowColor = `${style.activeBackgroundColor}${Math.floor(255 * 0.5).toString(16)}`;
        ctx.shadowBlur = 75;
    }

    ctx.fillStyle = state ? style.activeBackgroundColor : style.defaultBackgroundColor;
    ctx.fillRect(startx, starty, e.size.x, e.size.y);

    ctx.shadowColor = 'transparent';

    // lines
    ctx.strokeStyle = state ? style.activeStrokeColor1 : style.defaultStrokeColor1;
    ctx.lineWidth = style.lineWidth2;

    buildLinesBlock(e, ctx, cnv);
    ctx.stroke();

    // outline
    ctx.strokeStyle = state ? style.activeStrokeColor2 : style.defaultStrokeColor2;
    ctx.lineWidth = style.lineWidth0;

    ctx.strokeRect(startx, starty, e.size.x, e.size.y);

    // pinned
    ctx.fillStyle = state ? style.activeStrokeColor2 : style.defaultStrokeColor2;

    ctx.beginPath();
    ctx.moveTo(startx, starty);
    ctx.arc(startx, starty, 5, 0, 2 * Math.PI);
    ctx.moveTo(startx + e.size.x, starty);
    ctx.arc(startx + e.size.x, starty, 5, 0, 2 * Math.PI);
    ctx.moveTo(startx, starty + e.size.y);
    ctx.arc(startx, starty + e.size.y, 5, 0, 2 * Math.PI);
    ctx.moveTo(startx + e.size.x, starty + e.size.y);
    ctx.arc(startx + e.size.x, starty + e.size.x, 5, 0, 2 * Math.PI);

    ctx.fill();

    ctx.restore();
}

function drawAberrationHover(e, ctx, cnv) {
    const startx = e.position.x - e.size.x / 2;
    const starty = e.position.y - e.size.y / 2;

    const style = e.meta.style;
    const size  = e.animate.get('size').value;
    const radius = style.aberrationRadius * (e.select ? 1 : size);

    ctx.save();

    ctx.fillStyle = style.aberrationColor1;

    ctx.beginPath();
    ctx.arc(startx, starty, radius, 0, Math.PI * 2);
    ctx.moveTo(startx + e.size.x, starty);
    ctx.arc(startx + e.size.x, starty, radius, 0, Math.PI * 2);
    ctx.moveTo(startx, starty + e.size.y);
    ctx.arc(startx, starty + e.size.y, radius, 0, Math.PI * 2);
    ctx.moveTo(startx + e.size.x, starty + e.size.y);
    ctx.arc(startx + e.size.x, starty + e.size.y, radius, 0, Math.PI * 2);

    ctx.fill();

    ctx.restore();
}

function drawAberrationSelect(e, ctx, cnv) {
    const startx = e.position.x - e.size.x / 2;
    const starty = e.position.y - e.size.y / 2;

    const style = e.meta.style;
    const state = e.state;

    const offset = 5 * (Math.sin(performance.now() / 1000) * 0.5 + 1);

    ctx.save();

    ctx.strokeStyle = style.defaultBackgroundColor;
    ctx.lineWidth = style.lineWidth0;
    ctx.strokeRect(startx, starty, e.size.x, e.size.y);


    ctx.strokeStyle = `${style.aberrationColor1}${Math.floor(255 * 0.75).toString(16)}`;
    ctx.lineDashOffset = performance.now() / 50;
    ctx.lineWidth = style.lineWidth0;
    ctx.setLineDash([15, 10]);

    ctx.strokeRect(startx, starty, e.size.x, e.size.y);

    drawAberrationHover(e, ctx, cnv);

    ctx.restore();
}

function drawName(e, ctx, cnv) {
    ctx.save();

    ctx.font = '16px JetBrains Mono';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.textAlign = 'center';

    ctx.fillText(e.meta.name, e.position.x, e.position.y + e.size.y / 2 + 20);

    ctx.restore();
}

function drawSymbol(e, ctx, cnv) {
    ctx.save();

    ctx.font = 'bold 28px JetBrains Mono';
    ctx.fillStyle = 'rgba(255, 255, 255, 1)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillText(e.meta.symbol, e.position.x, e.position.y);

    ctx.restore();
}


export const ElementMarker = UIComponent({ schema: type => ({ type }), tag: 'element' });

export const State = UIComponent({ schema: value => value, tag: 'state' });

export const Evaluate = UIComponent({
    schema: expr => ({
        expr,
        lastInput: false,
        output: false,
        time: 0,
        queue: [],
        history: [{ value: false, time: 0 }],
        active: false,
        remaining: 0,
        progress: 0,
        target: false,

        evaluate(entity, args = [], delta = 0) {
            const input = Boolean(args.length > 0 ? this.expr(args) : false);
            const dt = Math.max(0, Number(delta) || 0);
            this.time += dt;

            if (input !== this.lastInput) {
                this.lastInput = input;

                const duration = Math.max(0, Number(entity.meta.delay) || 0);
                this.queue.push({ value: input, due: this.time + duration, duration });
                this.history.push({ value: input, time: this.time });
            }

            while (this.queue.length && this.queue[0].due <= this.time) {
                this.output = this.queue.shift().value;
            }

            const duration = Math.max(0, Number(entity.meta.delay) || 0);
            const cutoff = this.time - duration;
            while (this.history.length > 1 && this.history[1].time <= cutoff) {
                this.history.shift();
            }

            this.active = this.queue.length > 0;
            if (this.active) {
                const next = this.queue[0];
                this.remaining = Math.max(0, next.due - this.time);
                this.progress = next.duration
                    ? Math.min(1, 1 - this.remaining / next.duration)
                    : 1;
                this.target = next.value;
            } else {
                this.remaining = 0;
                this.progress = this.output ? 1 : 0;
                this.target = this.output;
            }

            entity.state = this.output;
            return this.output;
        }
    }),
    tag: 'evaluate'
});


export function Element(config) {
    return UIEntity((x, y) => ({
        components: [
            ElementMarker(),
            Meta({
                name: config.name,
                type: config.type,
                style: config.style,
                delay: config.delay ?? 0,
                symbol: config.symbol,
                params: config.params
            }),

            State(),

            RectShape(),
            Position(x, y),
            Size(80, 80),

            Animate({
                size: new NumberAnimate(0)
            }),

            onHoverOn(entity => entity.animate.get('size').to({ to: 1 })),
            onHoverOff(entity => entity.animate.get('size').to({ to: 0 })),

            Index(0),

            isPressed(),
            isHover(),
            isSelect(),
            isDrag(),

            onDragMove((entity, event) => {
                entity.position.x += event.mouseDX;
                entity.position.y += event.mouseDY;
            }),

            Draw(function (e, ctx, cnv) {
                ctx.save();

                drawName(e, ctx, cnv);
                drawBaseShape(e, ctx, cnv);
                if (e.meta.symbol) drawSymbol(e, ctx, cnv);

                drawAberrationHover(e, ctx, cnv);
                if (e.select) drawAberrationSelect(e, ctx, cnv);

                ctx.restore();
            }),

            ...config.components()
        ],
        children: config.children()
    }));
}

export const Switch = Element({
    name: 'switch',
    type: 'SWITCH',
    style: {
        ...DefaultStyle,

        activeSocketColor: '#F3E26F',
        activeBackgroundColor: '#6B632B',
        activeStrokeColor1: '#E0CE51',
        activeStrokeColor2: '#6B632B'
    },
    components: () => [
        onClick(entity => entity.state = !entity.state),
    ],
    children: () => [
        {
            id: 'socket-out',
            entity: Socket('out', 0, 0)
        }
    ]
});

export const Button = Element({
    name: 'button',
    type: 'BUTTON',
    style: {
        ...DefaultStyle,

        activeSocketColor: '#F3E26F',
        activeBackgroundColor: '#6B632B',
        activeStrokeColor1: '#E0CE51',
        activeStrokeColor2: '#6B632B'
    },
    components: () => [
        onPressOn(entity => entity.state = true),
        onPressOff(entity => entity.state = false),
    ],
    children: () => [
        {
            id: 'socket-out',
            entity: Socket('out', 0, 0)
        }
    ]
});

export const Lamp = Element({
    name: 'lamp',
    type: 'LAMP',
    delay: 100,
    style: {
        ...DefaultStyle,

        activeSocketColor: '#F3E26F',
        activeBackgroundColor: '#6B632B',
        activeStrokeColor1: '#E0CE51',
        activeStrokeColor2: '#6B632B'
    },
    components: () => [
        Evaluate(args => args.every(e => e))
    ],
    children: () => [
        {
            id: 'socket-in',
            entity: Socket('in', 0, 0)
        }
    ]
});

export const AND = Element({
    name: 'and',
    type: 'GATE:AND',
    symbol: '&',
    delay: 100,
    style: {
        ...DefaultStyle,

        activeBackgroundColor: '#5EA475',
        activeStrokeColor1: '#457254',
        activeStrokeColor2: '#5EA475',
        activeSocketColor: '#74D393'
    },
    components: () => [
        Evaluate(args => args.every(e => e))
    ],
    children: () => [
        {
            id: 'socket-in',
            entity: Socket('in', 0, 0)
        },
        {
            id: 'socket-out',
            entity: Socket('out', 0, 0)
        }
    ]
});

export const OR = Element({
    name: 'or',
    type: 'GATE:OR',
    symbol: '|',
    delay: 100,
    style: {
        ...DefaultStyle,

        activeBackgroundColor: '#674C9E',
        activeStrokeColor1: '#4E4080',
        activeStrokeColor2: '#674C9E',
        activeSocketColor: '#9A74DE'
    },
    components: () => [
        Evaluate(args => args.some(e => e))
    ],
    children: () => [
        {
            id: 'socket-in',
            entity: Socket('in', 0, 0)
        },
        {
            id: 'socket-out',
            entity: Socket('out', 0, 0)
        }
    ]
});

export const NOT = Element({
    name: 'not',
    type: 'GATE:NOT',
    symbol: '~',
    delay: 100,
    style: {
        ...DefaultStyle,

        activeBackgroundColor: '#AA3274',
        activeStrokeColor1: '#9C125E',
        activeStrokeColor2: '#AA3274',
        activeSocketColor: '#DA1580'
    },
    components: () => [
        Evaluate(args => !args.some(e => e))
    ],
    children: () => [
        {
            id: 'socket-in',
            entity: Socket('in', 0, 0)
        },
        {
            id: 'socket-out',
            entity: Socket('out', 0, 0)
        }
    ]
});

export const XOR = Element({
    name: 'xor',
    type: 'GATE:XOR',
    symbol: '+',
    delay: 100,
    style: {
        ...DefaultStyle,

        activeBackgroundColor: '#2AA3A3',
        activeStrokeColor1: '#247C7C',
        activeStrokeColor2: '#2AA3A3',
        activeSocketColor: '#38CECE'
    },
    components: () => [
        Evaluate(args => args.reduce((a, b) => a ^ b, false))
    ],
    children: () => [
        {
            id: 'socket-in',
            entity: Socket('in', 0, 0)
        },
        {
            id: 'socket-out',
            entity: Socket('out', 0, 0)
        }
    ]
});

export const NAND = Element({
    name: 'nand',
    type: 'GATE:NAND',
    symbol: '!',
    delay: 100,
    style: {
        ...DefaultStyle,

        activeBackgroundColor: '#C7973F',
        activeStrokeColor1: '#99742F',
        activeStrokeColor2: '#C7973F',
        activeSocketColor: '#E5AD43'
    },
    components: () => [
        Evaluate(args => !args.every(e => e))
    ],
    children: () => [
        {
            id: 'socket-in',
            entity: Socket('in', 0, 0)
        },
        {
            id: 'socket-out',
            entity: Socket('out', 0, 0)
        }
    ]
});

function buildOutlineTimer(e, ctx, cnv) {
    const startx = e.position.x - e.size.x / 2;
    const starty = e.position.y - e.size.y / 2;

    const offsety1 = e.size.y / 6;
    const offsety2 = e.size.y / 3;
    const offsetx = e.size.x / 6;

    ctx.beginPath();
    ctx.moveTo(startx, starty);
    ctx.lineTo(startx, starty + offsety1);
    ctx.lineTo(startx + offsetx, starty + offsety2);
    ctx.lineTo(startx + offsetx, starty + e.size.y - offsety2);
    ctx.lineTo(startx, starty + e.size.y - offsety1);
    ctx.lineTo(startx, starty + e.size.y);
    ctx.lineTo(startx + e.size.x, starty + e.size.y);
    ctx.lineTo(startx + e.size.x, starty + e.size.y - offsety1);
    ctx.lineTo(startx + e.size.x - offsetx, starty + e.size.y - offsety2);
    ctx.lineTo(startx + e.size.x - offsetx, starty + offsety2);
    ctx.lineTo(startx + e.size.x, starty + offsety1);
    ctx.lineTo(startx + e.size.x, starty);
    ctx.closePath();
}

function drawTimerAberrationSelect(e, ctx, cnv) {
    const style = e.meta.style;

    ctx.save();

    buildOutlineTimer(e, ctx, cnv);

    ctx.strokeStyle = style.defaultBackgroundColor;
    ctx.lineWidth = style.lineWidth0;
    ctx.stroke();

    ctx.strokeStyle = `${style.aberrationColor1}${Math.floor(255 * 0.75).toString(16)}`;
    ctx.lineDashOffset = performance.now() / 50;
    ctx.lineWidth = style.lineWidth0;
    ctx.setLineDash([15, 10]);
    ctx.stroke();

    drawAberrationHover(e, ctx, cnv);

    ctx.restore();
}

function drawTimerBaseShape(e, ctx, cnv) {
    const startx = e.position.x - e.size.x / 2;
    const starty = e.position.y - e.size.y / 2;
    const style = e.meta.style;
    const timer = e.evaluate;
    const state = Boolean(timer?.output ?? e.state);

    ctx.save();

    buildOutlineTimer(e, ctx, cnv);
    ctx.save();
    ctx.clip();

    ctx.fillStyle = style.defaultBackgroundColor;
    ctx.fillRect(startx, starty, e.size.x, e.size.y);

    ctx.strokeStyle = style.defaultStrokeColor1;
    ctx.lineWidth = style.lineWidth1;

    buildLinesBlock(e, ctx, cnv);
    ctx.stroke();

    const TIMER_SEGMENTS = 10;

    const border = style.lineWidth0;
    const x = startx + border;
    const y = starty + border;
    const width = e.size.x - border * 2;
    const height = e.size.y - border * 2;
    const delay = Math.max(0, Number(e.meta.delay) || 0);
    const segmentHeight = height / TIMER_SEGMENTS;
    const gap = Math.min(2, segmentHeight / 4);

    const drawSegment = index => {
        const top = y + index * segmentHeight + gap / 2;

        ctx.fillStyle = style.activeBackgroundColor;
        ctx.fillRect(x, top, width, segmentHeight - gap);
    };

    const from = timer.time - delay;
    const history = timer.history || [];

    for (let i = 0; i < TIMER_SEGMENTS; ++i) {
        const segmentStart = from + i / TIMER_SEGMENTS * delay;
        const segmentEnd = from + (i + 1) / TIMER_SEGMENTS * delay;
        let signal = false;

        for (const item of history) {
            if (item.time <= segmentStart) signal = item.value;
            else break;
        }

        let active = signal;
        if (!active) {
            for (const item of history) {
                if (item.time <= segmentStart) continue;
                if (item.time >= segmentEnd) break;
                if (item.value) {
                    active = true;
                    break;
                }
            }
        }

        if (active) drawSegment(i);
    }

    ctx.restore();

    // outline
    buildOutlineTimer(e, ctx, cnv);
    ctx.save();
    ctx.clip();

    ctx.strokeStyle = 'black';
    ctx.lineWidth = style.lineWidth0 + 5;
    ctx.stroke();

    ctx.restore();

    ctx.strokeStyle = state ? style.activeStrokeColor2 : style.defaultStrokeColor2;
    ctx.lineWidth = style.lineWidth0;
    ctx.stroke();

    // pined
    ctx.fillStyle = state ? style.activeStrokeColor2 : style.defaultStrokeColor2;

    ctx.beginPath();
    ctx.moveTo(startx, starty);
    ctx.arc(startx, starty, 5, 0, 2 * Math.PI);
    ctx.moveTo(startx + e.size.x, starty);
    ctx.arc(startx + e.size.x, starty, 5, 0, 2 * Math.PI);
    ctx.moveTo(startx, starty + e.size.y);
    ctx.arc(startx, starty + e.size.y, 5, 0, 2 * Math.PI);
    ctx.moveTo(startx + e.size.x, starty + e.size.y);
    ctx.arc(startx + e.size.x, starty + e.size.x, 5, 0, 2 * Math.PI);

    ctx.fill();

    ctx.restore();
}

export const Timer = Element({
    name: 'timer',
    type: 'TIMER',
    delay: 1000,
    params: [
        {
            key: 'delay',
            name: 'Delay',
            type: 'number'
        }
    ],
    style: {
        ...DefaultStyle,

        activeSocketColor: '#8d5ee3',
        activeBackgroundColor: '#7F4BDB',
        activeStrokeColor1: '#190c2e',
        activeStrokeColor2: '#4F2C8E'
    },
    components: () => [
        Evaluate(args => args.every(e => e)),

        Draw(function (e, ctx, cnv) {
            drawTimerBaseShape(e, ctx, cnv);
            drawName(e, ctx, cnv);
            if (e.hover) drawAberrationHover(e, ctx, cnv);
            if (e.select) drawTimerAberrationSelect(e, ctx, cnv);
        })
    ],
    children: () => [
        {
            id: 'socket-in',
            entity: Socket('in', 0, 0)
        },
        {
            id: 'socket-out',
            entity: Socket('out', 0, 0)
        }
    ]
});




