import {UIComponent} from "@/lib2/uiecs/component.js";

export const Animate = UIComponent({
    schema: animators => ({
        animators: new Map(Object.entries(animators)),
        get(tag) {
            return this.animators.get(tag);
        }
    }),
    tag: 'animate'
});

export class NumberAnimate {
    constructor(value) {
        this.value = value;

        this.start = null;
        this.delta = null;
        this.progress = 0;

        this.duration = null;
        this.starttime = null;

        this.timing = time => time;
        this.post = null;
        this.run = false;

        this.timeout = null;
    }

    to({
        from = this.value,
        to,

        duration = 100,
        wait = 0,

        timing = time => time,

        pre,
        post
       }) {
        this.stop();
        this.timeout = setTimeout(() => {
            this.start = from;
            this.delta = to - from;

            this.starttime = performance.now();
            this.duration = duration;
            this.timing = timing;
            this.progress = 0;
            this.post = post;
            this.run = true;

            pre?.();
        }, wait);
    }

    stop() {
        clearTimeout(this.timeout);
        this.run = false;
    }

    update(delta) {
        if (this.run) {
            this.progress = (performance.now() - this.starttime) / this.duration;
            if (this.progress > 1) {
                this.progress = 1;
            }

            this.value = this.start + this.delta * this.timing(this.progress);
            if (this.progress >= 1) {
                this.run = false;
                this.post?.();
            }
        }
    }
}

export class AnimateSystem {
    constructor(value) {
        this.id = 'animate-system';
    }

    update(engine, delta) {
        engine.pool.forEach(entity => {
            if (entity.has('animate')) {
                entity.animate.animators.forEach(animator => animator.update(delta));
            }
        });
    }
}