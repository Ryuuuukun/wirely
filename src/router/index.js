import { createRouter, createWebHashHistory } from "vue-router";

const routes = [
    {
        path: '/',
        name: 'Editor',
        component: () => import('@/pages/Editor.vue')
    }
];

const router = createRouter({
    history: createWebHashHistory(),
    routes
});

export default router;
