import { expect, test } from '@playwright/test';
import path from 'node:path';

test.describe('NiyetTuval — Z1-Z9 Uçtan Uca & Ekran Görüntüsü Testleri', () => {
  test('giriş, boş tuval, önizleme reddi/kabulü, iyileştirme, kalıcılık ve silme', async ({
    page,
  }) => {
    await page.goto('/');

    // Z1: Giriş ekranı
    await page.getByLabel('Kullanıcı Adı').fill('sureyya');
    await page.getByRole('button', { name: 'Tuvalime Gir' }).click();

    // Z2: Boş tuval
    const emptyState = page.getByTestId('empty-canvas-state');
    await expect(emptyState).toBeVisible();

    // README için Boş Tuval ekran görüntüsü
    await page.screenshot({
      path: path.join(process.cwd(), 'docs', 'screenshots', '01-bos-tuval.png'),
      fullPage: true,
    });

    // Z3 & Z4: Niyet yaz -> Önizleme -> "Hayır" ile reddet
    const input = page.getByTestId('intent-input');
    const submitBtn = page.getByTestId('intent-submit-btn');

    await input.fill('İstanbul hava durumu');
    await submitBtn.click();
    await expect(page.getByTestId('preview-modal')).toBeVisible();
    await expect(page.getByText('Saklayayım mı?')).toBeVisible();
    await page.getByTestId('reject-preview-btn').click();
    await expect(emptyState).toBeVisible();

    // 4 kutu oluştur ve sabitle
    const intents = [
      'Final sınavıma geri sayım koy',
      'Bugünkü yapılacaklarım: sunumu hazırla, testleri çalıştır, deploy et',
      'İstanbul hava durumu',
      'Haftalık çalışma saatlerim grafiği',
    ];

    for (const intent of intents) {
      await input.fill(intent);
      await submitBtn.click();
      await expect(page.getByTestId('preview-modal')).toBeVisible();
      await page.getByTestId('accept-preview-btn').click();
    }

    const cards = page.locator('[data-testid^="widget-card-"]');
    await expect(cards).toHaveCount(4);

    // Z6: İlk kutuyu (countdown) AI ile iyileştir -> ilerleme çubuğu ekle
    const firstCard = cards.first();
    await firstCard.getByLabel('Kutuyu AI ile iyileştir').click();
    await firstCard.getByLabel('İyileştirme komutu').fill('ilerleme çubuğu ekle');
    await firstCard.getByLabel('İyileştirmeyi uygula').click();
    await expect(firstCard.getByRole('progressbar')).toBeVisible();

    // README için 4 kutulu Dolu Tuval ekran görüntüsü
    await page.screenshot({
      path: path.join(process.cwd(), 'docs', 'screenshots', '02-dolu-tuval.png'),
      fullPage: true,
    });

    // Z7: Sayfayı yenile ve kalıcılığı doğrula
    await page.reload();
    await expect(cards).toHaveCount(4);
    await expect(cards.first().getByRole('progressbar')).toBeVisible();

    // Z6: Bir kutuyu sil
    await cards.last().getByLabel('Kutuyu sil').click();
    await expect(cards).toHaveCount(3);

    // Z9: Boş girdi hatası sayfayı çökertmez, hata banner'ı gösterir
    await input.fill('   ');
    await submitBtn.click();
    await expect(page.getByTestId('error-banner')).toBeVisible();
  });

  test('sabit tuval durumu snapshot testi', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Kullanıcı Adı').fill('snapshot_user');
    await page.getByRole('button', { name: 'Tuvalime Gir' }).click();

    await expect(page.getByTestId('empty-canvas-state')).toBeVisible();
    await expect(page).toHaveScreenshot('empty-canvas.png', {
      maxDiffPixelRatio: 0.02,
    });
  });
});
