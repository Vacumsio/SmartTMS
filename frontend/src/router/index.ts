import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const routes = [
  {
    path: '/token',
    name: 'Token',
    component: () => import('../views/TokenPage.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/',
    component: () => import('../components/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/projects',
      },
      {
        path: 'projects',
        name: 'Projects',
        component: () => import('../views/ProjectsPage.vue'),
      },
      {
        path: 'projects/:projectId/board',
        name: 'Board',
        component: () => import('../views/BoardPage.vue'),
      },
      {
        path: 'projects/:projectId/tests',
        name: 'TestManagement',
        component: () => import('../views/TestManagementPage.vue'),
      },
      {
        path: 'projects/:projectId/test-runs',
        name: 'TestRuns',
        component: () => import('../views/TestRunsPage.vue'),
      },
      {
        path: 'projects/:projectId/test-runs/:runId',
        name: 'TestRunDetails',
        component: () => import('../views/TestRunDetailsPage.vue'),
      },
      {
        path: 'projects/:projectId/integrations',
        name: 'Integrations',
        component: () => import('../views/IntegrationsPage.vue'),
      },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore();

  if (to.meta.requiresAuth !== false && !authStore.isAuthenticated) {
    next({ name: 'Token' });
  } else if (to.name === 'Token' && authStore.isAuthenticated) {
    next({ name: 'Projects' });
  } else {
    next();
  }
});

export default router;
