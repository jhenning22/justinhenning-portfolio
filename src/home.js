// Homepage: full-frame "Selected Works" hero + pop-up Vimeo player
(() => {
    const dataEl = document.getElementById('playerData');
    const DATA = dataEl ? JSON.parse(dataEl.textContent) : {};
    // Clips are short, silent loops, so they play even with the OS 'Reduce Motion' setting on.

    const creditFor = (slug) => {
        const d = DATA[slug];
        return d ? [d.director, d.year].filter(Boolean).join(' / ') : '';
    };

    /* ---------- Hero ---------- */
    const hero = document.getElementById('homeHero');
    const heroApi = { pause() {}, resume() {} };

    if (hero) {
        const layers = [...hero.querySelectorAll('.hero-layer')];
        const links = [...hero.querySelectorAll('.hero-list a')];
        const list = hero.querySelector('.hero-list');
        const credit = hero.querySelector('.hero-credit');
        const ADVANCE_MS = 6000;
        let idx = 0;
        let timer = null;
        let hovering = false;
        let heroVisible = true;
        let suspended = false; // player open

        const playLayer = (layer) => {
            const v = layer.querySelector('video');
            if (!v) return;
            if (!v.getAttribute('src')) {
                v.src = v.dataset.src;
                v.addEventListener('playing', () => layer.classList.add('video-ready'), { once: true });
            }
            try { v.currentTime = 0; } catch (e) {}
            v.muted = true;
            // iOS can refuse play() while the layer is still fading in: retry a few times.
            const attempt = (n) => {
                v.play().catch(() => {
                    if (n < 4) setTimeout(() => {
                        if (layer.classList.contains('is-active') && heroVisible && !suspended) attempt(n + 1);
                    }, 700);
                });
            };
            attempt(0);
        };

        const setActive = (i) => {
            idx = i;
            layers.forEach((layer, j) => {
                const v = layer.querySelector('video');
                if (j === i) {
                    const img = layer.querySelector('img');
                    if (img && !img.getAttribute('src') && img.dataset.src) img.src = img.dataset.src;
                    layer.classList.add('is-active');
                    if (heroVisible && !suspended) playLayer(layer);
                } else {
                    layer.classList.remove('is-active');
                    if (v) setTimeout(() => { if (!layer.classList.contains('is-active')) v.pause(); }, 750);
                }
            });
            links.forEach((a, j) => a.classList.toggle('is-active', j === i));
            if (credit) credit.textContent = creditFor(links[i] && links[i].dataset.slug);
        };

        const stop = () => { clearInterval(timer); timer = null; };
        const start = () => {
            stop();
            if (hovering || !heroVisible || suspended || document.hidden) return;
            timer = setInterval(() => setActive((idx + 1) % layers.length), ADVANCE_MS);
        };

        // Hover-to-preview only where a real pointer can hover. On phones a tap
        // fires mouseenter with no mouseleave, which would stop auto-advance for good.
        const canHover = window.matchMedia('(hover: hover)').matches;
        if (canHover) {
            links.forEach((a, j) => {
                const activate = () => { hovering = true; stop(); if (j !== idx) setActive(j); };
                a.addEventListener('mouseenter', activate);
                a.addEventListener('focus', activate);
                a.addEventListener('blur', () => { hovering = false; start(); });
            });
            if (list) list.addEventListener('mouseleave', () => { hovering = false; start(); });
        }

        // Remaining stills load after the page is done.
        window.addEventListener('load', () => {
            layers.forEach((layer) => {
                const img = layer.querySelector('img');
                if (img && !img.getAttribute('src') && img.dataset.src) img.src = img.dataset.src;
            });
        });

        // Header colour / side rails: white-over-hero vs. normal grid state
        const headerOffset = 80;
        const updateHeroState = () => {
            const bottom = hero.getBoundingClientRect().bottom;
            document.body.classList.toggle('hero-in-view', bottom > headerOffset);
            const aboutEl = document.getElementById('about');
            if (aboutEl) document.body.classList.toggle('info-in-view', aboutEl.getBoundingClientRect().top < window.innerHeight * 0.5);
            const visible = bottom > 0;
            if (visible !== heroVisible) {
                heroVisible = visible;
                const v = layers[idx].querySelector('video');
                if (visible && !suspended) { playLayer(layers[idx]); start(); }
                else { if (v) v.pause(); stop(); }
            }
        };
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => { ticking = false; updateHeroState(); });
        }, { passive: true });
        window.addEventListener('resize', updateHeroState);
        document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

        const cue = document.getElementById('heroCue');
        const grid = document.getElementById('workFilters') || document.getElementById('projectGrid');
        if (cue && grid) cue.addEventListener('click', () => grid.scrollIntoView({ behavior: 'smooth' }));

        // Arriving with a filter (e.g. /#film from a project page): go straight to the grid.
        const hash = location.hash.replace('#', '');
        if (grid && ['all', 'film', 'commercial', 'automotive'].includes(hash)) {
            requestAnimationFrame(() => grid.scrollIntoView());
        }
        // Header WORK link on the homepage: scroll down to the grid.
        const workLink = document.getElementById('workLink');
        if (workLink && grid) workLink.addEventListener('click', (e) => {
            e.preventDefault();
            grid.scrollIntoView({ behavior: 'smooth' });
        });
        // Filter clicks from the mobile menu should land on the grid too.
        document.querySelectorAll('.mobile-menu-filters [data-filter]').forEach((btn) => {
            // Wait a frame so the menu has closed and the page is scrollable again.
            btn.addEventListener('click', () => grid && setTimeout(() => grid.scrollIntoView({ behavior: 'smooth' }), 30));
        });

        // ABOUT / CONTACT: stay on this page and scroll to the section.
        const closeMobileMenu = () => {
            const menu = document.getElementById('mobileMenu');
            const burger = document.getElementById('hamburgerBtn');
            if (menu && menu.classList.contains('active')) {
                menu.classList.remove('active');
                if (burger) burger.classList.remove('active');
                document.body.classList.remove('menu-open');
                document.body.style.overflow = 'auto';
            }
        };
        document.querySelectorAll('a[href="/#about"], a[href="/#contact"]').forEach((a) => {
            a.addEventListener('click', (e) => {
                const target = document.getElementById(a.getAttribute('href').slice(2));
                if (!target) return;
                e.preventDefault();
                closeMobileMenu();
                target.scrollIntoView({ behavior: 'smooth' });
                history.replaceState(null, '', `#${target.id}`);
            });
        });
        if (['about', 'contact'].includes(hash)) {
            const target = document.getElementById(hash);
            if (target) {
                requestAnimationFrame(() => target.scrollIntoView());
                window.addEventListener('load', () => target.scrollIntoView(), { once: true });
            }
        }

        heroApi.pause = () => {
            suspended = true; stop();
            const v = layers[idx].querySelector('video');
            if (v) v.pause();
        };
        heroApi.resume = () => {
            suspended = false;
            if (!canHover) hovering = false;
            if (heroVisible) { playLayer(layers[idx]); start(); }
        };

        setActive(0);
        updateHeroState();
        start();
    }

    /* ---------- Pop-up player ---------- */
    const modal = document.getElementById('playerModal');
    if (!modal) return;

    const frame = modal.querySelector('.player-frame');
    const hit = modal.querySelector('.player-hit');
    const nameEl = modal.querySelector('.player-name');
    const subEl = modal.querySelector('.player-sub');
    const metaEl = modal.querySelector('.player-meta');
    const laurelsEl = modal.querySelector('.player-laurels');
    const playBtn = modal.querySelector('.player-play');
    const scrub = modal.querySelector('.player-scrub');
    const muteBtn = modal.querySelector('.player-mute');
    const volume = modal.querySelector('.player-volume');
    const timeEl = modal.querySelector('.player-time');
    const fsBtn = modal.querySelector('.player-fs');
    const closeBtn = modal.querySelector('.player-close');

    let sdkPromise = null;
    let player = null;
    let duration = 0;
    let playing = false;
    let seeking = false;
    let historyPushed = false;
    let lastFocus = null;
    let idleTimer = null;
    let session = 0;
    const baseTitle = document.title;

    const loadSDK = () => {
        if (window.Vimeo && window.Vimeo.Player) return Promise.resolve(window.Vimeo);
        if (!sdkPromise) {
            sdkPromise = new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = 'https://player.vimeo.com/api/player.js';
                s.onload = () => resolve(window.Vimeo);
                s.onerror = reject;
                document.head.appendChild(s);
            });
        }
        return sdkPromise;
    };

    const fmt = (sec) => {
        sec = Math.max(0, Math.round(sec || 0));
        const m = Math.floor(sec / 60);
        const s = String(sec % 60).padStart(2, '0');
        return `${m}:${s}`;
    };
    const setRangeFill = (el, frac) => el.style.setProperty('--p', `${Math.max(0, Math.min(1, frac)) * 100}%`);

    const isOpen = () => modal.classList.contains('is-open');

    const showUI = () => {
        modal.classList.remove('ui-hidden');
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => { if (playing && !seeking) modal.classList.add('ui-hidden'); }, 2500);
    };

    const setPlayingState = (p) => {
        playing = p;
        playBtn.textContent = p ? 'Pause' : 'Play';
        if (!p) { clearTimeout(idleTimer); modal.classList.remove('ui-hidden'); } else { showUI(); }
    };

    const setMutedState = (muted, vol) => {
        modal.classList.toggle('is-muted', muted || vol === 0);
        muteBtn.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
        if (typeof vol === 'number') { volume.value = muted ? 0 : vol; setRangeFill(volume, muted ? 0 : vol); }
    };

    // Shared by film and gallery: reveal the pop-up and record it in history.
    const show = (slug, d, push) => {
        lastFocus = document.activeElement;
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.documentElement.classList.add('player-open');
        heroApi.pause();
        document.title = `${d.title} — Justin Henning`;
        if (push) history.pushState({ player: slug }, '', `/work/${slug}/`);
        historyPushed = true;
        closeBtn.focus({ preventScroll: true });
    };

    /* ---------- Gallery mode (stills, until a film is available) ---------- */
    const prevBtn = modal.querySelector('.player-prev');
    const nextBtn = modal.querySelector('.player-next');
    const countEl = modal.querySelector('.player-count');
    const arrowPrev = modal.querySelector('.player-arrow-prev');
    const arrowNext = modal.querySelector('.player-arrow-next');
    let track = null;
    let slideCount = 0;
    let slideIdx = 0;
    const pad = (n) => String(n).padStart(2, '0');

    const updateGalleryUI = () => {
        countEl.textContent = `${pad(slideIdx + 1)} / ${pad(slideCount)}`;
        prevBtn.disabled = arrowPrev.disabled = slideIdx === 0;
        nextBtn.disabled = arrowNext.disabled = slideIdx === slideCount - 1;
    };
    const goTo = (i, smooth = true) => {
        if (!track) return;
        slideIdx = Math.max(0, Math.min(slideCount - 1, i));
        track.scrollTo({ left: slideIdx * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
        updateGalleryUI();
    };

    const openGallery = (images, title) => {
        modal.classList.add('is-gallery');
        track = document.createElement('div');
        track.className = 'player-gallery';
        track.tabIndex = -1;
        images.forEach((src, i) => {
            const fig = document.createElement('figure');
            const img = document.createElement('img');
            img.src = src;
            img.alt = `${title} — still ${i + 1}`;
            img.decoding = 'async';
            img.draggable = false;
            if (i > 1) img.loading = 'lazy';
            if (i === 0) img.addEventListener('load', () => {
                if (img.naturalWidth && img.naturalHeight) modal.style.setProperty('--ar', img.naturalWidth / img.naturalHeight);
            }, { once: true });
            fig.appendChild(img);
            track.appendChild(fig);
        });
        frame.replaceChildren(track);
        slideCount = images.length;
        slideIdx = 0;
        updateGalleryUI();

        // Keep the counter in step with swipes and trackpad scrolling.
        let raf = 0;
        track.addEventListener('scroll', () => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                const i = Math.round(track.scrollLeft / track.clientWidth);
                if (i !== slideIdx) { slideIdx = i; updateGalleryUI(); }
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
            goTo(slideIdx + (e.deltaY > 0 ? 1 : -1));
        }, { passive: false });
    };
    // Re-align after a resize or rotation so the current still stays centred.
    window.addEventListener('resize', () => { if (track) goTo(slideIdx, false); });

    [prevBtn, arrowPrev].forEach((b) => b.addEventListener('click', () => goTo(slideIdx - 1)));
    [nextBtn, arrowNext].forEach((b) => b.addEventListener('click', () => goTo(slideIdx + 1)));

    const open = async (slug, { push = true } = {}) => {
        const d = DATA[slug];
        if (!d) return false;
        const mySession = ++session;

        nameEl.textContent = d.title;
        subEl.textContent = d.subtitle ? `/ ${d.subtitle}` : '';
        metaEl.textContent = [d.director, d.year].filter(Boolean).join(' / ');
        laurelsEl.replaceChildren(...(d.laurels || []).map((src) => {
            const img = document.createElement('img');
            img.src = src;
            img.alt = '';
            img.decoding = 'async';
            return img;
        }));
        modal.style.setProperty('--ar', 16 / 9);

        if (d.gallery) {
            openGallery(d.gallery, d.title);
            show(slug, d, push);
            setPlayingState(false); // keeps the UI on screen
            return true;
        }

        playBtn.textContent = 'Pause';
        timeEl.textContent = '0:00';
        scrub.value = 0; setRangeFill(scrub, 0);
        duration = 0;

        const iframeEl = document.createElement('iframe');
        iframeEl.src = `https://player.vimeo.com/video/${encodeURIComponent(d.vimeoId)}?autoplay=1&controls=0&title=0&byline=0&portrait=0&dnt=1&playsinline=1`;
        iframeEl.allow = 'autoplay; fullscreen; picture-in-picture';
        iframeEl.allowFullscreen = true;
        iframeEl.title = d.title;
        frame.replaceChildren(iframeEl);

        show(slug, d, push);
        setPlayingState(true);

        try {
            const Vimeo = await loadSDK();
            if (mySession !== session || !isOpen()) return true;
            const iframe = frame.querySelector('iframe');
            player = new Vimeo.Player(iframe);
            const p = player;
            p.on('play', () => setPlayingState(true));
            p.on('playing', () => setPlayingState(true));
            p.on('pause', () => setPlayingState(false));
            p.on('ended', () => setPlayingState(false));
            p.on('timeupdate', (e) => {
                duration = e.duration || duration;
                if (!seeking) { scrub.value = Math.round(e.percent * 1000); setRangeFill(scrub, e.percent); }
                timeEl.textContent = fmt(duration - e.seconds);
            });
            p.on('volumechange', (e) => {
                Promise.resolve(p.getMuted ? p.getMuted() : false).then((m) => setMutedState(m, e.volume));
            });
            p.ready().then(() => {
                if (mySession !== session) return;
                Promise.all([p.getVideoWidth(), p.getVideoHeight()])
                    .then(([w, h]) => { if (w && h) modal.style.setProperty('--ar', w / h); })
                    .catch(() => {});
                p.getDuration().then((dur) => { duration = dur; timeEl.textContent = fmt(dur); }).catch(() => {});
                Promise.all([p.getMuted(), p.getVolume()]).then(([m, v]) => setMutedState(m, v)).catch(() => {});
                p.getPaused().then((paused) => setPlayingState(!paused)).catch(() => {});
            }).catch(() => {});
        } catch (err) {
            console.warn('Vimeo player unavailable', err);
        }
        return true;
    };

    const teardown = () => {
        session++;
        clearTimeout(idleTimer);
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        if (player) { player.destroy().catch(() => {}); player = null; }
        frame.replaceChildren();
        track = null;
        modal.classList.remove('is-open', 'ui-hidden', 'is-muted', 'is-gallery');
        modal.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('player-open');
        document.title = baseTitle;
        heroApi.resume();
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };

    const close = () => {
        if (!isOpen()) return;
        teardown();
        if (historyPushed) { historyPushed = false; history.back(); }
    };

    window.addEventListener('popstate', (e) => {
        if (isOpen()) { historyPushed = false; teardown(); return; }
        if (e.state && e.state.player) open(e.state.player, { push: false });
    });

    // Intercept clicks on hero titles and grid cards (plain left-clicks only).
    document.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target.closest('.hero-list a, .project-grid a.project-card');
        if (!a) return;
        const m = a.getAttribute('href').match(/^\/work\/([^/]+)\/?$/);
        if (!m || !DATA[m[1]]) return; // projects with neither a film nor stills keep their own page
        e.preventDefault();
        open(m[1]);
    });

    // Controls
    closeBtn.addEventListener('click', close);
    playBtn.addEventListener('click', () => { if (player) (playing ? player.pause() : player.play()).catch(() => {}); showUI(); });
    hit.addEventListener('click', (e) => {
        if (e.pointerType === 'touch' || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) {
            // On touch, first tap reveals the controls.
            if (modal.classList.contains('ui-hidden')) { showUI(); return; }
        }
        if (player) (playing ? player.pause() : player.play()).catch(() => {});
        showUI();
    });
    scrub.addEventListener('input', () => {
        seeking = true;
        setRangeFill(scrub, scrub.value / 1000);
        if (duration) timeEl.textContent = fmt(duration - (scrub.value / 1000) * duration);
    });
    scrub.addEventListener('change', () => {
        if (player && duration) player.setCurrentTime((scrub.value / 1000) * duration).catch(() => {});
        seeking = false;
        showUI();
    });
    muteBtn.addEventListener('click', () => {
        if (!player) return;
        player.getMuted().then((m) => {
            const next = !m;
            player.setMuted(next).catch(() => {});
            if (!next) {
                player.getVolume().then((v) => { if (v === 0) player.setVolume(1); setMutedState(false, v || 1); });
            } else {
                setMutedState(true, 0);
            }
        }).catch(() => {});
    });
    volume.addEventListener('input', () => {
        const v = parseFloat(volume.value);
        setRangeFill(volume, v);
        if (!player) return;
        player.setVolume(v).catch(() => {});
        player.setMuted(v === 0).catch(() => {});
        modal.classList.toggle('is-muted', v === 0);
    });
    fsBtn.addEventListener('click', () => {
        if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
        if (modal.requestFullscreen) modal.requestFullscreen().catch(() => player && player.requestFullscreen());
        else if (player) player.requestFullscreen().catch(() => {});
    });

    ['mousemove', 'touchstart'].forEach((ev) => modal.addEventListener(ev, () => { if (isOpen()) showUI(); }, { passive: true }));
    document.addEventListener('keydown', (e) => {
        if (!isOpen()) return;
        if (e.key === 'Escape' && !document.fullscreenElement) { e.preventDefault(); close(); }
        else if (track && e.key === 'ArrowLeft') { e.preventDefault(); goTo(slideIdx - 1); }
        else if (track && e.key === 'ArrowRight') { e.preventDefault(); goTo(slideIdx + 1); }
        else if (track) { /* no video controls in gallery mode */ }
        else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); playBtn.click(); }
        showUI();
    });
})();
