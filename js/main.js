/**
 * Shared Interactive Wedding Invitation Engine
 * Supports: Intro Gate, Audio Equalizer, Floating Petals & Flower Shower,
 * Scratch-to-Reveal, Live Countdown, Alternating/Sticky/Timeline Events,
 * Polaroid Carousel + Lightbox, and Scroll Reveal.
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const data = window.weddingData;
  if (!data) return;

  const introOverlay = document.getElementById('intro-overlay');
  const sealButton = document.getElementById('seal-button');
  const cardContainer = document.getElementById('card-container');
  const musicToggle = document.getElementById('music-toggle');
  const weddingAudio = document.getElementById('wedding-audio');
  const petalsCanvas = document.getElementById('petals-canvas');
  const eventsList = document.getElementById('events-list');

  let isOpened = false;
  let userPaused = false;

  function updateMusicUI(playing) {
    if (!musicToggle) return;
    musicToggle.classList.toggle('is-playing', playing);
    musicToggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
  }

  if (musicToggle && weddingAudio) {
    musicToggle.addEventListener('click', () => {
      if (weddingAudio.paused) {
        userPaused = false;
        weddingAudio.play().then(() => updateMusicUI(true)).catch(() => updateMusicUI(false));
      } else {
        userPaused = true;
        weddingAudio.pause();
        updateMusicUI(false);
      }
    });
  }

  function openInvitation() {
    if (isOpened) return;
    isOpened = true;

    if (weddingAudio && !userPaused) {
      weddingAudio.play().then(() => updateMusicUI(true)).catch(() => updateMusicUI(false));
    }

    if (introOverlay) introOverlay.classList.add('is-opening');

    setTimeout(() => {
      document.body.classList.add('invitation-opened');
      if (cardContainer) cardContainer.classList.add('is-revealed');
      if (musicToggle) musicToggle.classList.add('is-visible');
      initScratchCard();
      refreshScrollObserver();
    }, 450);

    setTimeout(() => {
      if (introOverlay) {
        introOverlay.classList.add('opened');
        introOverlay.setAttribute('aria-hidden', 'true');
      }
    }, 900);

    setTimeout(() => {
      if (introOverlay) introOverlay.style.display = 'none';
    }, 1500);
  }

  if (sealButton) {
    sealButton.addEventListener('click', (e) => {
      e.stopPropagation();
      openInvitation();
    });
  }
  if (introOverlay) {
    introOverlay.addEventListener('click', openInvitation);
  }

  /* Floating Petals */
  const petalColors = (data.theme && data.theme.petalColors) || ['#E57A96', '#FFFFFF', '#E8CFA0', '#F4A2B8'];
  const particles = [];

  function spawnPetal(burst = false) {
    if (!petalsCanvas) return null;
    const w = petalsCanvas.width;
    const h = petalsCanvas.height;
    return {
      x: burst ? w * (0.2 + Math.random() * 0.6) : Math.random() * w,
      y: burst ? -10 - Math.random() * 80 : Math.random() * h,
      size: 4.5 + Math.random() * 5.5,
      vx: (Math.random() - 0.5) * (burst ? 3.0 : 0.8),
      vy: (burst ? 2.4 : 0.85) + Math.random() * (burst ? 2.2 : 0.9),
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.05,
      color: petalColors[Math.floor(Math.random() * petalColors.length)],
      alpha: 0.5 + Math.random() * 0.4,
      burst
    };
  }

  function initPetals() {
    if (!petalsCanvas) return;
    const ctx = petalsCanvas.getContext('2d');
    const resize = () => {
      petalsCanvas.width = window.innerWidth;
      petalsCanvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 20; i++) {
      const p = spawnPetal(false);
      if (p) particles.push(p);
    }

    function frame() {
      ctx.clearRect(0, 0, petalsCanvas.width, petalsCanvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx + Math.sin(p.y * 0.015) * 0.3;
        p.y += p.vy;
        p.rot += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (p.y > petalsCanvas.height + 30) {
          if (p.burst) particles.splice(i, 1);
          else {
            p.y = -15;
            p.x = Math.random() * petalsCanvas.width;
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  initPetals();

  /* Scratch-to-Reveal */
  let scratchInitialized = false;
  function initScratchCard() {
    if (scratchInitialized) return;
    const canvas = document.getElementById('scratch-canvas');
    const fallbackBtn = document.getElementById('scratch-fallback-btn');
    if (!canvas) return;
    scratchInitialized = true;

    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width || 280;
    canvas.height = rect.height || 175;

    const foil = (data.theme && data.theme.scratchFoil) || ['#E8CFA0', '#C89B3C', '#F5E4BE'];
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, foil[0]);
    grad.addColorStop(0.5, foil[1]);
    grad.addColorStop(1, foil[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#2B1B1E';
    ctx.font = '600 12px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ SCRATCH TO REVEAL THE DATE ✦', canvas.width / 2, canvas.height / 2 + 4);

    let drawing = false;
    let cleared = false;

    function clearCard() {
      if (cleared) return;
      cleared = true;
      canvas.classList.add('is-cleared');
      if (fallbackBtn) fallbackBtn.style.display = 'none';
      const revealedEl = document.getElementById('scratch-revealed-content');
      if (revealedEl) revealedEl.classList.add('is-revealed');
      for (let i = 0; i < 36; i++) {
        const p = spawnPetal(true);
        if (p) particles.push(p);
      }
    }

    function scratchAt(clientX, clientY) {
      if (cleared) return;
      const b = canvas.getBoundingClientRect();
      const x = ((clientX - b.left) / b.width) * canvas.width;
      const y = ((clientY - b.top) / b.height) * canvas.height;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();

      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let transparent = 0;
      for (let i = 3; i < pixels.length; i += 16) {
        if (pixels[i] === 0) transparent++;
      }
      if (transparent / (pixels.length / 16) > 0.4) clearCard();
    }

    canvas.addEventListener('pointerdown', (e) => { drawing = true; scratchAt(e.clientX, e.clientY); });
    window.addEventListener('pointermove', (e) => { if (drawing) scratchAt(e.clientX, e.clientY); });
    window.addEventListener('pointerup', () => { drawing = false; });
    if (fallbackBtn) fallbackBtn.addEventListener('click', clearCard);
  }

  /* Live Countdown */
  function updateCountdown() {
    const diff = Math.max(0, new Date(data.weddingDate).getTime() - Date.now());
    const pad = (n) => String(n).padStart(2, '0');
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('days', pad(Math.floor(diff / 86400000)));
    set('hours', pad(Math.floor((diff / 3600000) % 24)));
    set('minutes', pad(Math.floor((diff / 60000) % 60)));
    set('seconds', pad(Math.floor((diff / 1000) % 60)));
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* .ics Calendar Helper */
  function downloadICS(ev) {
    const fmt = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT',
      `DTSTART:${fmt(ev.startISO)}`, `DTEND:${fmt(ev.endISO)}`,
      `SUMMARY:${ev.title} — Gaurav & Dnyaneshwari`,
      `LOCATION:${ev.venue}, ${ev.address}`,
      `DESCRIPTION:Dress Code: ${ev.dressCode}`,
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ev.id}-gaurav-dnyaneshwari.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* Render Events (Theme-aware: all-arch, sticky maroon deck, or udaipur timeline) */
  if (eventsList && Array.isArray(data.events)) {
    const mode = data.eventsLayout || 'all-arch';
    const archSrc = (data.theme && data.theme.archImg) || 'assets/image-fh6gcc.jpg';

    if (mode === 'sticky-maroon') {
      const toranSvg = `<svg class="toran-svg" viewBox="0 0 240 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2 H240 M0 12 L10 2 L20 12 L30 2 L40 12 L50 2 L60 12 L70 2 L80 12 L90 2 L100 12 L110 2 L120 12 L130 2 L140 12 L150 2 L160 12 L170 2 L180 12 L190 2 L200 12 L210 2 L220 12 L230 2 L240 12" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>`;
      eventsList.innerHTML = data.events.map((ev, idx) => `
        <article class="maroon-deck-card" style="top: ${34 + idx * 14}px;">
          <div class="maroon-inner-frame">
            ${toranSvg}
            <h3 class="maroon-script-title">${ev.title}</h3>
            <p class="maroon-date">${ev.dayDate}</p>
            <p class="maroon-time">${ev.time}</p>
            <p class="maroon-venue">${ev.venue}</p>
            <p class="maroon-addr">${ev.address}</p>
            <p class="maroon-dress">Dress: ${ev.dressCode}</p>
            <div class="maroon-actions">
              <a href="${ev.mapUrl}" target="_blank" rel="noopener noreferrer" class="maroon-btn-gold">📍 DIRECTIONS</a>
              <button type="button" class="maroon-btn-outline btn-calendar" data-event-idx="${idx}">📅 SAVE DATE</button>
            </div>
            ${toranSvg}
          </div>
        </article>
      `).join('');
    } else if (mode === 'udaipur-timeline') {
      const icons = ['assets/garba-diya.png', 'assets/mandap-stage.png', 'assets/garba-diya.png', 'assets/mandap-stage.png'];
      eventsList.innerHTML = data.events.map((ev, idx) => `
        <div class="timeline-row ${idx % 2 === 1 ? 'reverse' : ''} reveal-on-scroll fade-up">
          <div class="timeline-art-col">
            <img src="${icons[idx % icons.length]}" alt="" class="timeline-art-img">
          </div>
          <div class="timeline-spine-dot" aria-hidden="true">❖</div>
          <div class="timeline-text-col">
            <h3 class="timeline-script-title">${ev.title}</h3>
            <p class="timeline-date">${ev.dayDate}</p>
            <p class="timeline-time">${ev.time}</p>
            <p class="timeline-venue">${ev.venue}</p>
            <p class="timeline-dress">Dress: ${ev.dressCode}</p>
            <div class="timeline-links">
              <a href="${ev.mapUrl}" target="_blank" rel="noopener noreferrer" class="timeline-link">📍 Directions</a>
              <button type="button" class="timeline-link btn-calendar" data-event-idx="${idx}">📅 Save date</button>
            </div>
          </div>
        </div>
      `).join('');
    } else {
      eventsList.innerHTML = data.events.map((ev, idx) => {
        const dayNum = ev.id === 'marriage' ? '20' : '19';
        const dayLabel = ev.id === 'marriage' ? 'SATURDAY' : 'FRIDAY';
        return `
          <div class="event-wrapper reveal-on-scroll fade-up">
            <article class="event-card-arch">
              <img src="${archSrc}" alt="" class="event-arch-bg" aria-hidden="true">
              <div class="event-card-inner">
                <h3 class="event-script-title">${ev.title}</h3>
                <p class="event-tagline">${ev.tagline || 'With joy and blessings'}</p>
                <div class="arch-mini-divider" aria-hidden="true"><span></span>✦<span></span></div>
                <p class="event-day-label">${dayLabel}</p>
                <p class="event-day-num">${dayNum}</p>
                <p class="event-month-time">FEBRUARY 2027 · ${ev.time.replace(' ONWARDS', '')}</p>
                <p class="event-venue-name">${ev.venue}</p>
                <p class="event-venue-addr">${ev.address}</p>
                <p class="event-dress">Dress: ${ev.dressCode}</p>
              </div>
            </article>
            <div class="event-pills">
              <a href="${ev.mapUrl}" target="_blank" rel="noopener noreferrer" class="pill-btn pill-btn-dark">📍 Directions</a>
              <button type="button" class="pill-btn pill-btn-outline btn-calendar" data-event-idx="${idx}">📅 Save date</button>
            </div>
          </div>
        `;
      }).join('');
    }

    eventsList.querySelectorAll('.btn-calendar').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-event-idx'));
        if (data.events[idx]) downloadICS(data.events[idx]);
      });
    });
  }

  /* Polaroid Couple Photo Gallery ("BIG DAY") with Prev/Next, Dots & Touch Swipe */
  function initPolaroidGallery() {
    const polaroidCarousel = document.getElementById('polaroid-carousel');
    if (!polaroidCarousel) return;

    const polaroidTrack = document.getElementById('polaroid-track') || polaroidCarousel.querySelector('.polaroid-track');
    const galleryDots = document.getElementById('gallery-dots');
    if (!polaroidTrack) return;

    const photos = data.photoGallery && Array.isArray(data.photoGallery.photos) ? data.photoGallery.photos : [];
    if (photos.length > 0) {
      polaroidTrack.innerHTML = photos.map((p, idx) => `
        <div class="polaroid-item ${idx === 0 ? 'active' : ''}" data-index="${idx}">
          <div class="polaroid-frame ${idx % 2 === 0 ? 'tilt-left' : 'tilt-right'}">
            <div class="polaroid-photo-box">
              <img src="${p.src}" alt="${p.alt || p.caption || 'Couple portrait'}" class="polaroid-img" loading="lazy" decoding="async">
            </div>
            ${p.caption ? `<p class="polaroid-caption">${p.caption}</p>` : ''}
          </div>
        </div>
      `).join('');

      if (galleryDots) {
        galleryDots.innerHTML = photos.map((_, idx) => `
          <button type="button" class="gallery-dot ${idx === 0 ? 'active' : ''}" data-slide="${idx}" aria-label="View photo ${idx + 1}"></button>
        `).join('');
      }
    }

    const items = polaroidTrack.querySelectorAll('.polaroid-item');
    const dots = galleryDots ? galleryDots.querySelectorAll('.gallery-dot') : [];
    if (!items.length) return;

    let currentIndex = 0;

    function goToSlide(index) {
      if (index < 0) index = items.length - 1;
      if (index >= items.length) index = 0;
      currentIndex = index;

      polaroidTrack.style.transform = `translateX(-${currentIndex * 100}%)`;

      items.forEach((item, idx) => {
        item.classList.toggle('active', idx === currentIndex);
      });
      dots.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === currentIndex);
      });
    }

    const prevBtn = document.getElementById('gallery-prev-btn');
    const nextBtn = document.getElementById('gallery-next-btn');

    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        goToSlide(currentIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        goToSlide(currentIndex + 1);
      });
    }

    dots.forEach((dot, idx) => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        goToSlide(idx);
      });
    });

    items.forEach((item) => {
      item.addEventListener('click', (e) => {
        const rect = item.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        if (clickX < rect.width * 0.4) {
          goToSlide(currentIndex - 1);
        } else {
          goToSlide(currentIndex + 1);
        }
      });
    });

    let touchStartX = 0;
    let touchStartY = 0;
    let isSwiping = false;

    polaroidCarousel.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        isSwiping = true;
      }
    }, { passive: true });

    polaroidCarousel.addEventListener('touchend', (e) => {
      if (!isSwiping || !e.changedTouches.length) return;
      isSwiping = false;
      const diffX = touchStartX - e.changedTouches[0].clientX;
      const diffY = touchStartY - e.changedTouches[0].clientY;
      if (Math.abs(diffX) > 30 && Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX > 0) goToSlide(currentIndex + 1);
        else goToSlide(currentIndex - 1);
      }
    }, { passive: true });

    let mouseStartX = 0;
    let isMouseDown = false;

    polaroidCarousel.addEventListener('mousedown', (e) => {
      mouseStartX = e.clientX;
      isMouseDown = true;
    });

    window.addEventListener('mouseup', (e) => {
      if (!isMouseDown) return;
      isMouseDown = false;
      const diffX = mouseStartX - e.clientX;
      if (Math.abs(diffX) > 40) {
        if (diffX > 0) goToSlide(currentIndex + 1);
        else goToSlide(currentIndex - 1);
      }
    });

    goToSlide(0);
  }
  initPolaroidGallery();

  /* Polaroid Strip + Lightbox (if present) */
  const polaroidCards = document.querySelectorAll('.moment-card');
  const lightbox = document.getElementById('photo-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  if (polaroidCards.length > 0 && lightbox && lightboxImg) {
    polaroidCards.forEach((card) => {
      card.addEventListener('click', () => {
        const img = card.querySelector('img');
        if (img) {
          lightboxImg.src = img.src;
          lightbox.classList.add('is-open');
        }
      });
    });
    lightbox.addEventListener('click', () => lightbox.classList.remove('is-open'));
  }

  /* Blessings */
  const blessBtn = document.getElementById('bless-couple-btn');
  const blessCountEl = document.getElementById('blessing-count');
  const blessToast = document.getElementById('blessing-toast');
  let blessCount = 108;
  if (blessBtn) {
    blessBtn.addEventListener('click', () => {
      blessCount += 1;
      if (blessCountEl) blessCountEl.textContent = String(blessCount);
      if (blessToast) blessToast.classList.add('is-visible');
      for (let i = 0; i < 40; i++) {
        const p = spawnPetal(true);
        if (p) particles.push(p);
      }
    });
  }

  /* Scroll Reveal */
  let observer = null;
  function refreshScrollObserver() {
    const targets = document.querySelectorAll('.reveal-on-scroll');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('is-visible');
        });
      }, { threshold: 0.1 });
    }
    targets.forEach((el) => observer.observe(el));
  }
  refreshScrollObserver();

  /* Scroll-linked Corner Assets Descent & Spin Medallion */
  const cornerLeft = document.querySelector('.corner-scroll-left');
  const cornerRight = document.querySelector('.corner-scroll-right');
  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const sy = window.scrollY || 0;
      const offset = Math.min(sy * 0.12, 72);
      if (cornerLeft) cornerLeft.style.transform = `translateY(${offset}px)`;
      if (cornerRight) cornerRight.style.transform = `translateY(${offset}px)`;
      scrollTicking = false;
    });
  }, { passive: true });

  const spinWheel = document.getElementById('spin-medallion-wheel');
  const spinBadge = document.getElementById('spin-date-badge');
  const spinFallback = document.getElementById('spin-fallback-btn');
  if (spinWheel && spinBadge) {
    let spun = false;
    const triggerSpin = () => {
      if (spun) return;
      spun = true;
      spinWheel.classList.add('is-spinning');
      setTimeout(() => {
        spinWheel.classList.add('is-hidden');
        spinBadge.classList.add('is-revealed');
        if (spinFallback) spinFallback.style.display = 'none';
        for (let i = 0; i < 42; i++) {
          const p = spawnPetal(true);
          if (p) particles.push(p);
        }
      }, 950);
    };
    spinWheel.addEventListener('click', triggerSpin);
    if (spinFallback) spinFallback.addEventListener('click', triggerSpin);
  }
});
