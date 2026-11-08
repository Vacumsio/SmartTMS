<template>
  <div>
    <div class="dashboard-header">
      <h2>Project Dashboard</h2>

      <button class="btn-refresh" :disabled="loading" @click="fetchDashboard">
        {{ loading ? 'Refreshing...' : 'Refresh' }}
      </button>
    </div>

    <div v-if="loading && !data" class="loading">Loading dashboard...</div>

    <div v-else-if="error" class="error">{{ error }}</div>

    <div v-else-if="data" class="dashboard-content">
      <section class="metrics-grid">
        <div class="metric-card">
          <div class="metric-value">{{ data.totals.tasks }}</div>
          <div class="metric-label">Total Tasks</div>
        </div>

        <div class="metric-card accent-green">
          <div class="metric-value">{{ data.totals.doneTasks }}</div>
          <div class="metric-label">Done</div>
        </div>

        <div class="metric-card accent-orange">
          <div class="metric-value">{{ data.totals.inProgressTasks }}</div>
          <div class="metric-label">In Progress</div>
        </div>

        <div class="metric-card">
          <div class="metric-value">{{ data.totals.todoTasks }}</div>
          <div class="metric-label">To Do</div>
        </div>

        <div class="metric-card accent-green">
          <div class="metric-value">{{ data.totals.coveragePercent }}%</div>
          <div class="metric-label">Test Coverage</div>
        </div>

        <div class="metric-card">
          <div class="metric-value">{{ data.totals.testCases }}</div>
          <div class="metric-label">Test Cases</div>
        </div>

        <div class="metric-card accent-orange">
          <div class="metric-value">
            {{ formatMinutes(data.totals.loggedMinutes) }}
          </div>
          <div class="metric-label">Logged Time</div>
        </div>

        <div class="metric-card">
          <div class="metric-value">
            {{ formatMinutes(data.totals.estimatedMinutes) }}
          </div>
          <div class="metric-label">Estimated Time</div>
        </div>

        <div class="metric-card">
          <div class="metric-value">
            {{ formatMinutes(data.timeSummary.remainingMinutes) }}
          </div>
          <div class="metric-label">Remaining</div>
        </div>

        <div class="metric-card danger">
          <div class="metric-value">
            {{ data.timeSummary.overestimatedTasks }}
          </div>
          <div class="metric-label">Over Estimate</div>
        </div>

        <div class="metric-card accent-orange">
          <div class="metric-value">{{ data.totals.unreadNotifications }}</div>
          <div class="metric-label">Unread Notifications</div>
        </div>

        <div class="metric-card">
          <div class="metric-value">{{ data.activity.totalEvents }}</div>
          <div class="metric-label">Audit Events / 14 days</div>
        </div>
      </section>

      <section class="charts-grid">
        <div class="chart-card">
          <h3>Tasks by Status</h3>

          <div class="chart-wrapper">
            <Doughnut :data="statusChartData" :options="doughnutOptions" />
          </div>
        </div>

        <div class="chart-card">
          <h3>Tasks by Priority</h3>

          <div class="chart-wrapper">
            <Bar :data="priorityChartData" :options="barOptions" />
          </div>
        </div>

        <div class="chart-card">
          <h3>Time Summary</h3>

          <div class="chart-wrapper">
            <Bar :data="timeChartData" :options="timeChartOptions" />
          </div>
        </div>

        <div class="chart-card wide">
          <h3>Audit Activity Last 14 Days</h3>

          <div class="chart-wrapper tall">
            <Bar :data="activityChartData" :options="activityChartOptions" />
          </div>
        </div>
      </section>

      <section class="summary-grid">
        <div class="summary-card">
          <h3>Coverage</h3>

          <ul>
            <li>
              Covered tasks:
              <strong>{{ data.coverage.coveredTasks }}</strong>
            </li>
            <li>
              Uncovered tasks:
              <strong>{{ data.coverage.uncoveredTasks }}</strong>
            </li>
            <li>
              Linked test cases:
              <strong>{{ data.coverage.linkedTestCases }}</strong>
            </li>
            <li>
              Unlinked test cases:
              <strong>{{ data.coverage.unlinkedTestCases }}</strong>
            </li>
          </ul>
        </div>

        <div class="summary-card">
          <h3>Time</h3>

          <ul>
            <li>
              Estimated:
              <strong>{{
                formatMinutes(data.timeSummary.estimatedMinutes)
              }}</strong>
            </li>
            <li>
              Spent:
              <strong>{{
                formatMinutes(data.timeSummary.spentMinutes)
              }}</strong>
            </li>
            <li>
              Remaining:
              <strong>{{
                formatMinutes(data.timeSummary.remainingMinutes)
              }}</strong>
            </li>
            <li>
              Tasks over estimate:
              <strong>{{ data.timeSummary.overestimatedTasks }}</strong>
            </li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { Bar, Doughnut } from 'vue-chartjs';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
} from 'chart.js';
import type { ChartData, ChartOptions } from 'chart.js';
import { useDashboard } from '../composables/useDashboard';
import { formatMinutes } from '../utils/time';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
);

