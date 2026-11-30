import {convertCoordinates, onDragMove, onDragOff, onDragOn} from "@/lib2/uiecs/systems/event.js";
import {AND, Button, NAND, NOT, OR, Switch, Timer, XOR} from "@/lib2/element.js";
import {Pipe} from "@/lib2/pipe.js";
import {UI} from "@/lib2/uiecs/ui.js";
import {StackSystem} from "@/lib2/stack.js";

export class Wirely {
    constructor(ctx, cnv) {
        this.ui = new UI(ctx, cnv);
        this.stackSystem = new StackSystem();

        this.ui.engine.addSystem(this.stackSystem);
        this.ui.engine.addSystem({
            id: 'compute-system',
            update: (engine, delta) => this._update(engine, delta)
        });

        this.elements = new Map();

        this.pipes = new Map();
        this.connections = new Map();

        this.building = null;
    }

    setInteractiveMode() {
        const context = this.ui.engine.context;
        this.ui.eventSystem._clearSelected();
        context.eventsCan.click = true;
        context.eventsCan.press = true;
        context.eventsCan.drag = false;
        context.eventsCan.select = false;
    }

    setEditMode() {
        const context = this.ui.engine.context;
        context.eventsCan.click = false;
        context.eventsCan.press = false;
        context.eventsCan.drag = true;
        context.eventsCan.select = true;
    }

    getCenterSchema() {
        let x = 0;
        let y = 0;
        this.elements.forEach(element => {
            x += element.position.x;
            y += element.position.y;
        });

        return { x: x / this.elements.size, y: y / this.elements.size };
    }

    centeringSchema() {
        const { x, y } = this.getCenterSchema();

        const viewCenterX = this.ui.engine.cnv.clientWidth / 2;
        const viewCenterY = this.ui.engine.cnv.clientHeight / 2;

        const scale = this.ui.engine.context.transform.scale;

        const offsetX = viewCenterX - x * scale;
        const offsetY = viewCenterY - y * scale;

        this.ui.setCanvasPosition(offsetX, offsetY);
    }


    serialize() {
        return {
            elements: [...this.elements.values()].map(element => ({
                id: element.id,
                type: element.meta.type,
                delay: element.meta.delay,
                position: {
                    x: element.position.x,
                    y: element.position.y,
                }
            })),
            connections: Object.fromEntries([...this.connections.entries()]
                .map(([endID, connection]) => [endID, [...connection]]))
        };
    }

    deserialize(data) {
        const { elements, connections } = data || {};
        if (!Array.isArray(elements) || !connections || typeof connections !== 'object') {
            throw new Error('The elements and connections were not found.');
        }

        this.deleteAll();

        const mapIDs = new Map();
        for (const element of elements) {
            let reference = null;
            switch (element.type) {
                case 'BUTTON':
                    reference = Button;
                    break;
                case 'SWITCH':
                    reference = Switch;
                    break;
                case 'TIMER':
                    reference = Timer;
                    break;
                case 'GATE:AND':
                    reference = AND;
                    break;
                case 'GATE:OR':
                    reference = OR;
                    break;
                case 'GATE:NOT':
                    reference = NOT;
                    break;
                case 'GATE:NAND':
                    reference = NAND;
                    break;
                case 'GATE:XOR':
                    reference = XOR;
                    break;
                default:
                    throw new Error(`This type of element does not exist: ${element.type}`);
            }

            const _element = reference(element.position.x, element.position.y);
            if (Number.isFinite(element.delay)) _element.meta.delay = element.delay;
            mapIDs.set(element.id, _element.id);
            this.addElement(_element);
        }

        for (const endID in connections) {
            for (const startID of connections[endID]) {
                this.linking(mapIDs.get(startID), mapIDs.get(endID));
            }
        }
    }

    linking(startID, endID) {
        if (startID === endID) return;

        const startElement = this.elements.get(startID);
        const endElement = this.elements.get(endID);
        if (!startElement || !endElement) return;

        const startSocket = startElement.children.get('socket-out');
        const endSocket = endElement.children.get('socket-in');

        if (!startSocket || !endSocket) return;

        const connection = this.connections.get(endID) || new Set();
        if (!connection.has(startID)) {
            const pipe = Pipe({
                start: startSocket,
                end: endSocket,
            });

            this.ui.addEntity(pipe);

            this.pipes.set(JSON.stringify([endID, startID]), pipe);
            connection.add(startID);
            this.connections.set(endID, connection);
        }
    }

