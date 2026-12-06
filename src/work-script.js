// Work page script - hover video previews
// No modals - uses link navigation to individual project pages

// Mobile Menu Functionality
const hamburgerBtn = document.getElementById('hamburgerBtn');
const mobileMenu = document.getElementById('mobileMenu');

if (hamburgerBtn && mobileMenu) {
    // Toggle mobile menu
    hamburgerBtn.addEventListener('click', () => {
        const isOpening = !mobileMenu.classList.contains('active');
        mobileMenu.classList.toggle('active');
        hamburgerBtn.classList.toggle('active');
        document.body.classList.toggle('menu-open');

        // Prevent body scroll when menu is open
        if (isOpening) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
    });

    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
        if (mobileMenu.classList.contains('active') &&
            !mobileMenu.contains(e.target) &&
            !hamburgerBtn.contains(e.target)) {
            mobileMenu.classList.remove('active');
            hamburgerBtn.classList.remove('active');
            document.body.classList.remove('menu-open');
            document.body.style.overflow = 'auto';
        }
    });
}

// Mobile header hide/show on scroll
let lastScrollTop = 0;
let scrollThreshold = 10;

window.addEventListener('scroll', () => {
    if (window.innerWidth > 768) return;

    const header = document.querySelector('header');
    const currentScroll = window.pageYOffset || document.documentElement.scrollTop;

    if (currentScroll <= 0) {
        header.classList.remove('header-hidden');
        return;
    }

    if (Math.abs(currentScroll - lastScrollTop) < scrollThreshold) {
        return;
    }

    if (currentScroll > lastScrollTop) {
        header.classList.add('header-hidden');
    } else {
        header.classList.remove('header-hidden');
    }

    lastScrollTop = currentScroll;
}, { passive: true });

// Intersection Observer for lazy loading thumbnails
const thumbnailObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const img = entry.target;
            if (img.dataset.src && !img.src) {
                // Load the image
                img.src = img.dataset.src;

                // Load WebP source if available
                const picture = img.parentElement;
                const webpSource = picture.querySelector('source[type="image/webp"]');
                if (webpSource && webpSource.dataset.srcset) {
                    webpSource.srcset = webpSource.dataset.srcset;
                }

                // Add loaded class for fade-in effect
                img.onload = () => {
                    img.classList.add('loaded');
                };

                thumbnailObserver.unobserve(img);
            }
        }
    });
}, {
    rootMargin: '100px' // Load thumbnails 100px before they enter viewport
});

// Intersection Observer for lazy loading videos
const videoObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const video = entry.target;
            const source = video.querySelector('source');
            if (source && !video.src && source.dataset.src) {
                source.src = source.dataset.src;
                video.load();
                videoObserver.unobserve(video);
            }
        }
    });
}, {
    rootMargin: '200px' // Load videos 200px before they enter viewport
});

// Start / stop a card's preview clip (shared by hover and touch autoplay)
function playCard(card) {
    const video = card.querySelector('.project-video');
    if (!video) return;
    const source = video.querySelector('source');
    if (source && !source.getAttribute('src') && source.dataset.src) {
        source.src = source.dataset.src;
        video.load();
    }
    video.muted = true;
    card.dataset.wantPlay = '1';
    video.play().then(() => {
        if (!card.dataset.wantPlay) return;
        video.classList.add('loaded');
        card.classList.add('is-playing');
    }).catch(() => {});
}

function stopCard(card) {
    const video = card.querySelector('.project-video');
    if (!video) return;
    delete card.dataset.wantPlay;
    card.classList.remove('is-playing');
    video.pause();
    try { video.currentTime = 0; } catch (e) {}
    video.classList.remove('loaded');
}