const route = useRoute();
const projectId = computed(() => route.params.projectId as string);

const { data, loading, error, fetchDashboard } = useDashboard(projectId.value);

onMounted(() => {
  void fetchDashboard();
});

const statusChartData = computed<ChartData<'doughnut'>>(() => {
  if (!data.value) {
    return {
      labels: [],
      datasets: [
        {
          data: [],
          backgroundColor: [],
        },
      ],
    };
  }

  return {
    labels: ['To Do', 'In Progress', 'Done'],
    datasets: [
      {
        label: 'Tasks',
        data: data.value.tasksByStatus.map((item) => item.count),
        backgroundColor: ['#8b8b8b', '#ffa500', '#28a745'],
        borderWidth: 0,
      },
    ],
  };
});

const priorityChartData = computed<ChartData<'bar'>>(() => {
  if (!data.value) {
    return {
      labels: [],
      datasets: [
        {
          label: 'Tasks',
          data: [],
          backgroundColor: [],
        },
      ],
    };
  }

  const labels: Record<string, string> = {
    LOW: 'Low',
    MEDIUM: 'Medium',
    HIGH: 'High',
    CRITICAL: 'Critical',
  };

  return {
    labels: data.value.tasksByPriority.map(
      (item) => labels[item.priority] ?? item.priority,
    ),
    datasets: [
      {
        label: 'Tasks',
        data: data.value.tasksByPriority.map((item) => item.count),
        backgroundColor: ['#8b8b8b', '#ffa500', '#ff6b6b', '#dc3545'],
        borderRadius: 4,
      },
    ],
  };
});

const timeChartData = computed<ChartData<'bar'>>(() => {
  if (!data.value) {
    return {
      labels: [],
      datasets: [],
    };
  }

  return {
    labels: ['Project Time'],
    datasets: [
      {
        label: 'Estimated',
        data: [data.value.timeSummary.estimatedMinutes],
        backgroundColor: '#28a745',
        borderRadius: 4,
      },
      {
        label: 'Spent',
        data: [data.value.timeSummary.spentMinutes],
        backgroundColor: '#ffa500',
        borderRadius: 4,
      },
      {
        label: 'Remaining',
        data: [data.value.timeSummary.remainingMinutes],
        backgroundColor: '#8b8b8b',
        borderRadius: 4,
      },
    ],
  };
});

const activityChartData = computed<ChartData<'bar'>>(() => {
  if (!data.value) {
    return {
      labels: [],
      datasets: [
        {
          label: 'Events',
          data: [],
          backgroundColor: [],
        },
      ],
    };
  }

  return {
    labels: data.value.activity.last14Days.map((point) =>
      point.date.slice(5).replace('-', '.'),
    ),
    datasets: [
      {
        label: 'Audit events',
        data: data.value.activity.last14Days.map((point) => point.count),
        backgroundColor: '#ffa500',
        borderRadius: 4,
      },
    ],
  };
});

const doughnutOptions: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
    },
  },
};

const barOptions: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false,
    },
  },
  scales: {
    x: {
      grid: {
        display: false,
      },
    },
    y: {
      beginAtZero: true,
      ticks: {
        precision: 0,
      },
    },
  },
};

const timeChartOptions: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
    },
  },
  scales: {
    x: {
      grid: {
        display: false,
      },
    },
    y: {
      beginAtZero: true,
      ticks: {
        precision: 0,
      },
    },
  },
};

const activityChartOptions: ChartOptions<'bar'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false,
    },
  },
  scales: {
    x: {
      grid: {
        display: false,
      },
    },
    y: {
      beginAtZero: true,
      ticks: {
        precision: 0,
      },
    },
  },
};
</script>

<style scoped>
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.btn-refresh {
  padding: 8px 16px;
  background: #007bff;
  color: #fff;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.btn-refresh:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.loading,
.error {
  padding: 20px;
  text-align: center;
}

.error {
  color: #dc3545;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  margin-bottom: 24px;
}

.metric-card {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.metric-value {
  font-size: 28px;
  font-weight: 700;
  color: #222;
}

.metric-label {
  margin-top: 4px;
  color: #666;
  font-size: 13px;
}

.accent-green {
  border-left: 4px solid #28a745;
}

.accent-orange {
  border-left: 4px solid #ffa500;
}

.danger {
  border-left: 4px solid #dc3545;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.chart-card {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.chart-card.wide {
  grid-column: span 2;
}

.chart-card h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
}

.chart-wrapper {
  position: relative;
  height: 280px;
}

.chart-wrapper.tall {
  height: 320px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.summary-card {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px;
}

.summary-card h3 {
  margin: 0 0 12px 0;
  font-size: 16px;
}

.summary-card ul {
  margin: 0;
  padding-left: 18px;
  color: #444;
}

.summary-card li {
  margin-bottom: 8px;
}

@media (max-width: 900px) {
  .charts-grid,
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .chart-card.wide {
    grid-column: span 1;
  }
}
</style>
