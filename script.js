/* West Solutions · interações do site */
(function () {
    'use strict';

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Cabeçalho ---------- */
    const header = $('.header');
    if (header && header.classList.contains('header--overlay')) {
        const update = () => header.classList.toggle('is-solid', window.scrollY > 40);
        update();
        window.addEventListener('scroll', update, { passive: true });
    }

    /* ---------- Menu no telemóvel ---------- */
    const toggle = $('.menu-toggle');
    if (toggle) {
        const setOpen = (open) => {
            document.body.classList.toggle('menu-open', open);
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
        };
        toggle.addEventListener('click', () => setOpen(!document.body.classList.contains('menu-open')));
        $$('.mobile-menu a').forEach(a => a.addEventListener('click', () => setOpen(false)));
        document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
        window.addEventListener('resize', () => { if (window.innerWidth > 900) setOpen(false); });
    }

    /* ---------- Entrada suave dos blocos ---------- */
    const fades = $$('.fade');
    if (fades.length && 'IntersectionObserver' in window && !reduceMotion) {
        const io = new IntersectionObserver(entries => {
            entries.forEach(en => {
                if (en.isIntersecting) {
                    en.target.classList.add('is-in');
                    io.unobserve(en.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        fades.forEach(el => io.observe(el));
    } else {
        fades.forEach(el => el.classList.add('is-in'));
    }

    /* ---------- Configurador: janelas, portões e estores ---------- */
    const config = $('.config');
    if (config) {
        const tabs = $$('.cfg-tab', config);
        const groups = $$('.cfg-group', config);
        const scenes = $$('.config-stage .scene', config);
        const players = {};
        let current = 'janelas';

        const sceneFor = (product) => scenes.find(s => s.dataset.product === product);

        const show = (product, autoplay) => {
            current = product;
            tabs.forEach(t => {
                const on = t.dataset.product === product;
                t.setAttribute('aria-selected', String(on));
                t.tabIndex = on ? 0 : -1;
            });
            groups.forEach(g => { g.hidden = g.dataset.product !== product; });
            scenes.forEach(s => { s.hidden = s.dataset.product !== product; });
            Object.keys(players).forEach(k => { if (k !== product) players[k].stop(); });
            if (autoplay && players[product]) players[product].play();
        };

        tabs.forEach((tab, i) => {
            tab.addEventListener('click', () => show(tab.dataset.product, true));
            tab.addEventListener('keydown', (e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
                next.focus();
                show(next.dataset.product, true);
            });
        });

        groups.forEach(group => {
            const product = group.dataset.product;
            const scene = sceneFor(product);
            if (!scene) return;
            const types = $$('.type-tile', group);
            const swatches = $$('.swatch', group);
            const desc = $('.type-desc', group);
            const colorName = $('.js-color-name', group);
            const replay = $('.js-replay', group);
            let timers = [];
            const at = (ms, fn) => timers.push(setTimeout(fn, ms));
            const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

            let play;
            let stop = () => {
                stopTimers();
                scene.classList.remove('is-open', 'is-tilt', 'is-swing', 'is-swing-phase', 'is-moving');
            };

            if (product === 'janelas') {
                play = () => {
                    stop();
                    void scene.offsetWidth;
                    const type = scene.dataset.type;
                    if (type === 'oscilo') {
                        // 1) bascula pelo fundo e fecha; 2) só depois de fechada abre como batente,
                        //    sempre pela dobradiça lateral (o eixo não muda a meio do movimento)
                        at(300, () => scene.classList.add('is-tilt'));
                        at(1900, () => scene.classList.remove('is-tilt'));
                        at(3300, () => scene.classList.add('is-swing-phase'));
                        at(3350, () => scene.classList.add('is-swing'));
                        at(5100, () => scene.classList.remove('is-swing'));
                        at(6500, () => scene.classList.remove('is-swing-phase'));
                    } else {
                        at(300, () => scene.classList.add('is-open'));
                        at(type === 'fixa' ? 2000 : 2900, () => scene.classList.remove('is-open'));
                    }
                };
            } else if (product === 'portoes') {
                // abre, fica aberto um pouco e volta a fechar; o pirilampo pisca enquanto se move
                play = () => {
                    stop();
                    void scene.offsetWidth;
                    at(150, () => scene.classList.add('is-moving'));
                    at(400, () => scene.classList.add('is-open'));
                    at(3000, () => scene.classList.remove('is-moving'));
                    at(4600, () => scene.classList.add('is-moving'));
                    at(4700, () => scene.classList.remove('is-open'));
                    at(7300, () => scene.classList.remove('is-moving'));
                };
                const dimW = $('.js-dim-w', scene);
                types.forEach(t => t.addEventListener('click', () => {
                    if (dimW && t.dataset.w) dimW.textContent = t.dataset.w;
                }));
                const finishes = $$('.finish', group);
                finishes.forEach(f => f.addEventListener('click', () => {
                    finishes.forEach(x => x.setAttribute('aria-pressed', String(x === f)));
                    scene.dataset.finish = f.dataset.finish;
                }));
            } else if (product === 'estores') {
                const range = $('.js-blind-range', group);
                const posText = $('.js-pos', group);
                let pos = 0;
                const label = (v) => v <= 0 ? 'Aberto' : v >= 100 ? 'Fechado' : Math.round(v) + '% fechado';
                const setPos = (v) => {
                    pos = v;
                    scene.style.setProperty('--p', String(v / 100));
                    if (range) range.value = String(v);
                    if (posText) posText.textContent = label(v);
                };
                const duration = () => (scene.dataset.type === 'motor' ? 3000 : 2600);
                const move = (v) => {
                    scene.classList.remove('is-up', 'is-down');
                    if (v === pos) return;
                    scene.classList.add(v > pos ? 'is-down' : 'is-up');
                    setPos(v);
                    at(duration(), () => scene.classList.remove('is-up', 'is-down'));
                };
                stop = () => {
                    stopTimers();
                    scene.classList.remove('is-up', 'is-down', 'is-dragging');
                };
                play = () => {
                    stop();
                    at(300, () => move(100));
                    at(300 + duration() + 1200, () => move(0));
                };
                if (range) {
                    range.addEventListener('input', () => {
                        stop();
                        scene.classList.add('is-dragging');
                        setPos(Number(range.value));
                    });
                    range.addEventListener('change', () => scene.classList.remove('is-dragging'));
                }
            }

            types.forEach(tile => tile.addEventListener('click', () => {
                types.forEach(t => t.setAttribute('aria-pressed', String(t === tile)));
                scene.dataset.type = tile.dataset.type;
                if (desc) desc.textContent = tile.dataset.desc;
                play();
            }));

            swatches.forEach(sw => sw.addEventListener('click', () => {
                swatches.forEach(s => s.setAttribute('aria-pressed', String(s === sw)));
                if (!sw.dataset.ral) {
                    scene.style.setProperty(group.dataset.var || '--frame', sw.dataset.color);
                    scene.dataset.wood = sw.dataset.wood === 'true' ? 'true' : 'false';
                }
                if (colorName) colorName.textContent = sw.dataset.name;
            }));

            if (replay) replay.addEventListener('click', play);
            players[product] = { play: () => play(), stop: () => stop() };
        });

        // Mostra o primeiro produto a funcionar quando o configurador aparece no ecrã
        if ('IntersectionObserver' in window) {
            const once = new IntersectionObserver(entries => {
                if (entries[0].isIntersecting) {
                    if (players[current]) players[current].play();
                    once.disconnect();
                }
            }, { threshold: 0.5 });
            once.observe($('.config-stage', config));
        }
    }

    /* ---------- Índice de serviços: imagem acompanha a linha ---------- */
    const svcRows = $$('.svc-row');
    const svcImgs = $$('.svc-preview img');
    if (svcRows.length && svcImgs.length) {
        const activate = (i) => {
            svcRows.forEach((r, k) => r.classList.toggle('is-active', k === i));
            svcImgs.forEach((im, k) => im.classList.toggle('is-active', k === i));
        };
        svcRows.forEach((row, i) => {
            row.addEventListener('mouseenter', () => activate(i));
            row.addEventListener('focus', () => activate(i));
        });
        activate(0);
    }

    /* ---------- Ver ao vivo: vídeos ---------- */
    const liveVideo = $('#liveVideo');
    if (liveVideo) {
        const tabs = $$('.live-tab');
        const caption = $('#liveCaption');
        let visible = false;

        const tryPlay = () => {
            if (!visible) return;
            const p = liveVideo.play();
            if (p && p.catch) p.catch(() => {});
        };

        tabs.forEach(tab => tab.addEventListener('click', () => {
            if (tab.getAttribute('aria-selected') === 'true') return;
            tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
            liveVideo.classList.add('is-fading');
            setTimeout(() => {
                liveVideo.poster = tab.dataset.poster;
                liveVideo.src = tab.dataset.src;
                if (caption) caption.textContent = tab.dataset.caption;
                liveVideo.load();
                liveVideo.classList.remove('is-fading');
                tryPlay();
            }, 300);
        }));

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(entries => {
                visible = entries[0].isIntersecting;
                if (visible) {
                    if (!liveVideo.getAttribute('src')) {
                        liveVideo.src = liveVideo.dataset.src;
                    }
                    tryPlay();
                } else {
                    liveVideo.pause();
                }
            }, { threshold: 0.35 }).observe(liveVideo);
        } else {
            liveVideo.src = liveVideo.dataset.src;
        }
    }

    /* ---------- Faixa de trabalhos (setas) ---------- */
    $$('[data-rail]').forEach(wrap => {
        const rail = $('.rail', wrap.closest('section') || document);
        const prev = $('[data-rail-prev]', wrap);
        const next = $('[data-rail-next]', wrap);
        if (!rail) return;
        const step = () => {
            const item = rail.firstElementChild;
            return item ? item.getBoundingClientRect().width + 20 : 300;
        };
        const sync = () => {
            if (prev) prev.disabled = rail.scrollLeft <= 4;
            if (next) next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
        };
        if (prev) prev.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
        if (next) next.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));
        rail.addEventListener('scroll', sync, { passive: true });
        window.addEventListener('resize', sync);
        sync();
    });

    /* ---------- Galeria: filtros ---------- */
    const filters = $$('.filter');
    if (filters.length) {
        const items = $$('.gallery-item');
        filters.forEach(f => f.addEventListener('click', () => {
            filters.forEach(x => x.setAttribute('aria-pressed', String(x === f)));
            const cat = f.dataset.filter;
            items.forEach(it => { it.hidden = cat !== 'todos' && it.dataset.cat !== cat; });
        }));
    }

    /* ---------- Lightbox (fotografias e vídeos) ---------- */
    const openers = $$('[data-media]');
    if (openers.length) {
        const box = document.createElement('div');
        box.className = 'lightbox';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-label', 'Visualizador de fotografias');
        box.innerHTML =
            '<div class="lightbox-media"></div>' +
            '<button class="lightbox-btn lightbox-close" type="button" aria-label="Fechar"><svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
            '<button class="lightbox-btn lightbox-prev" type="button" aria-label="Anterior"><svg class="ico" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
            '<button class="lightbox-btn lightbox-next" type="button" aria-label="Seguinte"><svg class="ico" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
            '<p class="lightbox-meta"></p>';
        document.body.appendChild(box);

        const stage = $('.lightbox-media', box);
        const meta = $('.lightbox-meta', box);
        const prevBtn = $('.lightbox-prev', box);
        const nextBtn = $('.lightbox-next', box);
        let list = [];
        let idx = 0;
        let title = '';
        let lastFocus = null;

        const render = () => {
            const src = list[idx];
            stage.innerHTML = '';
            if (/\.mp4(\?|$)/i.test(src)) {
                const v = document.createElement('video');
                v.src = src;
                v.controls = true;
                v.autoplay = true;
                v.playsInline = true;
                stage.appendChild(v);
            } else {
                const img = document.createElement('img');
                img.src = src;
                img.alt = title;
                stage.appendChild(img);
            }
            const multi = list.length > 1;
            prevBtn.hidden = nextBtn.hidden = !multi;
            meta.textContent = title + (multi ? '  ·  ' + (idx + 1) + ' / ' + list.length : '');
        };

        const open = (items, name) => {
            list = items;
            idx = 0;
            title = name || '';
            lastFocus = document.activeElement;
            render();
            box.classList.add('is-open');
            document.body.style.overflow = 'hidden';
            $('.lightbox-close', box).focus();
        };

        const close = () => {
            box.classList.remove('is-open');
            stage.innerHTML = '';
            document.body.style.overflow = '';
            if (lastFocus) lastFocus.focus();
        };

        const go = (d) => {
            idx = (idx + d + list.length) % list.length;
            render();
        };

        openers.forEach(el => el.addEventListener('click', () => {
            let items = [];
            try { items = JSON.parse(el.dataset.media); } catch (e) { items = []; }
            if (items.length) open(items, el.dataset.title);
        }));

        $('.lightbox-close', box).addEventListener('click', close);
        prevBtn.addEventListener('click', () => go(-1));
        nextBtn.addEventListener('click', () => go(1));
        box.addEventListener('click', e => { if (e.target === box) close(); });
        document.addEventListener('keydown', e => {
            if (!box.classList.contains('is-open')) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft' && list.length > 1) go(-1);
            if (e.key === 'ArrowRight' && list.length > 1) go(1);
        });

        let touchX = null;
        box.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
        box.addEventListener('touchend', e => {
            if (touchX === null || list.length < 2) return;
            const dx = e.changedTouches[0].clientX - touchX;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            touchX = null;
        });
    }

    /* ---------- Formulário de orçamento ---------- */
    const form = $('#quoteForm');
    if (form) {
        const MAX_FILES = 6;
        const MAX_SIDE = 1600;
        const fileInput = $('#fotos');
        const drop = $('#uploadDrop');
        const thumbs = $('#thumbs');
        const status = $('#formStatus');
        const productsError = $('#productsError');
        const submitBtn = $('#submitBtn');
        let photos = []; // { id, file, url }

        // Pré-selecionar serviço vindo de servicos.html?servico=...
        const wanted = new URLSearchParams(location.search).get('servico');
        if (wanted) {
            const chip = $$('input.js-produto', form).find(i => i.value.toLowerCase() === wanted.toLowerCase());
            if (chip) chip.checked = true;
        }

        const setStatus = (msg, isError) => {
            status.textContent = msg || '';
            status.classList.toggle('is-error', !!isError);
        };

        const loadImage = (file) => new Promise((resolve, reject) => {
            if ('createImageBitmap' in window) {
                createImageBitmap(file, { imageOrientation: 'from-image' })
                    .then(resolve)
                    .catch(() => fallback());
            } else {
                fallback();
            }
            function fallback() {
                const url = URL.createObjectURL(file);
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('formato')); };
                img.src = url;
            }
        });

        const compress = async (file) => {
            const img = await loadImage(file);
            const w = img.width || img.naturalWidth;
            const h = img.height || img.naturalHeight;
            const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(w * scale);
            canvas.height = Math.round(h * scale);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            if (img.close) img.close();
            const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.8));
            if (!blob) throw new Error('compressao');
            const base = (file.name || 'fotografia').replace(/\.[^.]+$/, '').slice(0, 40);
            return new File([blob], base + '.jpg', { type: 'image/jpeg' });
        };

        const renderThumbs = () => {
            thumbs.innerHTML = '';
            photos.forEach(p => {
                const el = document.createElement('div');
                el.className = 'thumb' + (p.file ? '' : ' is-loading');
                if (p.url) {
                    const img = document.createElement('img');
                    img.src = p.url;
                    img.alt = '';
                    el.appendChild(img);
                }
                const rm = document.createElement('button');
                rm.type = 'button';
                rm.setAttribute('aria-label', 'Remover fotografia');
                rm.textContent = '×';
                rm.addEventListener('click', () => {
                    if (p.url) URL.revokeObjectURL(p.url);
                    photos = photos.filter(x => x !== p);
                    renderThumbs();
                });
                el.appendChild(rm);
                thumbs.appendChild(el);
            });
            const count = photos.length;
            $('#uploadCount').textContent = count
                ? count + (count === 1 ? ' fotografia adicionada' : ' fotografias adicionadas') + ' (máx. ' + MAX_FILES + ')'
                : 'Até ' + MAX_FILES + ' fotografias. No telemóvel pode escolher das suas fotos ou tirar na hora.';
        };

        const addFiles = async (fileList) => {
            const incoming = Array.from(fileList).filter(f => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name));
            const room = MAX_FILES - photos.length;
            if (incoming.length > room) {
                setStatus('Pode juntar no máximo ' + MAX_FILES + ' fotografias.', true);
            }
            for (const file of incoming.slice(0, Math.max(0, room))) {
                const entry = { file: null, url: null };
                photos.push(entry);
                renderThumbs();
                try {
                    entry.file = await compress(file);
                    entry.url = URL.createObjectURL(entry.file);
                } catch (e) {
                    photos = photos.filter(x => x !== entry);
                    setStatus('Não foi possível ler "' + file.name + '". Experimente uma fotografia em JPG ou envie-a pelo WhatsApp.', true);
                }
                renderThumbs();
            }
        };

        if (drop && fileInput) {
            drop.addEventListener('click', () => fileInput.click());
            fileInput.addEventListener('change', () => {
                setStatus('');
                addFiles(fileInput.files);
                fileInput.value = '';
            });
            ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => {
                e.preventDefault();
                drop.classList.add('is-dragging');
            }));
            ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => {
                e.preventDefault();
                drop.classList.remove('is-dragging');
            }));
            drop.addEventListener('drop', e => {
                setStatus('');
                if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
            });
        }

        form.addEventListener('change', e => {
            if (e.target.classList.contains('js-produto') && productsError) productsError.hidden = true;
        });

        form.addEventListener('submit', e => {
            e.preventDefault();
            setStatus('');

            const chosen = $$('input.js-produto:checked', form).map(i => i.value);
            if (!chosen.length) {
                productsError.hidden = false;
                productsError.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
            }
            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }
            if (photos.some(p => !p.file)) {
                setStatus('Aguarde um momento: ainda estamos a preparar as fotografias.');
                return;
            }

            // Serviços escolhidos num só campo, para o email ficar legível
            $('#produtosResumo').value = chosen.join(', ');

            // Fotografias já reduzidas, cada uma no seu campo
            $$('.js-photo-input', form).forEach(i => i.remove());
            if (photos.length) {
                try {
                    photos.forEach((p, i) => {
                        const dt = new DataTransfer();
                        dt.items.add(p.file);
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.name = 'Fotografia ' + (i + 1);
                        input.className = 'js-photo-input';
                        input.hidden = true;
                        input.files = dt.files;
                        form.appendChild(input);
                    });
                } catch (err) {
                    setStatus('Este navegador não permite anexar as fotografias. Envie o pedido sem elas e mande-as pelo WhatsApp.', true);
                    return;
                }
            }

            const next = $('input[name="_next"]', form);
            if (next) next.value = new URL('obrigado.html', location.href).href;

            submitBtn.disabled = true;
            submitBtn.querySelector('span').textContent = 'A enviar…';
            HTMLFormElement.prototype.submit.call(form);
        });

        // Ao voltar atrás no navegador, o botão volta ao normal
        window.addEventListener('pageshow', () => {
            submitBtn.disabled = false;
            submitBtn.querySelector('span').textContent = 'Pedir orçamento gratuito';
        });

        renderThumbs();
    }
})();

/* "Pedir orçamento": no telemóvel liga diretamente; no computador abre o formulário */
function acaoPedirOrcamento(event) {
    if (window.innerWidth <= 768) {
        window.location.href = 'tel:+351925196322';
        if (event) event.preventDefault();
    }
}
