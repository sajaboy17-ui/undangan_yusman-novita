(function () {
  const cfg = window.UNDANGAN_CONFIG;
  let targetDate = new Date(cfg.tanggalAcaraISO).getTime();
  let sudahDiinisialisasi = false;

  function tampilkanNamaTamuDariURL() {
    const params = new URLSearchParams(window.location.search);
    const to = params.get('to');
    const elNama = document.getElementById('nama-tamu-tampil');
    if (to && elNama) {
      elNama.textContent = to.trim();
    }
  }

  function bukaUndangan() {
    const sampul = document.getElementById('sampul-undangan');
    const isi = document.getElementById('isi-undangan');
    if (sampul) sampul.classList.add('tersembunyi');
    if (isi) isi.classList.remove('tersembunyi');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const audio = document.getElementById('audio-latar');
    if (audio && audio.paused) {
      audio.play().catch(() => {});
    }
  }

  function toggleMusikUndangan() {
    const audio = document.getElementById('audio-latar');
    const btn = document.getElementById('btn-toggle-musik');
    if (!audio) return;

    if (audio.paused) {
      audio.play().then(() => {
        if (btn) btn.textContent = '❚❚ Jeda';
      }).catch(() => {});
    } else {
      audio.pause();
      if (btn) btn.textContent = '♪ Musik';
    }
  }

  function updateCountdown() {
    const now = Date.now();
    const selisih = Math.max(0, targetDate - now);

    const hari = Math.floor(selisih / (1000 * 60 * 60 * 24));
    const jam = Math.floor((selisih / (1000 * 60 * 60)) % 24);
    const menit = Math.floor((selisih / (1000 * 60)) % 60);
    const detik = Math.floor((selisih / 1000) % 60);

    const pad = (n) => String(n).padStart(2, '0');
    const elHari = document.getElementById('cd-hari');
    const elJam = document.getElementById('cd-jam');
    const elMenit = document.getElementById('cd-menit');
    const elDetik = document.getElementById('cd-detik');

    if (elHari) elHari.textContent = pad(hari);
    if (elJam) elJam.textContent = pad(jam);
    if (elMenit) elMenit.textContent = pad(menit);
    if (elDetik) elDetik.textContent = pad(detik);
  }

  function setTargetCountdown(isoOrLocalValue) {
    const parsed = new Date(isoOrLocalValue).getTime();
    if (!Number.isNaN(parsed)) {
      targetDate = parsed;
      updateCountdown();
    }
  }

  function muatUcapan() {
    const wadah = document.getElementById('daftar-ucapan');
    if (!wadah) return;
    let daftar = [];
    try {
      daftar = JSON.parse(localStorage.getItem(cfg.storageKeys.ucapan) || '[]');
    } catch (_) {
      daftar = [];
    }

    if (!daftar.length) {
      wadah.innerHTML = '<div class="item-ucapan"><p>Belum ada ucapan. Jadilah yang pertama mengirimkan doa restu.</p></div>';
      return;
    }

    wadah.innerHTML = daftar
      .map(
        (item) => `
        <div class="item-ucapan">
          <strong>${escapeHtml(item.nama)}</strong> • <small>${escapeHtml(item.kehadiran)}</small>
          <p>${escapeHtml(item.pesan)}</p>
        </div>`
      )
      .join('');
  }

  function escapeHtml(teks) {
    return String(teks || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function inisialisasiMain() {
    if (sudahDiinisialisasi) return;
    if (!document.getElementById('sampul-undangan') && !document.getElementById('isi-undangan')) return;
    sudahDiinisialisasi = true;

    tampilkanNamaTamuDariURL();
    updateCountdown();
    setInterval(updateCountdown, 1000);
    muatUcapan();

    document.getElementById('btn-buka-undangan')?.addEventListener('click', bukaUndangan);
    document.getElementById('btn-toggle-musik')?.addEventListener('click', toggleMusikUndangan);

    document.getElementById('btn-salin-rek')?.addEventListener('click', () => {
      const noRek = document.getElementById('no-rekening-tampil')?.textContent?.trim() || '';
      if (!noRek) return;
      navigator.clipboard?.writeText(noRek).then(() => {
        alert(`Nomor rekening disalin: ${noRek}`);
      }).catch(() => {});
    });

    const formUcapan = document.getElementById('form-ucapan');
    formUcapan?.addEventListener('submit', (e) => {
      e.preventDefault();
      const nama = document.getElementById('input-nama-ucapan')?.value.trim();
      const kehadiran = document.getElementById('input-kehadiran-ucapan')?.value || 'Hadir';
      const pesan = document.getElementById('input-pesan-ucapan')?.value.trim();
      if (!nama || !pesan) return;

      let daftar = [];
      try {
        daftar = JSON.parse(localStorage.getItem(cfg.storageKeys.ucapan) || '[]');
      } catch (_) {
        daftar = [];
      }
      daftar.unshift({ nama, kehadiran, pesan, waktu: new Date().toISOString() });
      localStorage.setItem(cfg.storageKeys.ucapan, JSON.stringify(daftar));
      formUcapan.reset();
      muatUcapan();
    });
  }

  document.addEventListener('undangan:siap', inisialisasiMain, { once: true });
  document.addEventListener('DOMContentLoaded', inisialisasiMain, { once: true });

  window.setTargetCountdown = setTargetCountdown;
  window.toggleMusikUndangan = toggleMusikUndangan;
})();

