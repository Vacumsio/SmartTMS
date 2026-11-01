import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

describe('CI Flow (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Очистка данных перед каждым тестом
    await prisma.testRunItem.deleteMany();
    await prisma.testRun.deleteMany();
    await prisma.testCase.deleteMany();
    await prisma.testSuite.deleteMany();
    await prisma.task.deleteMany();
    await prisma.ciIntegration.deleteMany();
    await prisma.project.deleteMany();
    await prisma.user.deleteMany();
  });

  it('полный цикл: создать проект → тест-кейс → отправить результаты', async () => {
    // 1. Создать пользователя и токен напрямую через сервисы или сидом
    // Здесь должен быть ваш код создания пользователя и получения токена
    // 2. Создать проект
    // 3. Создать тест-кейс с внешним идентификатором
    // 4. Отправить результаты во входящий эндпоинт
    // 5. Проверить, что создан прогон
    // 6. Проверить, что результат привязан к тест-кейсу
  });

  it('повторная отправка не создаёт дубли прогонов', async () => {
    // Отправить тот же самый запрос дважды и убедиться, что прогон один
  });
});
