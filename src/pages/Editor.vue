<script setup>
import {onMounted, onBeforeUnmount, ref, watch, computed} from "vue";
import {Wirely} from "@/lib2/wirely.js";

import {NFlex, NButton, NPopover, NP, NInputNumber, NButtonGroup, NTooltip} from 'naive-ui';
import {EraserIcon} from "@solar-icons/vue/bold/eraser";
import {DownloadMinimalisticIcon} from "@solar-icons/vue/bold/download-minimalistic";
import EditorToolPopover from "@/components/EditorToolPopover.vue";
import {MinimizeSquare2Icon} from "@solar-icons/vue/bold/minimize-square-2";
import {DisketteIcon} from "@solar-icons/vue/bold/diskette";
import {PenIcon} from '@solar-icons/vue/bold/pen';
import {CursorIcon} from '@solar-icons/vue/bold/cursor';

import {Elements} from "@/composable/useElements.js";
import {convertCoordinates} from "@/lib2/uiecs/systems/event.js";

const schema = ref(null);
const canvas = ref(null);
const context = ref(null);

const wirely = ref(null);
const controller = new AbortController();

const Mods = [
    {
        label: 'Взаимодействие',
        value: 'interactive',
        icon: CursorIcon,
        shortcut: 'Q',

        callback: () => wirely.value.setInteractiveMode()
    },
    {
        label: 'Редактирование',
        value: 'edit',
        icon: PenIcon,
        shortcut: 'E',

        callback: () => wirely.value.setEditMode()
    }
];

const currentMode = ref(Mods[0]);
watch(currentMode, value => value?.callback());

const currentElement = ref(null);

const dpr = ref(window.devicePixelRatio || 1);
const scale = ref(100);
const { pause, resume } = watch(scale, value => {
    if (value !== undefined) wirely.value.ui.engine.context.transform.scale = value / 100 * dpr.value;
})

const MAX_SCALE = 300;
const MIN_SCALE = 50;
const SCALE_STEP = 5;

onMounted(() => {
    context.value = canvas.value.getContext('2d');

    wirely.value = new Wirely(context.value, canvas.value);
    wirely.value.launch();

    document.addEventListener('keydown', event => {
        if (event.key === 'Delete') {
            wirely.value.deleteSelected();
        } else if (event.code === 'KeyQ') {
            currentMode.value = Mods[0];
        } else if (event.code === 'KeyE') {
            currentMode.value = Mods[1];
        }
    }, { signal: controller.signal });

    window.addEventListener('resize', onResizeWindow, { signal: controller.signal });
    onResizeWindow();
});

onBeforeUnmount(() => {
    controller.abort();
});

function onLoadSchema(event) {
    const file = event.target.files[0]
    if (!file) return

    const reader = new FileReader()

    reader.onload = (e) => {
        try {
            wirely.value.deserialize(JSON.parse(e.target.result));
        } catch (err) {
            console.log(err);
        }
    }

    reader.readAsText(file);
}

function onSaveSchema() {
    const json = JSON.stringify(wirely.value.serialize());

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = 'schema.json';
    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function onTriggerSchema() {
    schema.value.click()
}

function onAddElement(element, x, y) {
    const { x: _x, y: _y } = convertCoordinates(canvas.value, wirely.value.ui.engine.context.transform, x, y);
    wirely.value.addElement(element(_x, _y));
}

function onResizeWindow() {
    if (!canvas.value) return;

    dpr.value = window.devicePixelRatio || 1;

    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.value.width = Math.floor(width * dpr.value);
    canvas.value.height = Math.floor(height * dpr.value);

    canvas.value.style.width = `${width}px`;
    canvas.value.style.height = `${height}px`;

    wirely.value.ui.setCanvasScale(
        (scale.value / 100) * dpr.value,
        (width * dpr.value) / 2,
        (height * dpr.value) / 2
    );
}

const isWindowMove = ref(false);
const windowMoveStart = ref({ x: 0, y: 0 });

function onPointerDown(event) {
    isWindowMove.value = true;
    event.target.setPointerCapture(event.pointerId);

    const transform = wirely.value.ui.engine.context.transform;
    windowMoveStart.value.x = event.clientX - transform.dx;
    windowMoveStart.value.y = event.clientY - transform.dy;
}

function onPointerUp(event) {
    isWindowMove.value = false;
    event.target.releasePointerCapture(event.pointerId);
}

function onPointerMove(event) {
    if (!isWindowMove.value) return;

    wirely.value.ui.setCanvasPosition(
        event.clientX - windowMoveStart.value.x,
        event.clientY - windowMoveStart.value.y
    );
}

function onWheel(event) {
    pause();

    scale.value = event.deltaY < 0 ? scale.value + SCALE_STEP : scale.value - SCALE_STEP;
    scale.value = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale.value));

    wirely.value.ui.setCanvasScale(
        (scale.value / 100) * dpr.value,
        event.clientX * dpr.value,
        event.clientY * dpr.value
    );

    resume();
}
</script>

