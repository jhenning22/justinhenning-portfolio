// Photography section: phone menu, and photos open in the shared pop-up viewer.
(() => {
    /* ---------- Phone menu ---------- */
    const menuBtn = document.querySelector('.photo-menu-btn');
    const menuOpen = () => document.body.classList.contains('menu-open');
    const setMenu = (open) => {
        document.body.classList.toggle('menu-open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        document.documentElement.style.overflow = open ? 'hidden' : '';
    };
    menuBtn.addEventListener('click', () => setMenu(!menuOpen()));
    document.querySelectorAll('.photo-nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

    /* ---------- Viewer ---------- */
    const modal = document.getElementById('playerModal');
    if (!modal || !window.GalleryViewer) return;
    const viewer = window.GalleryViewer(modal);
    const { title } = JSON.parse(document.getElementById('photoData').textContent);
    const photos = [...document.querySelectorAll('.photo-grid .photo')];
    const images = photos.map((b) => b.dataset.full);
    const closeBtn = modal.querySelector('.player-close');
    modal.setAttribute('aria-label', 'Photo viewer');
    let lastFocus = null;
    let pushed = false;

    const open = (start) => {
        lastFocus = document.activeElement;
        modal.querySelector('.player-name').textContent = title;
        modal.querySelector('.player-sub').textContent = `/ ${images.length} Photographs`;
        modal.querySelector('.player-meta').textContent = 'Justin Henning';
        modal.querySelector('.player-laurels').replaceChildren();
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.documentElement.classList.add('player-open');
        viewer.open(images, { title, start, fill: true });
        history.pushState({ photo: start }, '');
        pushed = true;
        closeBtn.focus({ preventScroll: true, focusVisible: false });
    };

    const teardown = () => {
        viewer.close();
        modal.querySelector('.player-frame').replaceChildren();
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('player-open');
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };
    const close = () => {
        if (!modal.classList.contains('is-open')) return;
        teardown();
        if (pushed) { pushed = false; history.back(); }
    };

    photos.forEach((b, i) => b.addEventListener('click', () => open(i)));
    closeBtn.addEventListener('click', close);
    window.addEventListener('popstate', () => {
        if (modal.classList.contains('is-open')) { pushed = false; teardown(); }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (modal.classList.contains('is-open')) { e.preventDefault(); close(); }
            else if (menuOpen()) setMenu(false);
        }
    });
})();
