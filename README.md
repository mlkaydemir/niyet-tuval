başvuru linki: https://youtu.be/P_jl2zDfwaU?si=Bi7d5HgqYl2enlKW
# NiyetTuval — AI-Native Kişisel Tuval

Kullanıcının niyetiyle boş bir tuvalden kişisel bir sayfaya evrilen **AI-native web uygulaması**.

- **Canlı Demo:**https://niyettuvalll.vercel.app/
- **Demo Videosu (YouTube):**

---

## Nedir ve Nasıl Çalışır?

1. **Giriş (Z1):** Kullanıcı adıyla oturum açılır; her kullanıcı yalnızca kendi tuvalini görür.
2. **Boş Tuval (Z2):** İlk girişte sayfada hiçbir hazır kutu yoktur.
3. **Niyetten Kutu (Z3):** Kullanıcı ne istediğini yazar veya mikrofon (Web Speech API) ile söyler. Yapay zekâ bu niyetten yapılandırılmış bir kutu tanımı üretir.
4. **Onay — "Saklayayım mı?" (Z4):** Kutu önce önizleme modalında gelir. **Evet, Sabitle** denirse tuvale eklenir; **Hayır** denirse kaybolur.
5. **Pin, Taşı, Boyutlandır (Z5):** 12 sütunlu grid üzerinde kutular sürüklenip bırakılarak taşınabilir ve sağ alt köşesinden büyütülüp küçültülebilir.
6. **Düzenle ve Sil (Z6):** Var olan her kutu üzerindeki **AI ile İyileştir** butonuyla güncellenebilir (örn. *"ilerleme çubuğu ekle"*, *"rengini yeşil yap"*) veya silinebilir.
7. **Kalıcılık (Z7):** Sayfa yenilendiğinde veya tekrar giriş yapıldığında kutuların konumu, boyutu ve içeriği `localStorage` üzerinden korunur.
8. **Güvenli Hata Yönetimi (Z9):** API hatası, zaman aşımı (12 sn), geçersiz JSON veya XSS amaçlı link (`javascript:...`) geldiğinde sayfa çökmez; anlaşılır hata mesajı gösterilir.

---

## Mimari: "Decision, Not Generate"

LLM'den ham HTML/JS üretip sayfada çalıştırmak yerine **yapılandırılmış JSON şeması + Zod doğrulaması** kullanılır:

```text
[Kullanıcı Niyeti]
       │
       ▼
[AI Karar Motoru] (Gemini Flash / OpenRouter / Yerel NLU, temperature: 0)
       │  JSON: { type, title, theme, w, h, config }
       ▼
[Zod Şema Doğrulayıcı] ──(Hatalı/XSS)──▶ [Güvenli Hata Banner'ı (Z9)]
       │
       ▼ (Geçerli)
[Önizleme: "Saklayayım mı?"] ──(Hayır)──▶ [İptal]
       │ (Evet)
       ▼
[12-Sütunlu Grid Tuval] + [Hazır React Bileşenleri: countdown, todo, note, clock, weather, link, chart, counter]
```

### LLM Seçenekleri ve Sorgu Başına Yaklaşık Maliyet

| Sağlayıcı | Model | `temperature` | Sorgu Başına Yaklaşık Maliyet |
|---|---|---|---|
| **Yerel AI Modu (Varsayılan)** | `niyettuval-local-nlu-v1` | Deterministik | **\$0** (API anahtarı gerektirmez) |
| **Google Gemini** | `gemini-2.0-flash` | `0` | Ücretsiz katman / ~\$0.0001 |
| **OpenRouter** | `qwen/qwen-2.5-72b-instruct:free` | `0` | **\$0** (Ücretsiz model) |

> **Güvenlik Notu:** API anahtarları asla repoya commit edilmez; arayüzdeki **Ayarlar** modalından girilir ve yalnızca tarayıcının `localStorage` alanında saklanır.

---

## Kullanılan Teknolojiler

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons
- **Şema & Doğrulama:** Zod (`AIWidgetPayloadSchema`)
- **Test:** Vitest (Golden Set + Birim Testleri), Playwright (E2E + Ekran Görüntüsü Snapshot Testi)
- **Yayın (Deploy):** GitHub Pages (`.github/workflows/deploy.yml`) ve Vercel (`vercel.json`) hazır yapılandırması

---

## Ekran Görüntüleri

### 1. Boş Tuval (İlk Giriş)
![Boş Tuval](docs/screenshots/01-bos-tuval.png)

### 2. Dolu Tuval (4+ Kutu ve İyileştirilmiş Geri Sayım)
![Dolu Tuval](docs/screenshots/02-dolu-tuval.png)

---

## Kurulum ve Çalıştırma

```bash
# 1. Bağımlılıkları kur
npm install

# 2. Geliştirme sunucusunu başlat
npm run dev

# 3. Üretim derlemesi
npm run build
```

---

## Testler (İçerik Kodsa Test Edilir)

### 1. Golden Set ve Şema Doğrulama Testleri (`tests/golden.json`, `tests/golden.test.ts`)
- 10 örnek niyet içeren `golden.json` üzerinde şema geçerliliği, beklenen `type` ve `theme` doğruluğu test edilir.
- Kutu iyileştirme (`refineWidgetLocally`), bozuk JSON reddi ve `javascript:` XSS koruması doğrulanır.

```bash
npm test
```

### 2. Uçtan Uca ve Ekran Görüntüsü Snapshot Testleri (`tests/e2e/canvas.spec.ts`)
- Giriş -> Boş Tuval -> Önizleme Reddi -> 4 Kutu Sabitleme -> AI İyileştirme -> Sayfa Yenileme Kalıcılığı -> Silme -> Hata Yönetimi ve `toHaveScreenshot` testi:

```bash
npm run test:e2e
```
