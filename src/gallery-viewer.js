// Shared image viewer for the pop-up player (.player-modal).
// Used for Handle With Care's stills (home.js) and the photography collections.
//   const viewer = GalleryViewer(modalEl);
//   viewer.open(images, { title, start, fill });  // fill: photos of mixed shapes use the whole screen
//   viewer.close();
window.GalleryViewer = function (modal) {
    const frame = modal.querySelector('.player-frame');
    const prevBtn = modal.querySelector('.player-prev');
    const nextBtn = modal.querySelector('.player-next');
    const countEl = modal.querySelector('.player-count');
    const arrowPrev = modal.querySelector('.player-arrow-prev');
    const arrowNext = modal.querySelector('.player-arrow-next');
    let track = null;
    let count = 0;
    let idx = 0;
    let settleUntil = 0; // while a button/key-driven slide animates, the counter keeps its target
    const pad = (n) => String(n).padStart(2, '0');

    const updateUI = () => {
        countEl.textContent = `${pad(idx + 1)} / ${pad(count)}`;
        prevBtn.disabled = arrowPrev.disabled = idx === 0;
        nextBtn.disabled = arrowNext.disabled = idx === count - 1;
    };
    const goTo = (i, smooth = true) => {
        if (!track) return;
        idx = Math.max(0, Math.min(count - 1, i));
        settleUntil = smooth ? Date.now() + 700 : 0;
        track.scrollTo({ left: idx * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
        updateUI();
    };

    const open = (images, { title = '', start = 0, fill = false } = {}) => {
        modal.classList.add('is-gallery');
        modal.classList.toggle('is-fill', fill);
        track = document.createElement('div');
        track.className = 'player-gallery';
        track.tabIndex = -1;
        images.forEach((src, i) => {
            const fig = document.createElement('figure');
            const img = document.createElement('img');
            img.src = src;
            img.alt = `${title} — ${i + 1}`;
            img.decoding = 'async';
            img.draggable = false;
            // Load the opening image and its neighbours now, the rest as they come up.
            if (Math.abs(i - start) > 1) img.loading = 'lazy';
            if (!fill && i === start) img.addEventListener('load', () => {
                if (img.naturalWidth && img.naturalHeight) modal.style.setProperty('--ar', img.naturalWidth / img.naturalHeight);
            }, { once: true });
            fig.appendChild(img);
            track.appendChild(fig);
        });
        frame.replaceChildren(track);
        count = images.length;
        idx = Math.max(0, Math.min(count - 1, start));
        updateUI();
        if (idx) requestAnimationFrame(() => goTo(idx, false));

        // Keep the counter in step with swipes and trackpad scrolling.
        let raf = 0;
        track.addEventListener('scroll', () => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                if (Date.now() < settleUntil) return;
                const i = Math.round(track.scrollLeft / track.clientWidth);
                if (i !== idx) { idx = i; updateUI(); }
            });
        }, { passive: true });
        // A mouse wheel (vertical) steps one image at a time.
        let wheelLock = 0;
        track.addEventListener('wheel', (e) => {
            if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // trackpad sideways swipe scrolls natively
            e.preventDefault();
            const now = Date.now();
            if (now < wheelLock) return;
            wheelLock = now + 450;
            goTo(idx + (e.deltaY > 0 ? 1 : -1));
        }, { passive: false });
    };

    const close = () => {
        track = null;
        modal.classList.remove('is-gallery', 'is-fill');
    };

    // Re-align after a resize or rotation so the current image stays centred.
    window.addEventListener('resize', () => { if (track) goTo(idx, false); });
    [prevBtn, arrowPrev].forEach((b) => b.addEventListener('click', () => goTo(idx - 1)));
    [nextBtn, arrowNext].forEach((b) => b.addEventListener('click', () => goTo(idx + 1)));
    document.addEventListener('keydown', (e) => {
        if (!track || !modal.classList.contains('is-open')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(idx - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(idx + 1); }
    });

    return { open, close, isActive: () => !!track };
};
