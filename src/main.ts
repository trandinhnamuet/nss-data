import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ScraperService } from './scraper.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  
  // Lấy dữ liệu giá carbon khi app khởi động
  const scraperService = app.get(ScraperService);
  
  try {
    const data = await scraperService.scrapeCarbonPrices();
    scraperService.printCarbonPrices(data);
  } catch (error) {
    console.error('❌ Lỗi khi lấy dữ liệu:', error.message);
    console.error('Stack trace:', error.stack);
  }
  
  // Không chạy server để tránh lỗi port, chỉ scrape và thoát
  console.log('✅ Hoàn tất! Chương trình sẽ thoát sau 3 giây...');
  setTimeout(() => {
    process.exit(0);
  }, 3000);
}
bootstrap();