<template>
    <input
        ref="schema"
        type="file"
        accept=".json,application/json"
        style="display: none;"
        @change="onLoadSchema"
    />
    <canvas
        ref="canvas"
        width="800px"
        height="800px"
        class="canvas"
        @pointerdown="event => {
            if (currentElement) {
                onAddElement(currentElement.element, event.clientX, event.clientY);
                currentElement = null;
                currentMode = Mods[1];
            }
        }"
        @pointerdown.middle.prevent="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup.middle="onPointerUp"
        @pointercancel="onPointerUp"
        @wheel.prevent="onWheel"
    />
    <div class="toolbar toolbar--actions">
        <n-flex align="center" :wrap="false">
            <n-button-group>
                <n-tooltip :show-arrow="false">
                    <template #trigger>
                        <n-button size="large" secondary circle @click="onSaveSchema">
                            <template #icon>
                                <DisketteIcon/>
                            </template>
                        </n-button>
                    </template>
                    <span>Сохранить схему</span>
                </n-tooltip>
                <n-tooltip :show-arrow="false">
                    <template #trigger>
                        <n-button size="large" secondary circle @click="onTriggerSchema">
                            <DownloadMinimalisticIcon/>
                        </n-button>
                    </template>
                    <span>Загрузить схему</span>
                </n-tooltip>
                <n-tooltip :show-arrow="false">
                    <template #trigger>
                        <n-button size="large" secondary circle @click="wirely.deleteAll()">
                            <EraserIcon/>
                        </n-button>
                    </template>
                    <span>Очистить экран</span>
                </n-tooltip>
            </n-button-group>
            <n-tooltip :show-arrow="false">
                <template #trigger>
                    <n-button size="large" class="blur" secondary circle @click="wirely.centeringSchema()">
                        <template #icon>
                            <MinimizeSquare2Icon/>
                        </template>
                    </n-button>
                </template>
                <span>Оцентровать схему</span>
            </n-tooltip>
        </n-flex>
    </div>
    <div class="toolbar toolbar--scale">
        <n-input-number
            v-model:value="scale"
            :min="MIN_SCALE"
            :max="MAX_SCALE"
            :format="val => val + '%'"
            :parse="val => Number.parseInt(val)"
            :step="SCALE_STEP"
            style="text-align: center; width: 10rem;"
            button-placement="both"
            size="large"
            round
        />
    </div>
    <div class="toolbar toolbar--statistic">
        <n-p>Количество элементов: {{ wirely?.elements.size }}</n-p>
        <n-p v-if="currentMode">Режим: {{ currentMode.label }}</n-p>
        <n-p v-if="currentElement">Элемент: {{ currentElement.title }}</n-p>
        <n-p>x: {{ Math.floor(wirely?.ui.engine.context.transform.dx) }}</n-p>
        <n-p>y: {{ Math.floor(wirely?.ui.engine.context.transform.dy) }}</n-p>
    </div>
    <div class="toolbar toolbar--tool">
        <n-flex>
            <n-button-group>
                <n-tooltip v-for="item in Mods" :show-arrow="false">
                    <template #trigger>
                        <n-button
                            round
                            size="large"
                            :type="item.value === currentMode?.value ? 'primary' : 'default'"
                            secondary
                            circle
                            @click="() => {
                                currentMode = item;
                                currentElement = null;
                            }"
                        >
                            <template #icon>
                                <component :is="item.icon"/>
                            </template>
                        </n-button>
                    </template>
                    <div style="display: flex; align-items: center;">
                        <n-p style="margin: 0rem;">{{ item.label }}</n-p>
                        <n-p class="shortcut" style="margin-left: 0.5rem; margin-top: 0rem;">{{ item.shortcut }}</n-p>
                    </div>
                </n-tooltip>
            </n-button-group>
        </n-flex>
        <n-flex v-for="category in Elements">
            <n-button-group>
                <n-popover v-for="item in category.elements" :show-arrow="false" trigger="hover" style="max-width: 18rem;" :delay="400">
                    <template #trigger>
                        <n-button
                            round
                            size="large"
                            :type="item.value === currentElement?.value ? 'primary' : 'default'"
                            secondary
                            circle

                            :draggable="true"
                            @click="() => {
                                currentMode = null;
                                currentElement = item;
                            }"
                            @dragend="event => {
                                onAddElement(item.element, event.clientX, event.clientY);
                                currentMode = Mods[1];
                                currentElement = null;
                            }"
                        >
                            <template #icon>
                                <component :is="item.icon" style="width: 20px; height: 20px;"/>
                            </template>
                        </n-button>
                    </template>
                    <EditorToolPopover :element="item"/>
                </n-popover>
            </n-button-group>
        </n-flex>
    </div>
