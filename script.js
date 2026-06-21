$(document).ready(function () {
    const API_BASE = 'https://www.thecolorapi.com/scheme';

    const ROTATIONS = [120, 150, 180, 210, 240];

    const TRENDING_COLORS = [
        '#EFCFE4', '#F2C5C0', '#F3C17C', '#89EC8F', '#9FC3EA',
        '#2EC4B6', '#B76670', '#457B9D', '#6A4C93', '#235F69'
    ];

    let currentHex = '#B06A9F';
    let debounceTimer = null;

    // Bundled via ap-catalogue.js — no AJAX needed
    const apCatalogue = (window.AP_CATALOGUE && window.AP_CATALOGUE.shade) || [];

    function colorDistance(hex1, hex2) {
        const r1 = parseInt(hex1.slice(1, 3), 16), g1 = parseInt(hex1.slice(3, 5), 16), b1 = parseInt(hex1.slice(5, 7), 16);
        const r2 = parseInt(hex2.slice(1, 3), 16), g2 = parseInt(hex2.slice(3, 5), 16), b2 = parseInt(hex2.slice(5, 7), 16);
        const dr = r1 - r2, dg = g1 - g2, db = b1 - b2;
        return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db);
    }

    function findClosestAPShade(hex) {
        if (!apCatalogue.length) return null;
        let closest = null, minDist = Infinity;
        apCatalogue.forEach(function (shade) {
            if (!shade.shadeHexCode) return;
            const dist = colorDistance(hex, shade.shadeHexCode);
            if (dist < minDist) { minDist = dist; closest = shade; }
        });
        return closest;
    }

    initializeTrendingColors();
    loadColorScheme(currentHex);

    $('#colorPicker').on('input', function () {
        currentHex = $(this).val();
        $('#hexInput').val(currentHex.toUpperCase());
        $('#seedColor').css('background-color', currentHex);
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => loadColorScheme(currentHex), 500);
    });

    $('#colorPicker').on('change', function () {
        clearTimeout(debounceTimer);
        currentHex = $(this).val();
        $('#hexInput').val(currentHex.toUpperCase());
        loadColorScheme(currentHex);
    });

    $('#hexInput').on('change', function () {
        let hex = $(this).val().trim().replace('#', '');
        if (/^[0-9A-F]{6}$/i.test(hex)) {
            currentHex = '#' + hex;
            $('#colorPicker').val(currentHex);
            loadColorScheme(currentHex);
        } else {
            showError('Invalid hex — use format #RRGGBB');
        }
    });

    function initializeTrendingColors() {
        const container = $('#trendingColors');
        TRENDING_COLORS.forEach(color => {
            $('<div>')
                .addClass('trending-color')
                .css('background-color', color)
                .attr('title', color)
                .on('click', function () {
                    currentHex = color;
                    $('#colorPicker').val(color);
                    $('#hexInput').val(color.toUpperCase());
                    loadColorScheme(color);
                })
                .appendTo(container);
        });
    }

    function loadColorScheme(hex) {
        const cleanHex = hex.replace('#', '');
        const [h, s, l] = hexToHsl(hex);
        // For near-achromatic or extreme-lightness inputs, hue rotations produce
        // imperceptible differences. Clamp s/l to a visible range for complements only.
        const cs = s < 30 ? 45 : s;
        const cl = l < 25 ? 40 : l > 82 ? 70 : l;
        const paletteHexes = ROTATIONS.map(deg => hslToHex((h + deg) % 360, cs, cl));

        showLoading(true);
        hideError();

        $.ajax({
            url: `${API_BASE}?hex=${cleanHex}&mode=complement&count=2`,
            dataType: 'json'
        }).then(function (response) {
            renderSeed(response.seed);
            renderComplements(paletteHexes.map((ph) => ({
                hex: { value: ph.toUpperCase() },
                name: { value: getHueName(hexToHsl(ph)[0]) }
            })));
            showLoading(false);
        }).fail(function () {
            showError('Could not fetch color info — please try again.');
            showLoading(false);
        });
    }

    function getHueName(h) {
        if (h < 15 || h >= 345) return 'Red';
        if (h < 45)  return 'Orange';
        if (h < 75)  return 'Yellow';
        if (h < 105) return 'Yellow Green';
        if (h < 150) return 'Green';
        if (h < 195) return 'Teal';
        if (h < 255) return 'Blue';
        if (h < 285) return 'Violet';
        if (h < 315) return 'Purple';
        return 'Pink';
    }

    function hexToHsl(hex) {
        let r = parseInt(hex.slice(1, 3), 16) / 255;
        let g = parseInt(hex.slice(3, 5), 16) / 255;
        let b = parseInt(hex.slice(5, 7), 16) / 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h = 0, s = 0;
        const l = (max + min) / 2;
        if (max !== min) {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
                case g: h = ((b - r) / d + 2) / 6; break;
                case b: h = ((r - g) / d + 4) / 6; break;
            }
        }
        return [h * 360, s * 100, l * 100];
    }

    function hslToHex(h, s, l) {
        s /= 100; l /= 100;
        const a = s * Math.min(l, 1 - l);
        const f = n => {
            const k = (n + h / 30) % 12;
            return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        };
        return '#' + [f(0), f(8), f(4)]
            .map(x => Math.round(x * 255).toString(16).padStart(2, '0'))
            .join('');
    }

    const LINK_ICON = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;

    let paletteHexCache = [];

    function buildCard(hex, name, badgeText, badgeClass) {
        const apShade = findClosestAPShade(hex);
        const col = $('<div>').addClass('palette-col');

        if (apShade && apShade.pageUrl) {
            col.addClass('ap-clickable')
               .on('click', function () {
                   window.open(apShade.pageUrl, '_blank', 'noopener,noreferrer');
               });
        }

        const swatch = $('<div>').addClass('swatch').css('background-color', hex);
        if (badgeText) swatch.append($('<span>').addClass(`swatch-badge ${badgeClass}`).text(badgeText));

        const label = $('<div>').addClass('swatch-label');

        if (apShade) {
            label.append(
                $('<div>').addClass('ap-section').append(
                    $('<div>').addClass('ap-dot').css('background-color', apShade.shadeHexCode),
                    $('<div>').addClass('ap-name').text(apShade.entityName || ''),
                    $('<span>').addClass('ap-link-icon').html(LINK_ICON)
                ),
                $('<div>').addClass('ap-entity').text(apShade.entityCode || '')
            );
        }

        return col.append(swatch, label);
    }

    function renderSeed(seed) {
        const hex = seed.hex.value;
        const name = seed.name.value;
        paletteHexCache = [hex];
        $('#seedCol').empty().append(
            buildCard(hex, name, '★  BASE COLOR', 'base-badge')
        );
    }

    function renderComplements(colors) {
        const container = $('#complementaryColors').empty();
        colors.forEach((data, i) => {
            const hex = data.hex.value;
            const name = data.name.value;
            const card = buildCard(hex, name, '', '')
                .css({ animation: `fadeIn 0.3s ease ${i * 0.06}s both` });
            container.append(card);
        });
        paletteHexCache = [paletteHexCache[0], ...colors.map(c => c.hex.value)];
        updatePreviewStrip();
    }

    function updatePreviewStrip() {
        const strip = $('#paletteStrip').empty();
        paletteHexCache.forEach(hex => {
            $('<div>').addClass('strip-segment').css('background-color', hex).appendTo(strip);
        });
        $('#palettePreview').show();
    }

    function copyHex(text) {
        navigator.clipboard.writeText(text).catch(() => {
            const ta = $('<textarea>').val(text).appendTo('body').select();
            document.execCommand('copy');
            ta.remove();
        });
        $('.copy-toast').remove();
        $('<div>').addClass('copy-toast').text(`Copied ${text}`).appendTo('body');
        setTimeout(() => $('.copy-toast').fadeOut(200, function () { $(this).remove(); }), 1500);
    }

    function showLoading(show) {
        if (show) {
            $('#loadingSpinner').show();
            $('#palette, #palettePreview').hide();
        } else {
            $('#loadingSpinner').hide();
            $('#palette').show();
        }
    }

    function showError(msg) { $('#errorMessage').text(msg).show(); }
    function hideError()    { $('#errorMessage').hide(); }
});
