import { createRouter, createWebHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const routes: RouteRecordRaw[] = [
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
        path: 'projects/:projectId',
        component: () => import('../components/ProjectLayout.vue'),
        children: [
          {
            path: '',
            redirect: (to: any) => ({
              name: 'Board',
              params: { projectId: to.params.projectId },
            }),
          },
          {
            path: 'dashboard',
            name: 'Dashboard',
            component: () => import('../views/DashboardPage.vue'),
          },
          {
            path: 'board',
            name: 'Board',
            component: () => import('../views/BoardPage.vue'),
          },
          {
            path: 'sprints',
            name: 'Sprints',
            component: () => import('../views/SprintsPage.vue'),
          },
          {
            path: 'sprints/:sprintId',
            name: 'SprintDetails',
            component: () => import('../views/SprintDetailsPage.vue'),
          },
          {
            path: 'tests',
            name: 'TestManagement',
            component: () => import('../views/TestManagementPage.vue'),
          },
          {
            path: 'test-runs',
            name: 'TestRuns',
            component: () => import('../views/TestRunsPage.vue'),
          },
          {
            path: 'test-runs/:runId',
            name: 'TestRunDetails',
            component: () => import('../views/TestRunDetailsPage.vue'),
          },
          {
            path: 'traceability',
            name: 'Traceability',
            component: () => import('../views/TraceabilityPage.vue'),
          },
          {
            path: 'tags',
            name: 'Tags',
            component: () => import('../views/TagsPage.vue'),
          },
          {
            path: 'audit-logs',
            name: 'AuditLogs',
            component: () => import('../views/AuditLogsPage.vue'),
          },
          {
            path: 'integrations',
            name: 'Integrations',
            component: () => import('../views/IntegrationsPage.vue'),
          },
          {
            path: 'members',
            name: 'ProjectMembers',
            component: () => import('../views/ProjectMembersPage.vue'),
          },
        ],
      },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, _from, next) => {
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
