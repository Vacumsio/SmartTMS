import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { AiService } from '../src/ai/ai.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const aiService = app.get(AiService);

  console.log('Starting vector population...');
  await aiService.populateExistingEmbeddings();
  console.log('Vectors populated successfully.');

  await app.close();
}

bootstrap();
