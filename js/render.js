(function () {
  const cfg = window.UNDANGAN_CONFIG || {};
  let sudahRenderAwal = false;

  function normalisasiGaleri(items) {
    if (!Array.isArray(items) || !items.length) return [];
    return items.map((item, idx) => {
      if (typeof item === 'string') {
        return { src: item, alt: `Galeri ${idx + 1}` };
      }
      return {
        src: item.src || `assets/images/galeri-${idx + 1}.jpg`,
        alt: item.alt || `Galeri ${idx + 1}`
      };
    });
  }

  function renderRangkaianAcara(daftarAcara = cfg.rangkaianAcara || []) {
    const wadah = document.getElementById('grid-acara');
    if (!wadah) return;

    wadah.innerHTML = '';

    daftarAcara.forEach((acara, index) => {
      const nomor = index + 1;
      const prefix = acara.id || `acara_${nomor}`;

      const artikel = document.createElement('article');
      artikel.className = 'kartu-acara';
      artikel.setAttribute('data-editable', `kotak_${prefix}`);
      artikel.setAttribute('data-box', 'true');

      const h4 = document.createElement('h4');
      h4.className = 'nama-acara';
      h4.setAttribute('data-editable', `${prefix}_judul`);
      h4.textContent = acara.judul || `Acara ${nomor}`;

      const pWaktu = document.createElement('p');
      pWaktu.className = 'waktu-acara';
      pWaktu.setAttribute('data-editable', `${prefix}_waktu`);
      pWaktu.textContent = acara.waktu || '';

      const pLokasi = document.createElement('p');
      pLokasi.className = 'lokasi-acara';
      pLokasi.setAttribute('data-editable', `${prefix}_lokasi`);
      pLokasi.textContent = acara.lokasi || '';

      const linkMaps = document.createElement('a');
      linkMaps.id = `link-maps-${nomor}`;
      linkMaps.className = 'btn-sekunder';
      linkMaps.href = acara.mapsUrl || 'https://maps.google.com/?q=Mamasa';
      linkMaps.target = '_blank';
      linkMaps.rel = 'noopener';
      linkMaps.textContent = 'Buka Google Maps';

      artikel.append(h4, pWaktu, pLokasi, linkMaps);
      wadah.appendChild(artikel);
    });
  }

  function renderGaleriFoto(daftarFoto = cfg.galeriDefault || []) {
    const wadah = document.getElementById('galeri-grid');
    if (!wadah) return;

    const items = normalisasiGaleri(daftarFoto);
    wadah.innerHTML = '';

    items.forEach((foto) => {
      const div = document.createElement('div');
      div.className = 'item-galeri';

      const img = document.createElement('img');
      img.src = foto.src;
      img.alt = foto.alt;
      img.loading = 'lazy';

      div.appendChild(img);
      wadah.appendChild(div);
    });
  }

  function jalankanRenderAwal() {
    if (sudahRenderAwal) return;
    sudahRenderAwal = true;
    renderRangkaianAcara();
    renderGaleriFoto();
  }

  document.addEventListener('undangan:siap', jalankanRenderAwal, { once: true });
  document.addEventListener('DOMContentLoaded', jalankanRenderAwal, { once: true });

  window.UNDANGAN_RENDER = {
    renderRangkaianAcara,
    renderGaleriFoto,
    normalisasiGaleri
  };
})();
