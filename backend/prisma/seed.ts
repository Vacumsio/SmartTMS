import {
  PrismaClient,
  Priority,
  TaskStatus,
  TestResultStatus,
  TestRunSource,
  TestRunStatus,
} from '@prisma/client';
import crypto from 'node:crypto';
import 'dotenv/config';

const prisma = new PrismaClient();

type StepInput = {
  stepNumber: number;
  action: string;
  expectedResult: string;
  testData?: string | null;
};

type TestCaseInput = {
  externalId: string;
  title: string;
  description?: string | null;
  preconditions?: string | null;
  priority?: Priority | null;
  steps: StepInput[];
};

type TaskInput = {
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: Priority;
  sortOrder: number;
};

type SuiteInput = {
  name: string;
  description?: string | null;
  sortOrder: number;
};

function hashToken(token: string): string {
  const secret = process.env.TOKEN_HASH_SECRET;

  if (!secret) {
    throw new Error('TOKEN_HASH_SECRET is not set. Set it in backend/.env');
  }

  return crypto.createHmac('sha256', secret).update(token).digest('hex');
}

function generateToken(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(24).toString('base64url')}`;
}

async function upsertTask(
  projectId: string,
  createdById: string,
  input: TaskInput,
) {
  const existing = await prisma.task.findFirst({
    where: {
      projectId,
      title: input.title,
    },
  });

  if (existing) {
    return prisma.task.update({
      where: { id: existing.id },
      data: {
        description: input.description ?? null,
        status: input.status,
        priority: input.priority,
        sortOrder: input.sortOrder,
      },
    });
  }

  return prisma.task.create({
    data: {
      projectId,
      createdById,
      title: input.title,
      description: input.description ?? null,
      status: input.status,
      priority: input.priority,
      sortOrder: input.sortOrder,
    },
  });
}

async function upsertSuite(projectId: string, input: SuiteInput) {
  const existing = await prisma.testSuite.findFirst({
    where: {
      projectId,
      name: input.name,
    },
  });

  if (existing) {
    return prisma.testSuite.update({
      where: { id: existing.id },
      data: {
        description: input.description ?? null,
        sortOrder: input.sortOrder,
      },
    });
  }

  return prisma.testSuite.create({
    data: {
      projectId,
      name: input.name,
      description: input.description ?? null,
      sortOrder: input.sortOrder,
    },
  });
}

async function upsertTestCase(
  projectId: string,
  suiteId: string,
  createdById: string,
  input: TestCaseInput,
) {
  const testCase = await prisma.testCase.upsert({
    where: {
      projectId_externalId: {
        projectId,
        externalId: input.externalId,
      },
    },
    update: {
      suiteId,
      title: input.title,
      description: input.description ?? null,
      preconditions: input.preconditions ?? null,
      priority: input.priority ?? null,
    },
    create: {
      projectId,
      suiteId,
      createdById,
      externalId: input.externalId,
      title: input.title,
      description: input.description ?? null,
      preconditions: input.preconditions ?? null,
      priority: input.priority ?? null,
    },
  });

  for (const step of input.steps) {
    await prisma.testCaseStep.upsert({
      where: {
        testCaseId_stepNumber: {
          testCaseId: testCase.id,
          stepNumber: step.stepNumber,
        },
      },
      update: {
        action: step.action,
        expectedResult: step.expectedResult,
        testData: step.testData ?? null,
      },
      create: {
        testCaseId: testCase.id,
        stepNumber: step.stepNumber,
        action: step.action,
        expectedResult: step.expectedResult,
        testData: step.testData ?? null,
      },
    });
  }

  return testCase;
}

async function upsertTestRunItem(
  testRunId: string,
  testCaseId: string,
  externalTestId: string | null,
  status: TestResultStatus,
  durationMs: number | null,
  errorMessage: string | null,
) {
  return prisma.testRunItem.upsert({
    where: {
      testRunId_testCaseId: {
        testRunId,
        testCaseId,
      },
    },
    update: {
      status,
      durationMs,
      errorMessage,
      externalTestId,
      executedAt: new Date(),
    },
    create: {
      testRunId,
      testCaseId,
      status,
      durationMs,
      errorMessage,
      externalTestId,
      executedAt: new Date(),
    },
  });
}

async function main() {
  console.log('Starting SmartTMS MVP seed...');

  const demoEmail = 'demo@smarttms.local';

  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      email: demoEmail,
      name: 'Demo User',
    },
  });

  const memberEmail = 'member@smarttms.local';

  const memberUser = await prisma.user.upsert({
    where: { email: memberEmail },
    update: {},
    create: {
      email: memberEmail,
      name: 'Demo Member',
    },
  });

  let demoApiToken: string | undefined;

  const existingApiToken = await prisma.apiToken.findFirst({
    where: {
      userId: user.id,
      name: 'Demo API Token',
    },
  });

  if (!existingApiToken) {
    demoApiToken = generateToken('st_demo');

    await prisma.apiToken.create({
      data: {
        userId: user.id,
        name: 'Demo API Token',
        tokenHash: hashToken(demoApiToken),
      },
    });
  }

  let demoMemberToken: string | undefined;

  const existingMemberToken = await prisma.apiToken.findFirst({
    where: {
      userId: memberUser.id,
      name: 'Demo Member Token',
    },
  });

  if (!existingMemberToken) {
    demoMemberToken = generateToken('st_member');

    await prisma.apiToken.create({
      data: {
        userId: memberUser.id,
        name: 'Demo Member Token',
        tokenHash: hashToken(demoMemberToken),
      },
    });
  }

  const projectKey = 'DEMO';
  let demoInboundToken: string | undefined;

  let project = await prisma.project.findUnique({
    where: { key: projectKey },
  });

  if (!project) {
    demoInboundToken = generateToken('ci_demo');

    project = await prisma.project.create({
      data: {
        name: 'SmartTMS Demo',
        key: projectKey,
        description: 'Demo project for SmartTMS MVP',
        inboundTokenHash: hashToken(demoInboundToken),
        createdById: user.id,
      },
    });
  }

  await prisma.projectMember.upsert({
    where: {
      projectId_userId: {
        projectId: project.id,
        userId: user.id,
      },
    },
    update: {},
    create: {
      projectId: project.id,
      userId: user.id,
      role: 'owner',
    },
  });

  await prisma.projectMember.upsert({
    where: {
      projectId_userId: {
        projectId: project.id,
        userId: memberUser.id,
      },
    },
    update: {},
    create: {
      projectId: project.id,
      userId: memberUser.id,
      role: 'member',
    },
  });

  await upsertTask(project.id, user.id, {
    title: 'Prepare backend skeleton',
    description: 'NestJS + Prisma + validation + health endpoint',
    status: TaskStatus.TODO,
    priority: Priority.HIGH,
    sortOrder: 1000,
  });

  await upsertTask(project.id, user.id, {
    title: 'Implement CI inbound API',
    description: 'Accept test results from external CI/CD',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.CRITICAL,
    sortOrder: 1000,
  });

  await upsertTask(project.id, user.id, {
    title: 'Verify demo scenario',
    description: 'Manual demo flow for MVP',
    status: TaskStatus.DONE,
    priority: Priority.MEDIUM,
    sortOrder: 1000,
  });

  const authSuite = await upsertSuite(project.id, {
    name: 'Authentication',
    description: 'Login and API authentication checks',
    sortOrder: 1000,
  });

  const projectsSuite = await upsertSuite(project.id, {
    name: 'Projects',
    description: 'Project CRUD flows',
    sortOrder: 2000,
  });

  const ciSuite = await upsertSuite(project.id, {
    name: 'CI Integration',
    description: 'Inbound and outbound CI/CD flows',
    sortOrder: 3000,
  });

  const loginValidCase = await upsertTestCase(
    project.id,
    authSuite.id,
    user.id,
    {
      externalId: 'auth/login_valid',
      title: 'Login with valid credentials',
      description: 'Check that a valid user can login',
      preconditions: 'User exists in the system',
      priority: Priority.HIGH,
      steps: [
        {
          stepNumber: 1,
          action: 'Open login page',
          expectedResult: 'Login form is displayed',
        },
        {
          stepNumber: 2,
          action: 'Enter valid credentials and submit',
          expectedResult: 'User is redirected to dashboard',
        },
      ],
    },
  );

  const loginInvalidCase = await upsertTestCase(
    project.id,
    authSuite.id,
    user.id,
    {
      externalId: 'auth/login_invalid',
      title: 'Login with invalid credentials',
      description: 'Check invalid credentials are rejected',
      preconditions: 'User exists in the system',
      priority: Priority.MEDIUM,
      steps: [
        {
          stepNumber: 1,
          action: 'Open login page',
          expectedResult: 'Login form is displayed',
        },
        {
          stepNumber: 2,
          action: 'Enter invalid credentials and submit',
          expectedResult: 'Error message is displayed',
        },
      ],
    },
  );

  const createProjectCase = await upsertTestCase(
    project.id,
    projectsSuite.id,
    user.id,
    {
      externalId: 'projects/create_project',
      title: 'Create project',
      description: 'Check project creation flow',
      preconditions: 'Authenticated user exists',
      priority: Priority.HIGH,
      steps: [
        {
          stepNumber: 1,
          action: 'Send create project request',
          expectedResult: 'Project is created',
        },
        {
          stepNumber: 2,
          action: 'Request project list',
          expectedResult: 'Created project exists in the list',
        },
      ],
    },
  );

  const ciInboundCase = await upsertTestCase(project.id, ciSuite.id, user.id, {
    externalId: 'ci/inbound_accepts_results',
    title: 'CI inbound accepts results',
    description: 'Check CI inbound endpoint creates test run items',
    preconditions: 'Project and mapped test cases exist',
    priority: Priority.CRITICAL,
    steps: [
      {
        stepNumber: 1,
        action: 'Send CI result payload',
        expectedResult: 'Test run is created',
      },
      {
        stepNumber: 2,
        action: 'Check test run items',
        expectedResult: 'Results are mapped to test cases',
      },
    ],
  });

  const ciOutboundCase = await upsertTestCase(project.id, ciSuite.id, user.id, {
    externalId: 'ci/outbound_triggers_pipeline',
    title: 'CI outbound triggers pipeline',
    description: 'Check SmartTMS can trigger external pipeline',
    preconditions: 'CI integration exists',
    priority: Priority.HIGH,
    steps: [
      {
        stepNumber: 1,
        action: 'Trigger CI integration',
        expectedResult: 'HTTP POST is sent to external CI',
      },
    ],
  });

  const startedAt = new Date(Date.now() - 5 * 60 * 1000);
  const finishedAt = new Date();

  const testRun = await prisma.testRun.upsert({
    where: {
      projectId_externalKey: {
        projectId: project.id,
        externalKey: 'seed:manual-demo-run',
      },
    },
    update: {
      status: TestRunStatus.COMPLETED,
      finishedAt,
    },
    create: {
      projectId: project.id,
      name: 'Demo Manual Run',
      source: TestRunSource.MANUAL,
      status: TestRunStatus.COMPLETED,
      externalKey: 'seed:manual-demo-run',
      startedAt,
      finishedAt,
      createdById: user.id,
    },
  });

  await upsertTestRunItem(
    testRun.id,
    loginValidCase.id,
    loginValidCase.externalId,
    TestResultStatus.PASSED,
    150,
    null,
  );

  await upsertTestRunItem(
    testRun.id,
    loginInvalidCase.id,
    loginInvalidCase.externalId,
    TestResultStatus.FAILED,
    210,
    'Expected 401 but got 500',
  );

  await upsertTestRunItem(
    testRun.id,
    createProjectCase.id,
    createProjectCase.externalId,
    TestResultStatus.SKIPPED,
    null,
    null,
  );

  await upsertTestRunItem(
    testRun.id,
    ciInboundCase.id,
    ciInboundCase.externalId,
    TestResultStatus.BLOCKED,
    null,
    'Blocked by missing CI inbound token',
  );

  await upsertTestRunItem(
    testRun.id,
    ciOutboundCase.id,
    ciOutboundCase.externalId,
    TestResultStatus.RETEST,
    90,
    'Flaky external service response',
  );

  console.log('Seed finished.');

  if (demoApiToken) {
    console.log('');
    console.log('Demo API token:');
    console.log(demoApiToken);
    console.log('Store it now. It will not be shown again.');
  } else {
    console.log('Demo API token already exists. Plaintext token is not shown.');
  }

  if (demoInboundToken) {
    console.log('');
    console.log('Demo project inbound CI token:');
    console.log(demoInboundToken);
    console.log('Store it now. It will not be shown again.');
  } else {
    console.log(
      'Demo inbound token already exists. Plaintext token is not shown.',
    );
  }

  if (demoMemberToken) {
    console.log('');
    console.log('Demo Member token:');
    console.log(demoMemberToken);
    console.log('Store it now. It will not be shown again.');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