// Hover Video Preview
document.addEventListener('DOMContentLoaded', () => {
    const projectCards = document.querySelectorAll('.project-card');

    projectCards.forEach((card) => {
        // Lazy load thumbnails
        const thumbnail = card.querySelector('.thumbnail-img');
        if (thumbnail) {
            thumbnailObserver.observe(thumbnail);
        }

        // Lazy load and handle video previews
        const video = card.querySelector('.project-video');

        if (video) {
            // Set preload to none for better initial load
            video.preload = 'none';

            // Observe video for lazy loading
            videoObserver.observe(video);

            // Play video on hover, pause and reset when the pointer leaves
            card.addEventListener('mouseenter', () => playCard(card));
            card.addEventListener('mouseleave', () => stopCard(card));
        }
    });

    // Touch devices have no hover: play the preview of the card nearest the
    // middle of the screen (one at a time), stop it when it scrolls away.
    const noHover = window.matchMedia('(hover: none)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (noHover && !reduceMotion && 'IntersectionObserver' in window) {
        const visible = new Set();
        let current = null;
        let ticking = false;

        const pick = () => {
            ticking = false;
            let best = null;
            if (!document.documentElement.classList.contains('player-open') && !document.hidden) {
                const mid = window.innerHeight / 2;
                let bestDist = Infinity;
                visible.forEach((card) => {
                    if (card.style.display === 'none') return;
                    const r = card.getBoundingClientRect();
                    const dist = Math.abs(r.top + r.height / 2 - mid);
                    if (dist < bestDist) { bestDist = dist; best = card; }
                });
            }
            if (best === current) return;
            if (current) stopCard(current);
            current = best;
            if (current) playCard(current);
        };
        const schedule = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(pick);
        };

        const touchObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.intersectionRatio >= 0.6) visible.add(entry.target);
                else visible.delete(entry.target);
            });
            schedule();
        }, { threshold: [0, 0.6] });

        projectCards.forEach((card) => {
            if (card.querySelector('.project-video')) touchObserver.observe(card);
        });
        window.addEventListener('scroll', schedule, { passive: true });
        document.addEventListener('visibilitychange', () => pick());
        // Re-check when the pop-up player opens or closes
        new MutationObserver(() => pick()).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        // Re-check after a filter changes which cards are shown
        window.addEventListener('hashchange', () => setTimeout(pick, 50));
    }

    // Filter functionality
    const filterBtns = document.querySelectorAll('.main-side-nav .side-nav-btn, .home-filters .filter-btn');
    const mobileFilterBtns = document.querySelectorAll('.mobile-menu-filters .mobile-menu-btn[data-filter]');
    const projectGrid = document.querySelector('.project-grid');

    // Function to apply filter
    function applyFilter(filter) {
        // Update active state (filter row, side nav, mobile menu)
        [...filterBtns, ...mobileFilterBtns].forEach(b => {
            if (b.dataset.filter === filter) {
                b.classList.add('active');
            } else {
                b.classList.remove('active');
            }
        });

        // Filter projects
        projectCards.forEach(card => {
            const category = card.dataset.category;
            if (filter === 'all' || category === filter) {
                card.style.display = '';
            } else {
                card.style.display = 'none';
            }
        });
    }

    if (filterBtns.length > 0 && projectGrid) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const filter = btn.dataset.filter;
                applyFilter(filter);
                window.location.hash = filter;
            });
        });

        // Mobile filter button handlers
        mobileFilterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const filter = btn.dataset.filter;

                // Close mobile menu
                const mobileMenu = document.getElementById('mobileMenu');
                const hamburgerBtn = document.getElementById('hamburgerBtn');
                if (mobileMenu) mobileMenu.classList.remove('active');
                if (hamburgerBtn) hamburgerBtn.classList.remove('active');
                document.body.classList.remove('menu-open');
                document.body.style.overflow = 'auto';

                // Apply filter
                applyFilter(filter);
                window.location.hash = filter;
            });
        });

        // Handle initial hash on page load
        const hash = window.location.hash.replace('#', '');
        if (['all', 'film', 'commercial', 'automotive'].includes(hash)) {
            applyFilter(hash);
        }
    }
});
