# SU — Özel yapay zekâ sohbeti

Node.js 20+ gerekir. `.env.example` dosyasını `.env` olarak kopyala ve `SU_PASSWORD`, `SESSION_SECRET` (uzun rastgele değer) ve `GEMINI_API_KEY` alanlarını doldur. Ardından `npm install` ve `npm start` çalıştır.

Bir Node.js web servisine dağıtırken bu üç değeri hosting panelinin Environment Variables / Secrets bölümüne gir. `.env` dosyasını veya Gemini anahtarını herkese açık depoya yükleme.

Sohbet geçmişi yalnızca bu tarayıcıdaki localStorage içinde tutulur; sunucuya kaydedilmez ve tarayıcı verileri silinirse kaybolur. Üretimde HTTPS kullan.
