import {createRouter, createWebHistory} from 'vue-router'

export default createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'home',
            component: () => import('@/pages/home/index.vue'),
            children: [
                {path: 'setting', name: 'setting', components: {}},
                {path: 'setting/bookmarks', name: 'edit-bookmarks', components: {}},
                {path: 'setting/about', name: 'settings-about', components: {}},
                {path: 'setting/bookmarks/import', name: 'bookmark-import', components: {}},
            ],
        },
        {path: '/:pathMatch(.*)*', redirect: '/'},
    ],
})