    unlink(startID, endID) {
        const key = JSON.stringify([endID, startID]);
        const pipe = this.pipes.get(key);
        const connection = this.connections.get(endID);

        connection?.delete(startID);
        if (connection?.size === 0) this.connections.delete(endID);
        if (pipe) this.ui.removeEntity(pipe.id);
        this.pipes.delete(key);
    }

    addElement(element) {
        this.ui.addEntity(element);
        this.elements.set(element.id, element);

        const socketIn = element.children.get('socket-in');
        const socketOut = element.children.get('socket-out');

        if (socketIn) this._bindSocket(element, socketIn);
        if (socketOut) this._bindSocket(element, socketOut);
    }

    removeElement(id) {
        [...this.connections.entries()].forEach(([_id, connection]) => {
            if (_id === id) {
                connection.forEach(__id => {
                    this.unlink(__id, id);
                });
            } else if (connection.has(id)) {
                this.unlink(id, _id);
            }
        });

        this.elements.delete(id);
        this.ui.removeEntity(id);
    }

    deleteSelected() {
        const selected = this.getSelected();
        [...selected].forEach(element => {
            if (element.has('element')) {
                this.removeElement(element.id);
            } else if (element.has('pipe')) {
                const startID = element.meta.start?.parent.id;
                const endID = element.meta.end?.parent.id;

                if (startID && endID) this.unlink(startID, endID);
            }
        });
    }

    deleteAll() {
        [...this.elements.keys()].forEach(id => this.removeElement(id));
    }

    getSelected() {
        return this.ui.engine.systems.get('event-system').selected;
    }

    _findSocket(event) {
        return this.ui.engine.pool.findLast(entity => entity.has('socket') && entity.shape(entity, event));
    }

    _bindSocket(element, socket) {
        socket.add(onDragOn((socket, event) => {
            if (socket.socket.type === 'in') {
                this.building = Pipe({
                    posstart: { x: event.mouseX, y: event.mouseY },
                    end: socket
                });
            } else {
                this.building = Pipe({
                    start: socket,
                    posend: { x: event.mouseX, y: event.mouseY },
                });
            }
            this.ui.addEntity(this.building);
        }));
        socket.add(onDragOff((socket, event) => {
            if (this.building) {
                const found = this._findSocket(event);
                if (found) {
                    const _element = this.ui.engine.parent.get(found.id);
                    if (_element) {
                        if (socket.socket.type === 'in' && found.socket.type === 'out') {
                            this.linking(_element.id, element.id);
                        } else {
                            this.linking(element.id, _element.id);
                        }
                    }
                }

                this.ui.removeEntity(this.building.id);
                this.building = null;
            }
        }));
        socket.add(onDragMove((socket, event) => {
            if (this.building) {
                let pos = null;
                if (socket.socket.type === 'in') {
                    pos = this.building.meta.posstart;
                } else {
                    pos = this.building.meta.posend;
                }

                pos.x = event.mouseX;
                pos.y = event.mouseY;
            }
        }));
    }

    _update(engine, delta) {
        const visited = new Set();
        const visiting = new Set();
        const ordered = [];

        const visit = id => {
            if (visited.has(id) || visiting.has(id)) return;

            visiting.add(id);
            for (const sourceID of this.connections.get(id) || []) {
                if (this.elements.has(sourceID)) visit(sourceID);
            }
            visiting.delete(id);
            visited.add(id);
            ordered.push(id);
        };

        for (const id of this.elements.keys()) visit(id);

        for (const id of ordered) {
            const entity = this.elements.get(id);
            const args = [...(this.connections.get(id) || [])]
                .map(sourceID => this.elements.get(sourceID))
                .filter(Boolean)
                .map(source => Boolean(source.state));

            const evaluator = entity.evaluate;
            if (typeof evaluator?.evaluate === 'function') {
                evaluator.evaluate(entity, args, delta);
            }
        }
    }

    launch() {
        this.ui.launch();
        this.setInteractiveMode();
    }
}




