import AndIcon from "@/components/icons/AndIcon.vue";
import OrIcon from "@/components/icons/OrIcon.vue";
import NotIcon from "@/components/icons/NotIcon.vue";
import XorIcon from "@/components/icons/XorIcon.vue";
import NandIcon from "@/components/icons/NandIcon.vue";
import LampIcon from "@/components/icons/LampIcon.vue";
import SwitchIcon from "@/components/icons/SwitchIcon.vue";
import ButtonIcon from "@/components/icons/ButtonIcon.vue";

import {AND, Lamp, NAND, NOT, OR, Button, Switch, XOR, Timer} from "@/lib2/element.js";
import TimerIcon from "@/components/icons/TimerIcon.vue";

export const Elements = [
    {
        category: 'gate',
        elements: [
            {
                icon: AndIcon,

                name: 'AND',
                symbol: '&',
                value: 'GATE:AND',

                element: AND,

                title: 'Элемент AND',
                description: 'Активен, когда активны все входные элементы',
                truths: [
                    [false, false, false],
                    [false, true,  false],
                    [true,  false, false],
                    [true,  true,  true]
                ]
            },
            {
                icon: OrIcon,

                name: 'OR',
                symbol: '|',
                value: 'GATE:OR',

                element: OR,

                title: 'Элемент OR',
                description: 'Активен, когда активен хотя бы один элемент',
                truths: [
                    [false, false, false],
                    [false, true,  false],
                    [true,  false, false],
                    [true,  true,  true]
                ]
            },
            {
                icon: NotIcon,

                name: 'NOT',
                symbol: '~',
                value: 'GATE:NOT',

                element: NOT,

                title: 'Элемент NOR',
                description: 'Активен, когда все элементы не активны',
                truths: [
                    [false, false, true ],
                    [false, true , false],
                    [true , false, false],
                    [false, false, false]
                ]
            },
            {
                icon: XorIcon,

                name: 'XOR',
                symbol: '+',
                value: 'GATE:XOR',

                element: XOR,

                title: 'Элемент XOR',
                description: 'Сложение по модулю двух',
                truths: [
                    [false, false, false],
                    [false, true,  true],
                    [true,  false, true],
                    [true,  true,  false]
                ]
            },
            {
                icon: NandIcon,

                name: 'NAND',
                symbol: '!',
                value: 'GATE:NAND',

                element: NAND,

                title: 'Элемент NAND',
                description: 'Активен, когда не активен хотя бы один элемент',
                truths: [
                    [false, false, true],
                    [false, true,  true],
                    [true,  false, true],
                    [true,  true,  false]
                ]
            }
        ]
    },
    {
        category: 'native',
        elements: [
            {
                icon: LampIcon,

                name: 'LAMP',
                symbol: 'l',
                value: 'LAMP',

                element: Lamp,

                title: 'Лампа',
                description: 'Активен, когда все элементы'
            },
            {
                icon: SwitchIcon,

                name: 'SWITCH',
                symbol: 's',
                value: 'SWITCH',

                element: Switch,

                title: 'Переключатель',
                description: 'Меняет состояние при нажатии'
            },
            {
                icon: ButtonIcon,

                name: 'BUTTON',
                symbol: 'b',
                value: 'BUTTON',

                element: Button,

                title: 'Кнопка',
                description: 'Активен только при нажатии'
            }
        ]
    },
    {
        category: 'time',
        elements: [
            {
                icon: TimerIcon,

                name: 'TIMER',
                symbol: 't',
                value: 'TIMER',

                element: Timer,

                title: 'Таймер',
                description: 'Активируется с задержкой в 1 сек.'
            }
        ]
    }
];