# TBT Alıştırma

Node.js 24 ile `npm ci`, ardından `npm run dev` çalıştırın. Üretim için `npm run build` ve `npm start` kullanın. Üretim ortamında HTTPS kullanın. Yerel bağlantı için http://localhost:3000 adresini açın.

`.env.local` içinde DATABASE_URL değerini CockroachDB bağlantı adresi olarak tanımlayın. TLS doğrulaması için sslmode=verify-full kullanın. Mevcut veritabanı hazırdır. Uygulamayı yeniden başlatmak için aktarım gerekmez.

## Yeni veritabanına aktarım

1. `python -m pip install pypdf` ile PDF okuyucuyu kurun.
2. `python scripts/roster.py` ile Downloads klasöründeki dokuz listeyi okuyun. Başka bir klasör için yolu komutun sonuna ekleyin.
3. `.private/seed.env` dosyasında FACULTY_PASSWORD değerini çift tırnak içinde tanımlayın.
4. `npm run seed` tabloları oluşturur ve eksik hesapları ekler. Mevcut parolaları değiştirmez. İşlemden sonra geçici students.json ve seed.env dosyalarını .private klasöründen silin.

Öğrenci parolası adın Türkçe büyük ilk harfi, numaranın son dört hanesi, ünlem ve küçük harfli bölüm kodundan oluşur. Yerel Yönetimler için yy kullanılır. Bu şablon tahmin edilebilir. İnternete açmadan önce kişiye özel parolalara geçilmesi önerilir.

## Sonuçlar

İlk kontrol edilen yanıt denemeyi başlatır. Son yanıt tamamlanma zamanını kaydeder. Hafta kartları sadece tamamlanmış haftalık testlerin en iyi puanını gösterir. Karışık testler ve yanlış tekrarları ayrı filtrelenir. Soru anahtarı hafta ve özgün soru sırasıdır. Şık indeksleri karıştırma öncesindeki sıraya karşılık gelir. Raporlar sayfa açıldığında yüklenir, güncellemek için sayfayı yenileyin.

Soru bankası lib/weeks.json dosyasındadır. Kayıtlı denemelerin doğru yorumlanması için bu dosyadaki soru ve seçenek sırasını koruyun.
