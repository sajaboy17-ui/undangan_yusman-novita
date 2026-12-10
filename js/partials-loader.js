(function () {
  const daftarPartial = [
    { url: 'partials/sampul.html', targetId: 'wadah-sampul' },
    { url: 'partials/konten-utama.html', targetId: 'wadah-konten-utama' },
    { url: 'partials/modal-pengaturan.html', targetId: 'wadah-modal-pengaturan' }
  ];

  const urutanSkrip = [
    'js/render.js',
    'js/editor.js',
    'js/main.js'
  ];

  function muatSatuSkrip(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Gagal memuat skrip: ${src}`));
      document.body.appendChild(script);
    });
  }

  async function inisialisasiAplikasi() {
    try {
      await Promise.all(
        daftarPartial.map(async ({ url, targetId }) => {
          const res = await fetch(url, { cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status} saat memuat ${url}`);
          const html = await res.text();
          const wadah = document.getElementById(targetId);
          if (wadah) wadah.innerHTML = html;
        })
      );

      for (const src of urutanSkrip) {
        await muatSatuSkrip(src);
      }

      document.dispatchEvent(new CustomEvent('undangan:siap'));
    } catch (err) {
      console.error('Gagal menginisialisasi partial/skrip:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inisialisasiAplikasi, { once: true });
  } else {
    inisialisasiAplikasi();
  }
})();
