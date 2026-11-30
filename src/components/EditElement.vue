<script setup>
    import {NP, NCard, NGrid, NGridItem, NFlex, NInput} from 'naive-ui';

    const props = defineProps({
        meta: {
            type: Object,
            default: () => ({
                name: 'Timer',
                type: 'TIMER',
                symbol: 'l'
            })
        },
        params: {
            type: Array,
            default: () => [
                {
                    key: 'delay',
                    name: 'Delay',
                    type: 'number'
                }
            ]
        }
    });
</script>

<template>
    <n-card class="container" title="Элемент">
        <n-grid :cols="2">
            <n-grid-item>
                <n-p>Элемент:</n-p>
            </n-grid-item>
            <n-grid-item>
                <n-p style="text-align: right;">{{ props.meta.name }}</n-p>
            </n-grid-item>
            <n-grid-item>
                <n-p>Тип:</n-p>
            </n-grid-item>
            <n-grid-item>
                <n-p style="text-align: right;">{{ props.meta.type }}</n-p>
            </n-grid-item>
            <n-grid-item style="width: 10rem;">
                <n-p>Обозначение:</n-p>
            </n-grid-item>
            <n-grid-item>
                <n-p style="text-align: right;">{{ props.meta.symbol }}</n-p>
            </n-grid-item>
        </n-grid>
        <template v-if="!props.params">
            <n-p>Параметры:</n-p>
            <n-flex v-for="param in props.params">
                <span><n-p>{{ param.name }}</n-p></span>
                <n-input/>
            </n-flex>
        </template>
    </n-card>
</template>

<style scoped lang="scss">
$color-blur: rgba(50, 50, 50, 0.7);
$blur-factor: 5rem;

.container {
    background-color: $color-blur;
    backdrop-filter: blur($blur-factor);
    border-radius: 1rem;

    border: none;

    width: 15rem;
}
</style>