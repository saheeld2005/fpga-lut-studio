import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { ROUTE_ALIASES, ROUTES } from '../routes/registry'
import WorkbenchView from '../views/WorkbenchView.vue'

const routes: RouteRecordRaw[] = [
  ...ROUTES.map((def): RouteRecordRaw => ({ path: def.path, name: def.name, component: WorkbenchView })),
  ...Object.entries(ROUTE_ALIASES).map(
    ([from, to]): RouteRecordRaw => ({ path: from, redirect: (r) => ({ path: to, query: r.query }) }),
  ),
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})
