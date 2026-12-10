(function () {
  const cfg = window.UNDANGAN_CONFIG;
  const STORAGE_KEY = cfg.storageKeys.state;

  // Ganti kunci rahasia ini dengan kode unik milik Anda sendiri
  const KUNCI_RAHASIA_EDITOR = 'yusman1212';
  const SESSION_KEY_EDITOR = 'akses_editor_undangan_aktif';

  let sudahDiinisialisasi = false;

  function cekAksesEditorDiizinkan() {
    try {
      const params = new URLSearchParams(window.location.search);
      const kodeDariUrl = params.get('edit');

      if (kodeDariUrl && kodeDariUrl === KUNCI_RAHASIA_EDITOR) {
        sessionStorage.setItem(SESSION_KEY_EDITOR, '1');
      }

      return sessionStorage.getItem(SESSION_KEY_EDITOR) === '1';
    } catch (_) {
      return false;
    }
  }

  let bolehEdit = cekAksesEditorDiizinkan();

  function normalisasiItemGaleri(items) {
    if (window.UNDANGAN_RENDER && typeof window.UNDANGAN_RENDER.normalisasiGaleri === 'function') {
      const hasil = window.UNDANGAN_RENDER.normalisasiGaleri(items);
      if (hasil.length) return hasil;
    }
    const sumber = Array.isArray(items) && items.length ? items : (cfg.galeriDefault || []);
    return sumber.map((item, idx) =>
      typeof item === 'string'
        ? { src: item, alt: `Galeri ${idx + 1}` }
        : { src: item.src || `assets/images/galeri-${idx + 1}.jpg`, alt: item.alt || `Galeri ${idx + 1}` }
    );
  }

  const acaraList = Array.isArray(cfg.rangkaianAcara) ? cfg.rangkaianAcara : [];

  const state = {
    texts: {},
    styles: {},
    boxes: {},
    photos: {
      pria: cfg.fotoPriaDefault,
      wanita: cfg.fotoWanitaDefault,
      galeri: normalisasiItemGaleri(cfg.galeriDefault)
    },
    music: {
      src: cfg.audioDefault,
      volume: 0.7
    },
    meta: {
      tanggalTarget: '2026-12-12T08:00',
      maps1: acaraList[0]?.mapsUrl || 'https://maps.google.com/?q=Mamasa',
      maps2: acaraList[1]?.mapsUrl || 'https://maps.google.com/?q=Mamasa',
      maps3: acaraList[2]?.mapsUrl || 'https://maps.google.com/?q=Mamasa'
    }
  };

  let elemenTeksAktif = null;
  let elemenKotakAktif = null;

  function muatStateDariStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.texts) state.texts = { ...state.texts, ...parsed.texts };
      if (parsed.styles) state.styles = { ...state.styles, ...parsed.styles };
      if (parsed.boxes) state.boxes = { ...state.boxes, ...parsed.boxes };
      if (parsed.photos) {
        state.photos = {
          pria: parsed.photos.pria || cfg.fotoPriaDefault,
          wanita: parsed.photos.wanita || cfg.fotoWanitaDefault,
          galeri: Array.isArray(parsed.photos.galeri) && parsed.photos.galeri.length
            ? normalisasiItemGaleri(parsed.photos.galeri)
            : normalisasiItemGaleri(cfg.galeriDefault)
        };
      }
      if (parsed.music) {
        state.music = {
          src: parsed.music.src || cfg.audioDefault,
          volume: typeof parsed.music.volume === 'number' ? parsed.music.volume : 0.7
        };
      }
      if (parsed.meta) {
        state.meta = { ...state.meta, ...parsed.meta };
      }
    } catch (e) {
      console.warn('Gagal memuat state undangan:', e);
    }
  }

  function autoRegisterAllText() {
    const kandidat = document.querySelectorAll(
      'h1, h2, h3, h4, p, blockquote, .label-kecil, .tanggal-utama, .tanggal-acara-header'
    );
    let idx = 1;
    kandidat.forEach((el) => {
      if (el.closest('#modal-pengaturan') || el.closest('#form-ucapan')) return;
      if (!el.getAttribute('data-editable')) {
        el.setAttribute('data-editable', `teks_otomatis_${idx++}`);
      }
    });
  }

  function daftarElemenTeks() {
    return Array.from(document.querySelectorAll('[data-editable]')).filter(
      (el) => !el.hasAttribute('data-box')
    );
  }

  function daftarElemenKotak() {
    return Array.from(document.querySelectorAll('[data-box="true"]'));
  }

  function terapkanSemuaKeDOM() {
    daftarElemenTeks().forEach((el) => {
      const key = el.getAttribute('data-editable');
      if (Object.prototype.hasOwnProperty.call(state.texts, key)) {
        el.textContent = state.texts[key];
      }
      const st = state.styles[key];
      if (st) {
        if (st.fontFamily) el.style.fontFamily = st.fontFamily;
        if (st.fontSize) el.style.fontSize = st.fontSize;
        if (st.fontWeight) el.style.fontWeight = st.fontWeight;
        if (st.fontStyle) el.style.fontStyle = st.fontStyle;
        if (st.textAlign) el.style.textAlign = st.textAlign;
      }
    });

    daftarElemenKotak().forEach((box) => {
      const key = box.getAttribute('data-editable');
      const bx = state.boxes[key];
      if (bx) {
        if (bx.width) box.style.width = bx.width;
        if (bx.padding) box.style.padding = bx.padding;
      }
    });

    const imgPria = document.getElementById('foto-pria');
    const imgWanita = document.getElementById('foto-wanita');
    if (imgPria && state.photos.pria) imgPria.src = state.photos.pria;
    if (imgWanita && state.photos.wanita) imgWanita.src = state.photos.wanita;

    if (window.UNDANGAN_RENDER && typeof window.UNDANGAN_RENDER.renderGaleriFoto === 'function') {
      window.UNDANGAN_RENDER.renderGaleriFoto(state.photos.galeri);
    }

    const daftarMaps = [state.meta.maps1, state.meta.maps2, state.meta.maps3];
    daftarMaps.forEach((url, idx) => {
      const nomor = idx + 1;
      const linkEl = document.getElementById(`link-maps-${nomor}`);
      if (linkEl && url) {
        linkEl.href = url;
      }
      if (Array.isArray(cfg.rangkaianAcara) && cfg.rangkaianAcara[idx] && url) {
        cfg.rangkaianAcara[idx].mapsUrl = url;
      }
    });

    const audio = document.getElementById('audio-latar');
    if (audio) {
      if (state.music.src) {
        const sourceEl = audio.querySelector('source');
        if (sourceEl) sourceEl.src = state.music.src;
        if (audio.getAttribute('src') !== state.music.src) {
          audio.src = state.music.src;
        }
      }
      audio.volume = state.music.volume;
    }

    if (typeof window.setTargetCountdown === 'function' && state.meta.tanggalTarget) {
      window.setTargetCountdown(state.meta.tanggalTarget);
    }
  }

  function sinkronkanFormPengaturan() {
    const selectTeks = document.getElementById('pilih-teks-target');
    const selectKotak = document.getElementById('pilih-kotak-target');

    if (selectTeks) {
      selectTeks.innerHTML = '';
      daftarElemenTeks().forEach((el) => {
        const key = el.getAttribute('data-editable');
        const opt = document.createElement('option');
        opt.value = key;
        const ringkas = (el.textContent || '').trim().slice(0, 36) || key;
        opt.textContent = `${key} — "${ringkas}"`;
        selectTeks.appendChild(opt);
      });
      if (!elemenTeksAktif && selectTeks.options.length > 0) {
        pilihTeksByKey(selectTeks.options[0].value);
      }
    }

    if (selectKotak) {
      selectKotak.innerHTML = '';
      daftarElemenKotak().forEach((box) => {
        const key = box.getAttribute('data-editable');
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = key;
        selectKotak.appendChild(opt);
      });
      if (!elemenKotakAktif && selectKotak.options.length > 0) {
        pilihKotakByKey(selectKotak.options[0].value);
      }
    }

    const inputTgl = document.getElementById('input-tanggal-target');
    const inputM1 = document.getElementById('input-maps-1');
    const inputM2 = document.getElementById('input-maps-2');
    const inputM3 = document.getElementById('input-maps-3');
    const inputMusikUrl = document.getElementById('input-url-musik');
    const sliderVol = document.getElementById('slider-volume-musik');
    const labelVol = document.getElementById('label-volume-musik');

    if (inputTgl) inputTgl.value = state.meta.tanggalTarget || '2026-12-12T08:00';
    if (inputM1) inputM1.value = state.meta.maps1 || '';
    if (inputM2) inputM2.value = state.meta.maps2 || '';
    if (inputM3) inputM3.value = state.meta.maps3 || '';
    if (inputMusikUrl) inputMusikUrl.value = state.music.src || cfg.audioDefault;
    if (sliderVol) {
      const volPct = Math.round((state.music.volume ?? 0.7) * 100);
      sliderVol.value = volPct;
      if (labelVol) labelVol.textContent = `${volPct}%`;
    }
  }