</template>

<style lang="scss" scoped>
$color-primary: #427af5;
$color-blur: rgba(50, 50, 50, 0.7);

$blur-factor: 5rem;
$window-padding: 2rem;

.n-button {
    border: none;

    transition:
        color 100ms ease-in-out,
        background-color 100ms ease-in-out,
        opacity 100ms ease-in-out,
        filter 150ms ease-in-out;

    &--default-type {
        &:hover {
            background: $color-primary;
            color: white;
        }

        &:active {
            filter: brightness(0.75);
        }
    }
}

.n-button-group {
    background: $color-blur;
    backdrop-filter: blur($blur-factor);
    border-radius: 1rem;

    .n-button {
        border-radius: 1rem;

        &:first-child {
            width: 45px;
        }

        &:last-child {
            width: 45px;
        }

        &--default-type {
            background: none;

            &:hover {
                background: $color-primary;
            }
        }
    }
}

:global(.n-input) {
    background: $color-blur;
    backdrop-filter: blur($blur-factor);
}

:global(.n-popover) {
    background: $color-blur !important;
    backdrop-filter: blur($blur-factor);
    border-radius: 15px !important;
}

@mixin n-radar {
    position: fixed;
    pointer-events: none;
    user-select: none;
    z-index: 5;
    opacity: 0;
    filter: blur(3.5rem);
    will-change: transform;

    transition: opacity 200ms ease-in-out;
}

.n-radar-active {
    opacity: 0.5 !important;
}

.n-radar-top {
    @include n-radar;

    top: -2.5rem;
    left: 0;
    width: 100%;
    height: 5rem;
    background: linear-gradient(180deg, $color-primary 0%, transparent 100%);
}

.n-radar-bottom {
    @include n-radar;

    bottom: -2.5rem;
    left: 0;
    width: 100%;
    height: 5rem;
    background: linear-gradient(0deg, $color-primary 0%, transparent 100%);
}

.n-radar-left {
    @include n-radar;

    top: 0;
    left: -2.5rem;
    width: 5rem;
    height: 100%;
    background: linear-gradient(90deg, $color-primary 0%, transparent 100%);
}

.n-radar-right {
    @include n-radar;

    top: 0;
    right: -2.5rem;
    width: 5rem;
    height: 100%;
    background: linear-gradient(270deg, $color-primary 0%, transparent 100%);
}

.blur {
    background: $color-blur;
    backdrop-filter: blur(20px);
}

.shortcut {
    background: rgba(128, 128, 128, 0.25);
    padding: 0.25rem 0.75rem;
    border-radius: 0.75rem;

    font-family: 'JetBrains Mono', monospace;
    font-weight: 700;
}

.canvas {
    position: absolute;
}

.header {
    position: absolute;
    box-sizing: border-box;
    padding: 2rem;
    z-index: 10;
}

.toolbar {
    position: absolute;
    max-width: fit-content;
    max-height: fit-content;
    z-index: 5;

    &--actions {
        top: $window-padding;
        left: $window-padding;
    }

    &--scale {
        top: $window-padding;
        left: 50%;

        transform: translateX(-50%);
    }

    &--tool {
        bottom: $window-padding;
        left: 50%;

        display: flex;
        gap: 1rem;

        transform: translateX(-50%);
    }

    &--statistic {
        left: $window-padding;
        top: 5.5rem;

        opacity: 0.75;

        .n-p {
            margin: 0px;
        }
    }

    &--edit {
        right: $window-padding;
        top: $window-padding;
    }
}
</style>