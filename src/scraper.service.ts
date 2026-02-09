import { Injectable } from '@nestjs/common';
import axios from 'axios';

interface CarbonPrice {
  market: string;
  last: string;
  change: string;
  ytd: string;
}

interface CarbonPriceData {
  complianceMarkets: CarbonPrice[];
  voluntaryMarkets: CarbonPrice[];
  scrapedAt: string;
}

@Injectable()
export class ScraperService {
  async scrapeCarbonPrices(): Promise<CarbonPriceData> {
    console.log('🌐 Đang lấy dữ liệu từ API...');
    
    try {
      // Call trực tiếp PHP endpoint để lấy CSV data
      const response = await axios.get(
        'https://carboncredits.com/wp-content/themes/fetchcarbonprices.php',
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'text/csv,text/plain,*/*',
            'Referer': 'https://carboncredits.com/carbon-prices-today/',
          },
          timeout: 30000,
        }
      );

      const csvText = response.data;
      console.log('✅ Nhận được CSV data');

      // Parse CSV
      const rows = csvText
        .trim()
        .split('\n')
        .map((row: string) => row.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/))
        .map((row: string[]) => row.map((cell: string) => cell.replace(/^"|"$/g, '').trim()));

      const complianceMarkets: CarbonPrice[] = [];
      const voluntaryMarkets: CarbonPrice[] = [];
      let currentSection: 'compliance' | 'voluntary' | null = null;

      rows.forEach((row, index) => {
        if (!row || row.length === 0) return;

        // Heading: COMPLIANCE MARKETS
        if (index === 0 || row[0].includes('Compliance Markets')) {
          currentSection = 'compliance';
          return;
        }

        // Heading: VOLUNTARY MARKETS
        if (row[0] === 'Voluntary Markets' || row[0].includes('Voluntary')) {
          currentSection = 'voluntary';
          return;
        }

        // Data Row
        if (row.length === 4 && row[0] !== '') {
          const priceData: CarbonPrice = {
            market: row[0],
            last: row[1],
            change: row[2],
            ytd: row[3],
          };

          if (currentSection === 'compliance') {
            complianceMarkets.push(priceData);
          } else if (currentSection === 'voluntary') {
            voluntaryMarkets.push(priceData);
          }
        }
      });

      console.log(`📊 Đã parse: ${complianceMarkets.length} Compliance Markets, ${voluntaryMarkets.length} Voluntary Markets\n`);

      return {
        complianceMarkets,
        voluntaryMarkets,
        scrapedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('❌ Lỗi khi fetch data:', error.message);
      throw error;
    }
  }

  printCarbonPrices(data: CarbonPriceData): void {
    console.log('═══════════════════════════════════════════════════════════');
    console.log('          🌍 LIVE CARBON PRICES TODAY 🌍');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`Scraped at: ${new Date(data.scrapedAt).toLocaleString()}\n`);

    console.log('📊 COMPLIANCE MARKETS');
    console.log('─────────────────────────────────────────────────────────');
    console.table(
      data.complianceMarkets.map((item) => ({
        '🌍 Market': item.market,
        '💰 Last': item.last,
        '📈 Change': item.change,
        '📅 YTD': item.ytd,
      }))
    );

    console.log('\n📊 VOLUNTARY MARKETS');
    console.log('─────────────────────────────────────────────────────────');
    console.table(
      data.voluntaryMarkets.map((item) => ({
        '🌍 Market': item.market,
        '💰 Last': item.last,
        '📈 Change': item.change,
        '📅 YTD': item.ytd,
      }))
    );

    console.log('═══════════════════════════════════════════════════════════\n');
  }
}
