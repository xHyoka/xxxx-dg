/* Sitenin tüm yazıları ve ayarları burada.
   Fotoğraflar/şarkılar gelince sadece bu dosyayı ve pages-data.js'i güncelleriz. */
window.CONFIG = {
  name: "Sevgilim",                       // örn: "Elif"
  introTitle: "Doğum günün kutlu olsun",
  introText: "Senin için küçük bir sürprizim var. Kulaklığını tak, anılarımızı sırayla boyayalım.",

  // Doğum gününden önce açılmasın istersen tarih yaz, istemezsen null bırak.
  // Örnek: "2027-01-02T00:00:00+03:00"   (test için adresin sonuna ?dev=1 ekle)
  unlockDate: null,

  // Müzik: dosyaları music/ klasörüne koy. Boşsa müzik çubuğu görünmez.
  // Örnek: { title: "Şarkı adı - Sanatçı", src: "music/01.mp3" }
  playlist: [],

  // Galeri: fotoğrafları gallery/ klasörüne koy. Boşsa örnek çerçeveler görünür.
  // Örnek: { src: "gallery/01.jpg", caption: "Ağustos 2026" }
  galleryTitle: "Bizim Anılarımız",
  galleryText: "Hepsi senin çerçevende. Dokunup büyütebilirsin.",
  gallery: [],

  finalTitle: "İyi ki doğdun!",
  finalNote: "Buraya kapanış notunu yazacaksın. İyi ki varsın, iyi ki benimlesin.",
  blendLink: ""                           // Spotify Blend linki (boşsa buton görünmez)
};
