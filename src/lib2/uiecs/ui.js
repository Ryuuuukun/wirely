import {UIEngine} from "@/lib2/uiecs/engine.js";
import {DrawSystem} from "@/lib2/uiecs/systems/draw.js";
import {EventSystem} from "@/lib2/uiecs/systems/event.js";
import {TickSystem} from "@/lib2/uiecs/systems/tick.js";
import {FollowSystem} from "@/lib2/uiecs/systems/follow.js";
import {AnimateSystem} from "@/lib2/uiecs/systems/anime.js";

export class UI {
    constructor(ctx, cnv) {
        this.engine = new UIEngine(ctx, cnv);

        this.tickSystem = new TickSystem();
        this.eventSystem = new EventSystem();
        this.followSystem = new FollowSystem();
        this.drawSystem = new DrawSystem();
        this.animateSystem = new AnimateSystem();

        this.addSystem(this.followSystem);
        this.addSystem(this.tickSystem);
        this.addSystem(this.eventSystem);
        this.addSystem(this.drawSystem);
        this.addSystem(this.animateSystem);
    }

    addEntity(entity) {
        this.engine.addEntity(entity);
    }

    removeEntity(id) {
        this.engine.removeEntity(id);
    }

    addSystem(system) {
        this.engine.addSystem(system);
    }

    removeSystem(system) {
        this.engine.removeSystem(system);
    }

    setCanvasPosition(x, y) {
        const transform = this.engine.context.transform;
        transform.dx = x;
        transform.dy = y;
    }

    setCanvasScale(value, x, y) {
        x = x || this.engine.cnv.width / 2;
        y = y || this.engine.cnv.height / 2;

        const transform = this.engine.context.transform;
        transform.dx = x - (x - transform.dx) * (value / transform.scale);
        transform.dy = y - (y - transform.dy) * (value / transform.scale);

        transform.scale = value;
    }

    launch() {
        this.engine.launch();
    }

    dispose() {
        this.engine.dispose();
    }
}