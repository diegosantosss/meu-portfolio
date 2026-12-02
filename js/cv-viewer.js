(() => {
    const dialog = document.getElementById('cv-dialog');
    const opener = document.getElementById('open-cv');
    const pages = document.getElementById('cv-pages');
    const inner = document.getElementById('cv-pages-inner');
    const status = document.getElementById('cv-status');
    const fallback = document.getElementById('cv-fallback');
    const zoomOut = document.getElementById('cv-zoom-out');
    const zoomIn = document.getElementById('cv-zoom-in');
    let loading = false;
    let loaded = false;
    let zoom = 100;

    function text(key) {
        return translations[document.documentElement.lang === 'en' ? 'en' : 'pt'][key];
    }

    function updateLabels() {
        zoomOut.setAttribute('aria-label', text('cv-zoom-out'));
        zoomIn.setAttribute('aria-label', text('cv-zoom-in'));
        inner.querySelectorAll('figure').forEach((figure, index) => {
            const label = text('cv-page') + ' ' + (index + 1) + ' ' + text('cv-of') + ' ' + figure.dataset.total;
            figure.querySelector('figcaption').textContent = label;
            figure.querySelector('canvas').setAttribute('aria-label', label);
        });
    }

    async function loadResume() {
        if (loading || loaded) return;
        loading = true;
        fallback.hidden = true;
        status.textContent = text('cv-loading');
        status.setAttribute('data-i18n', 'cv-loading');
        pages.setAttribute('aria-busy', 'true');
        inner.replaceChildren();
        let pdf;
        try {
            const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.mjs');
            pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.worker.mjs';
            pdf = await pdfjs.getDocument(document.getElementById('cv-download').href).promise;
            for (let number = 1; number <= pdf.numPages; number++) {
                const page = await pdf.getPage(number);
                const viewport = page.getViewport({ scale: 1.8 });
                const figure = document.createElement('figure');
                figure.className = 'cv-page';
                figure.dataset.total = pdf.numPages;
                const canvas = document.createElement('canvas');
                canvas.width = Math.ceil(viewport.width);
                canvas.height = Math.ceil(viewport.height);
                canvas.setAttribute('role', 'img');
                await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
                const accessibleText = document.createElement('p');
                accessibleText.className = 'sr-only';
                accessibleText.textContent = (await page.getTextContent()).items.map(item => item.str).join(' ');
                figure.append(canvas, accessibleText, document.createElement('figcaption'));
                inner.append(figure);
                updateLabels();
            }
            loaded = true;
        } catch {
            inner.replaceChildren();
            fallback.hidden = false;
        } finally {
            status.textContent = '';
            status.removeAttribute('data-i18n');
            pages.setAttribute('aria-busy', 'false');
            loading = false;
            if (pdf) await pdf.destroy();
        }
    }

    opener.addEventListener('click', () => {
        dialog.showModal();
        document.body.classList.add('cv-is-open');
        updateLabels();
        loadResume();
    });
    document.getElementById('close-cv').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        document.body.classList.remove('cv-is-open');
        opener.focus({ preventScroll: true });
    });
    dialog.addEventListener('click', event => {
        const bounds = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
    });
    document.getElementById('cv-retry').addEventListener('click', loadResume);
    function changeZoom(amount) {
        zoom = Math.max(100, Math.min(200, zoom + amount));
        inner.style.setProperty('--cv-width', zoom + '%');
        inner.style.setProperty('--cv-zoom', zoom / 100);
        document.getElementById('cv-zoom-level').textContent = zoom + '%';
        zoomOut.disabled = zoom === 100;
        zoomIn.disabled = zoom === 200;
    }
    zoomOut.addEventListener('click', () => changeZoom(-25));
    zoomIn.addEventListener('click', () => changeZoom(25));
    new MutationObserver(updateLabels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