function pilihTeksByKey(key) {
    const el = document.querySelector(`[data-editable="${key}"]`);
    if (!el || el.hasAttribute('data-box')) return;

    if (elemenTeksAktif) elemenTeksAktif.classList.remove('sedang-diedit');
    elemenTeksAktif = el;
    elemenTeksAktif.classList.add('sedang-diedit');

    const selectTeks = document.getElementById('pilih-teks-target');
    if (selectTeks) selectTeks.value = key;

    const inputIsi = document.getElementById('input-isi-teks');
    const sliderUkuran = document.getElementById('slider-ukuran-huruf');
    const labelUkuran = document.getElementById('label-ukuran-huruf');
    const pilihFont = document.getElementById('pilih-jenis-huruf');

    if (inputIsi) inputIsi.value = el.textContent;

    const computedSize = parseFloat(getComputedStyle(el).fontSize) || 16;
    const pxVal = Math.round(computedSize);
    if (sliderUkuran) sliderUkuran.value = Math.min(56, Math.max(11, pxVal));
    if (labelUkuran) labelUkuran.textContent = `${pxVal}px`;

    const fontVal = state.styles[key]?.fontFamily || getComputedStyle(el).fontFamily;
    if (pilihFont) {
      const cocok = Array.from(pilihFont.options).find((o) =>
        fontVal.includes(o.value.split(',')[0].replace(/['"]/g, ''))
      );
      if (cocok) pilihFont.value = cocok.value;
    }
  }

  function pilihKotakByKey(key) {
    const box = document.querySelector(`[data-box="true"][data-editable="${key}"]`);
    if (!box) return;

    if (elemenKotakAktif) elemenKotakAktif.classList.remove('sedang-diedit');
    elemenKotakAktif = box;
    elemenKotakAktif.classList.add('sedang-diedit');

    const selectKotak = document.getElementById('pilih-kotak-target');
    if (selectKotak) selectKotak.value = key;

    const sliderLebar = document.getElementById('slider-lebar-kotak');
    const labelLebar = document.getElementById('label-lebar-kotak');
    const sliderRuang = document.getElementById('slider-ruang-kotak');
    const labelRuang = document.getElementById('label-ruang-kotak');

    const lebarPct = parseInt(state.boxes[key]?.width, 10) || 100;
    const ruangPx = parseInt(state.boxes[key]?.padding, 10) || parseInt(getComputedStyle(box).paddingTop, 10) || 20;

    if (sliderLebar) sliderLebar.value = lebarPct;
    if (labelLebar) labelLebar.textContent = `${lebarPct}%`;
    if (sliderRuang) sliderRuang.value = ruangPx;
    if (labelRuang) labelRuang.textContent = `${ruangPx}px`;
  }

  function perbaruiGayaTeks(patch) {
    if (!elemenTeksAktif) return;
    const key = elemenTeksAktif.getAttribute('data-editable');
    state.styles[key] = { ...(state.styles[key] || {}), ...patch };
    terapkanSemuaKeDOM();
  }

  function perbaruiKotak(lebarPct, ruangPx) {
    if (!elemenKotakAktif) return;
    const key = elemenKotakAktif.getAttribute('data-editable');
    const prev = state.boxes[key] || {};
    const nextWidth = typeof lebarPct === 'number' ? `${lebarPct}%` : (prev.width || '100%');
    const nextPadding = typeof ruangPx === 'number' ? `${ruangPx}px` : (prev.padding || '20px');

    state.boxes[key] = { width: nextWidth, padding: nextPadding };
    terapkanSemuaKeDOM();

    const sliderLebar = document.getElementById('slider-lebar-kotak');
    const labelLebar = document.getElementById('label-lebar-kotak');
    const sliderRuang = document.getElementById('slider-ruang-kotak');
    const labelRuang = document.getElementById('label-ruang-kotak');

    const wNum = parseInt(nextWidth, 10) || 100;
    const pNum = parseInt(nextPadding, 10) || 20;
    if (sliderLebar) sliderLebar.value = wNum;
    if (labelLebar) labelLebar.textContent = `${wNum}%`;
    if (sliderRuang) sliderRuang.value = pNum;
    if (labelRuang) labelRuang.textContent = `${pNum}px`;
  }

  function simpanSemuaPerubahan(tampilkanPesan = true) {
    const inputTgl = document.getElementById('input-tanggal-target');
    const inputM1 = document.getElementById('input-maps-1');
    const inputM2 = document.getElementById('input-maps-2');
    const inputM3 = document.getElementById('input-maps-3');
    const inputMusikUrl = document.getElementById('input-url-musik');

    if (inputTgl) state.meta.tanggalTarget = inputTgl.value;
    if (inputM1) state.meta.maps1 = inputM1.value.trim();
    if (inputM2) state.meta.maps2 = inputM2.value.trim();
    if (inputM3) state.meta.maps3 = inputM3.value.trim();
    if (inputMusikUrl && inputMusikUrl.value.trim()) {
      state.music.src = inputMusikUrl.value.trim();
    }

    terapkanSemuaKeDOM();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

    if (tampilkanPesan) {
      const statusEl = document.getElementById('status-simpan');
      if (statusEl) {
        statusEl.textContent = 'Perubahan berhasil disimpan!';
        setTimeout(() => {
          statusEl.textContent = '';
        }, 3000);
      }
    }
  }
  
  function keluarModeEdit(bersihkanParameterUrl = true) {
    try {
      sessionStorage.removeItem(SESSION_KEY_EDITOR);
    } catch (_) {}

    bolehEdit = false;

    if (elemenTeksAktif) {
      elemenTeksAktif.classList.remove('sedang-diedit');
      elemenTeksAktif = null;
    }

    if (elemenKotakAktif) {
      elemenKotakAktif.classList.remove('sedang-diedit');
      elemenKotakAktif = null;
    }

    const modal = document.getElementById('modal-pengaturan');
    if (modal) {
      modal.classList.remove('terbuka');
    }

    const btnBuka = document.getElementById('btn-buka-pengaturan');
    if (btnBuka) {
      btnBuka.style.display = 'none';
      btnBuka.setAttribute('aria-hidden', 'true');
    }

    if (bersihkanParameterUrl && window.history && typeof window.history.replaceState === 'function') {
      try {
        const urlObj = new URL(window.location.href);
        if (urlObj.searchParams.has('edit')) {
          urlObj.searchParams.delete('edit');
          const queryBaru = urlObj.searchParams.toString();
          const urlBersih = urlObj.pathname + (queryBaru ? `?${queryBaru}` : '') + urlObj.hash;
          window.history.replaceState({}, document.title, urlBersih);
        }
      } catch (_) {}
    }
  }

  function bacaFileKeDataURL(file, callback) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => callback(e.target.result);
    reader.readAsDataURL(file);
  }

  function pasangEventListener() {
    const modal = document.getElementById('modal-pengaturan');
    const btnBuka = document.getElementById('btn-buka-pengaturan');
    const btnTutup = document.getElementById('btn-tutup-pengaturan');

    if (btnBuka) {
      btnBuka.style.display = bolehEdit ? '' : 'none';
      btnBuka.setAttribute('aria-hidden', bolehEdit ? 'false' : 'true');
    }

    if (!bolehEdit && modal) {
      modal.classList.remove('terbuka');
    }

    if (btnBuka && modal) {
      btnBuka.addEventListener('click', () => {
        if (!bolehEdit) return;
        sinkronkanFormPengaturan();
        modal.classList.add('terbuka');
      });
    }

    if (btnTutup && modal) {
      btnTutup.addEventListener('click', () => modal.classList.remove('terbuka'));
    }

    document.getElementById('btn-keluar-mode-edit')?.addEventListener('click', () => {
      keluarModeEdit(true);
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-tab');
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('aktif'));
        document.querySelectorAll('.tab-konten').forEach((k) => k.classList.remove('aktif'));
        btn.classList.add('aktif');
        const konten = document.getElementById(targetId);
        if (konten) konten.classList.add('aktif');
      });
    });

    document.addEventListener('click', (e) => {
      if (!bolehEdit) return;
      if (e.target.closest('#modal-pengaturan') || e.target.closest('.kontrol-pojok')) return;
      const boxTarget = e.target.closest('[data-box="true"]');
      if (boxTarget && modal && modal.classList.contains('terbuka')) {
        pilihKotakByKey(boxTarget.getAttribute('data-editable'));
      }
      const teksTarget = e.target.closest('[data-editable]:not([data-box="true"])');
      if (teksTarget && modal && modal.classList.contains('terbuka')) {
        pilihTeksByKey(teksTarget.getAttribute('data-editable'));
      }
    });

    const selectTeks = document.getElementById('pilih-teks-target');
    if (selectTeks) {
      selectTeks.addEventListener('change', () => pilihTeksByKey(selectTeks.value));
    }

    const inputIsi = document.getElementById('input-isi-teks');
    if (inputIsi) {
      inputIsi.addEventListener('input', () => {
        if (!elemenTeksAktif) return;
        const key = elemenTeksAktif.getAttribute('data-editable');
        state.texts[key] = inputIsi.value;
        elemenTeksAktif.textContent = inputIsi.value;
      });
    }

    const pilihFont = document.getElementById('pilih-jenis-huruf');
    if (pilihFont) {
      pilihFont.addEventListener('change', () => perbaruiGayaTeks({ fontFamily: pilihFont.value }));
    }

    const sliderUkuran = document.getElementById('slider-ukuran-huruf');
    const labelUkuran = document.getElementById('label-ukuran-huruf');
    if (sliderUkuran) {
      sliderUkuran.addEventListener('input', () => {
        const px = `${sliderUkuran.value}px`;
        if (labelUkuran) labelUkuran.textContent = px;
        perbaruiGayaTeks({ fontSize: px });
      });
    }

    const btnBold = document.getElementById('btn-toggle-bold');
    if (btnBold) {
      btnBold.addEventListener('click', () => {
        if (!elemenTeksAktif) return;
        const key = elemenTeksAktif.getAttribute('data-editable');
        const saatIni = state.styles[key]?.fontWeight || getComputedStyle(elemenTeksAktif).fontWeight;
        const nextWeight = parseInt(saatIni, 10) >= 600 || saatIni === 'bold' ? '400' : '700';
        perbaruiGayaTeks({ fontWeight: nextWeight });
      });
    }

    const btnItalic = document.getElementById('btn-toggle-italic');
    if (btnItalic) {
      btnItalic.addEventListener('click', () => {
        if (!elemenTeksAktif) return;
        const key = elemenTeksAktif.getAttribute('data-editable');
        const saatIni = state.styles[key]?.fontStyle || getComputedStyle(elemenTeksAktif).fontStyle;
        const nextStyle = saatIni === 'italic' ? 'normal' : 'italic';
        perbaruiGayaTeks({ fontStyle: nextStyle });
      });
    }

    const setAlign = (align) => perbaruiGayaTeks({ textAlign: align });
    document.getElementById('btn-align-left')?.addEventListener('click', () => setAlign('left'));
    document.getElementById('btn-align-center')?.addEventListener('click', () => setAlign('center'));
    document.getElementById('btn-align-right')?.addEventListener('click', () => setAlign('right'));

    const selectKotak = document.getElementById('pilih-kotak-target');
    if (selectKotak) {
      selectKotak.addEventListener('change', () => pilihKotakByKey(selectKotak.value));
    }

    const sliderLebar = document.getElementById('slider-lebar-kotak');
    const sliderRuang = document.getElementById('slider-ruang-kotak');

    if (sliderLebar) {
      sliderLebar.addEventListener('input', () => perbaruiKotak(parseInt(sliderLebar.value, 10), undefined));
    }
    if (sliderRuang) {
      sliderRuang.addEventListener('input', () => perbaruiKotak(undefined, parseInt(sliderRuang.value, 10)));
    }

    document.getElementById('btn-lebar-kurang')?.addEventListener('click', () => {
      const cur = parseInt(document.getElementById('slider-lebar-kotak')?.value || '100', 10);
      perbaruiKotak(Math.max(40, cur - 5), undefined);
    });
    document.getElementById('btn-lebar-tambah')?.addEventListener('click', () => {
      const cur = parseInt(document.getElementById('slider-lebar-kotak')?.value || '100', 10);
      perbaruiKotak(Math.min(100, cur + 5), undefined);
    });
    document.getElementById('btn-ruang-kurang')?.addEventListener('click', () => {
      const cur = parseInt(document.getElementById('slider-ruang-kotak')?.value || '20', 10);
      perbaruiKotak(undefined, Math.max(6, cur - 4));
    });
    document.getElementById('btn-ruang-tambah')?.addEventListener('click', () => {
      const cur = parseInt(document.getElementById('slider-ruang-kotak')?.value || '20', 10);
      perbaruiKotak(undefined, Math.min(56, cur + 4));
    });

    document.getElementById('upload-foto-pria')?.addEventListener('change', (e) => {
      bacaFileKeDataURL(e.target.files[0], (url) => {
        state.photos.pria = url;
        terapkanSemuaKeDOM();
      });
    });

    document.getElementById('upload-foto-wanita')?.addEventListener('change', (e) => {
      bacaFileKeDataURL(e.target.files[0], (url) => {
        state.photos.wanita = url;
        terapkanSemuaKeDOM();
      });
    });

    document.getElementById('upload-galeri-multi')?.addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      Promise.all(
        files.map(
          (f, idx) =>
            new Promise((resolve) => {
              bacaFileKeDataURL(f, (url) => {
                resolve({
                  src: url,
                  alt: f.name ? f.name.replace(/\.[^/.]+$/, '') : `Galeri ${idx + 1}`
                });
              });
            })
        )
      ).then((itemsGaleri) => {
        state.photos.galeri = itemsGaleri;
        terapkanSemuaKeDOM();
      });
    });

    document.getElementById('btn-modal-putar-musik')?.addEventListener('click', () => {
      if (typeof window.toggleMusikUndangan === 'function') window.toggleMusikUndangan();
    });

    const sliderVol = document.getElementById('slider-volume-musik');
    const labelVol = document.getElementById('label-volume-musik');
    if (sliderVol) {
      sliderVol.addEventListener('input', () => {
        const pct = parseInt(sliderVol.value, 10);
        if (labelVol) labelVol.textContent = `${pct}%`;
        state.music.volume = pct / 100;
        const audio = document.getElementById('audio-latar');
        if (audio) audio.volume = state.music.volume;
      });
    }

    document.getElementById('upload-file-audio')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const objectUrl = URL.createObjectURL(file);
      state.music.src = objectUrl;
      const inputMusikUrl = document.getElementById('input-url-musik');
      if (inputMusikUrl) inputMusikUrl.value = `assets/audio/${file.name}`;
      terapkanSemuaKeDOM();
    });

    const inputNamaTamuLink = document.getElementById('input-nama-tamu-link');
    const previewLinkTamu = document.getElementById('preview-link-tamu');
    const buatLinkTamu = () => {
      const nama = (inputNamaTamuLink?.value || '').trim();
      const baseUrl = window.location.origin + window.location.pathname;
      const fullUrl = nama ? `${baseUrl}?to=${encodeURIComponent(nama)}` : baseUrl;
      if (previewLinkTamu) previewLinkTamu.textContent = fullUrl;
      return fullUrl;
    };
    inputNamaTamuLink?.addEventListener('input', buatLinkTamu);
    buatLinkTamu();

    document.getElementById('btn-salin-link-tamu')?.addEventListener('click', () => {
      const url = buatLinkTamu();
      navigator.clipboard?.writeText(url).catch(() => {});
    });

    document.getElementById('btn-simpan-utama')?.addEventListener('click', () => simpanSemuaPerubahan(true));
    document.getElementById('btn-simpan-tab-ekspor')?.addEventListener('click', () => simpanSemuaPerubahan(true));

    document.getElementById('btn-unduh-html')?.addEventListener('click', () => {
      simpanSemuaPerubahan(false);
      const htmlContent = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'index.html';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        a.remove();
      }, 2000);
    });

document.getElementById('btn-reset-semua')?.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      window.location.reload();
    });
  }

  function inisialisasiEditor() {
    if (sudahDiinisialisasi) return;
    if (!document.getElementById('sampul-undangan') && !document.getElementById('isi-undangan')) return;
    sudahDiinisialisasi = true;
    autoRegisterAllText();
    muatStateDariStorage();
    terapkanSemuaKeDOM();
    sinkronkanFormPengaturan();
    pasangEventListener();
  }

  document.addEventListener('undangan:siap', inisialisasiEditor, { once: true });
  document.addEventListener('DOMContentLoaded', inisialisasiEditor, { once: true });

  window.simpanSemuaPerubahan = simpanSemuaPerubahan;
  window.keluarModeEdit = keluarModeEdit;
})();
