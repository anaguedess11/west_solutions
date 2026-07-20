// ============ MENU SANDWICH RESPONSIVO ============
const menuToggle = document.getElementById('menuToggle');
const navMenu = document.getElementById('navMenu');

if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isActive = menuToggle.classList.toggle('active');
        navMenu.classList.toggle('active');
        menuToggle.setAttribute('aria-expanded', isActive);
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.header')) {
            menuToggle.classList.remove('active');
            navMenu.classList.remove('active');
            menuToggle.setAttribute('aria-expanded', 'false');
        }
    });

    navMenu.querySelectorAll('.nav-link, .cta-header-button').forEach(link => {
        link.addEventListener('click', () => {
            menuToggle.classList.remove('active');
            navMenu.classList.remove('active');
            menuToggle.setAttribute('aria-expanded', 'false');
        });
    });
}

// ============ CTA "PEDIR ORÇAMENTO" (liga em mobile) ============
function acaoPedirOrcamento(event) {
    if (window.innerWidth <= 768) {
        window.location.href = "tel:+351925196322";
        if (event) event.preventDefault();
    }
    // Em desktop deixa o link seguir normalmente para contacto.html
}

// ============ FORMULÁRIO DE CONTACTO ============
const contactForm = document.getElementById('contactForm');
if (contactForm) {
    contactForm.addEventListener('submit', function (e) {
        e.preventDefault();

        const btn = document.querySelector('.submit-button');
        const textoOriginal = btn.textContent;
        btn.textContent = 'A enviar...';

        const formData = new FormData(contactForm);
        const urlFormspree = "https://formspree.io/f/mzdkprpz";

        fetch(urlFormspree, {
            method: "POST",
            body: formData,
            headers: {
                'Accept': 'application/json'
            }
        })
            .then(response => {
                if (response.ok) {
                    const message = document.createElement('div');
                    message.className = 'success-message';
                    message.innerHTML = `✓ Mensagem enviada com sucesso! Em breve entraremos em contacto.`;
                    contactForm.appendChild(message);

                    contactForm.reset();
                    btn.textContent = textoOriginal;

                    setTimeout(() => message.remove(), 5000);
                } else {
                    alert('Ocorreu um erro no envio. Por favor, tente novamente.');
                    btn.textContent = textoOriginal;
                }
            })
            .catch(() => {
                alert('Erro de ligação. Verifique a sua internet e tente novamente.');
                btn.textContent = textoOriginal;
            });
    });
}

// ============ REVEAL AO FAZER SCROLL (com stagger) ============
const revealEls = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
if (revealEls.length) {
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const delay = entry.target.dataset.delay || 0;
                setTimeout(() => entry.target.classList.add('is-visible'), Number(delay));
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    revealEls.forEach((el, i) => {
        if (!el.dataset.delay) {
            el.dataset.delay = (i % 4) * 90;
        }
        revealObserver.observe(el);
    });
}

// ============ PARALLAX NO FUNDO DO HERO AO FAZER SCROLL ============
const parallaxLayers = document.querySelectorAll('.page-hero-bg');
if (parallaxLayers.length) {
    let ticking = false;

    function updateParallax() {
        const scrollY = window.pageYOffset || document.documentElement.scrollTop;
        parallaxLayers.forEach(layer => {
            const speed = 0.28;
            layer.style.transform = `translateY(${scrollY * speed}px)`;
        });
        ticking = false;
    }

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(updateParallax);
            ticking = true;
        }
    }, { passive: true });

    updateParallax();
}

// ============ CARROSSEL COM SETAS LATERAIS ============
document.querySelectorAll('.mini-carousel').forEach(carousel => {
    const track = carousel.querySelector('.mini-carousel-track');
    const prev = carousel.querySelector('.carousel-prev');
    const next = carousel.querySelector('.carousel-next');
    if (!track) return;

    const scrollAmount = () => track.clientWidth * 0.85;

    if (prev) prev.addEventListener('click', () => track.scrollBy({ left: -scrollAmount(), behavior: 'smooth' }));
    if (next) next.addEventListener('click', () => track.scrollBy({ left: scrollAmount(), behavior: 'smooth' }));
});

// ============ LIGHTBOX DA GALERIA (com navegação entre fotos do mesmo trabalho) ============
const galleryItems = document.querySelectorAll('.gallery-item, .mini-carousel-item');
if (galleryItems.length) {
    const overlay = document.createElement('div');
    overlay.className = 'lightbox-overlay';
    overlay.innerHTML = `
        <button class="lightbox-close" aria-label="Fechar">&times;</button>
        <button class="lightbox-nav lightbox-prev" aria-label="Anterior">&#10094;</button>
        <img src="" alt="">
        <video controls></video>
        <button class="lightbox-nav lightbox-next" aria-label="Seguinte">&#10095;</button>
        <span class="lightbox-counter"></span>
    `;
    document.body.appendChild(overlay);

    const overlayImg = overlay.querySelector('img');
    const overlayVideo = overlay.querySelector('video');
    const closeBtn = overlay.querySelector('.lightbox-close');
    const prevBtn = overlay.querySelector('.lightbox-prev');
    const nextBtn = overlay.querySelector('.lightbox-next');
    const counter = overlay.querySelector('.lightbox-counter');

    let currentImages = [];
    let currentIndex = 0;

    function isVideo(src) {
        return /\.mp4(\?|$)/i.test(src);
    }

    function renderLightbox() {
        const src = currentImages[currentIndex];
        overlayVideo.pause();
        if (isVideo(src)) {
            overlayVideo.src = src;
            overlayVideo.style.display = 'block';
            overlayImg.style.display = 'none';
        } else {
            overlayVideo.removeAttribute('src');
            overlayVideo.style.display = 'none';
            overlayImg.style.display = 'block';
            overlayImg.src = src;
        }
        const multi = currentImages.length > 1;
        prevBtn.style.display = multi ? 'flex' : 'none';
        nextBtn.style.display = multi ? 'flex' : 'none';
        counter.style.display = multi ? 'block' : 'none';
        counter.textContent = `${currentIndex + 1} / ${currentImages.length}`;
    }

    function openLightbox(images, startIndex) {
        currentImages = images;
        currentIndex = startIndex || 0;
        renderLightbox();
        overlay.classList.add('active');
    }

    function closeLightbox() {
        overlay.classList.remove('active');
        overlayVideo.pause();
    }

    function showPrev() {
        currentIndex = (currentIndex - 1 + currentImages.length) % currentImages.length;
        renderLightbox();
    }

    function showNext() {
        currentIndex = (currentIndex + 1) % currentImages.length;
        renderLightbox();
    }

    galleryItems.forEach(item => {
        let images = [];
        if (item.dataset.images) {
            try {
                images = JSON.parse(item.dataset.images);
            } catch (e) {
                images = [];
            }
        }
        if (!images.length) {
            const img = item.querySelector('img');
            if (img) images = [img.src];
        }
        item.addEventListener('click', () => openLightbox(images, 0));
    });

    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); showPrev(); });
    nextBtn.addEventListener('click', (e) => { e.stopPropagation(); showNext(); });
    closeBtn.addEventListener('click', closeLightbox);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
        if (!overlay.classList.contains('active')) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') showPrev();
        if (e.key === 'ArrowRight') showNext();
    });
}

// ============ HEADER COM SOMBRA AO FAZER SCROLL ============
const header = document.querySelector('.header');
if (header) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 10) {
            header.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.08)';
        } else {
            header.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.05)';
        }
    }, { passive: true });
}
