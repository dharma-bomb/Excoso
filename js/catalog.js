/*
  catalog.js
  ----------
  Loads data/catalog.json and renders every category/product-driven part of
  index.html: nav links, hero carousel, the category rail, "The Edit"
  featured grid, footer shop links, and the quote form's product dropdown.

  Edit data/catalog.json (by hand, or with admin/index.html) to change what
  shows up here — nothing in this file needs to change for normal catalog
  updates.

  Note: fetch() of a local JSON file is blocked by the browser when you open
  index.html directly as a file:// URL. Serve the folder with any static
  server to see live data (`python3 -m http.server`, `npx serve`, or just
  push to GitHub Pages, which serves real HTTP).
*/
(function () {
  var ARROW = '<svg class="icon" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
  var VARIANTS = ['orange', 'deep', 'sand', 'cream'];

  function variantFor(index) {
    return VARIANTS[index % VARIANTS.length];
  }

  function money(n) {
    return '\u20B9' + Number(n).toLocaleString('en-IN');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  // ---------- NAV LINKS ----------
  // Shows only categories that have active products, merges duplicates
  // (e.g. "Backpack" / "Backpacks"), and groups clothing under an Apparel dropdown.
  var APPAREL_ITEMS = [
    { label: 'Round Neck T-Shirt', keys: ['round neck', 'round-neck', 't-shirt', 'tshirt', 't shirt'] },
    { label: 'Polo T-Shirt',       keys: ['polo'] },
    { label: 'Jacket',             keys: ['jacket'] },
    { label: 'Overcoat',           keys: ['overcoat', 'over coat'] },
    { label: 'Cap',                keys: ['cap'] },
    { label: 'Sweatshirt',         keys: ['sweatshirt', 'sweat shirt', 'hoodie'] },
    { label: 'Shirt',              keys: ['shirt'] }
  ];
  function normName(n) {
    return String(n || '').toLowerCase().replace(/[^a-z]/g, '').replace(/(es|s)$/, '');
  }
  function isApparelCat(c) {
    var n = String(c.name || '').toLowerCase();
    if (/apparel/.test(n)) return true;
    return APPAREL_ITEMS.some(function (it) { return it.keys.some(function (k) { return n.indexOf(k) !== -1; }); });
  }
  function renderNav(categories, products) {
    var el = document.getElementById('navLinks');
    if (!el) return;
    products = products || [];
    var counts = {};
    products.forEach(function (p) { if (p.active !== false) counts[p.category] = (counts[p.category] || 0) + 1; });

    // merge duplicates by name, keep the one with the most products
    var byName = {};
    categories.forEach(function (c) {
      var k = normName(c.name);
      if (!byName[k] || (counts[c.id] || 0) > (counts[byName[k].id] || 0)) byName[k] = c;
    });
    var unique = categories.filter(function (c) { return byName[normName(c.name)] === c; });
    var withProducts = unique.filter(function (c) { return (counts[c.id] || 0) > 0; });

    function link(href, label, cls) {
      return '<a href="' + href + '" class="' + (cls || 'site-nav__link') + '">' + esc(label) + '</a>';
    }
    function catHref(c) { return 'catalog.html?cat=' + encodeURIComponent(c.id); }

    // Apparel dropdown
    var apparelCat = null;
    unique.forEach(function (c) { if (/apparel/i.test(c.name)) apparelCat = c; });
    var used = {};
    var sub = APPAREL_ITEMS.map(function (it) {
      var match = null;
      unique.forEach(function (c) {
        if (match || used[c.id]) return;
        var n = String(c.name || '').toLowerCase();
        if (it.label === 'Shirt' && /t-?\s?shirt|polo|sweat/.test(n)) return;
        if (it.label === 'Round Neck T-Shirt' && /polo/.test(n)) return;
        if (it.keys.some(function (k) { return n.indexOf(k) !== -1; })) match = c;
      });
      if (match) used[match.id] = true;
      var href = match ? catHref(match) : 'catalog.html?search=' + encodeURIComponent(it.label);
      return link(href, it.label, 'site-nav__sublink');
    }).join('');
    var apparel =
      '<div class="site-nav__dropdown">' +
        '<a href="' + (apparelCat ? catHref(apparelCat) : 'catalog.html') + '" class="site-nav__link site-nav__droplabel" aria-haspopup="true">Apparel <span aria-hidden="true">&#9662;</span></a>' +
        '<div class="site-nav__submenu">' + sub + '</div>' +
      '</div>';

    var rest = withProducts.filter(function (c) { return !isApparelCat(c); })
      .map(function (c) { return link(catHref(c), c.name); }).join('');
    el.innerHTML = apparel + rest;
  }

  // ---------- HERO CAROUSEL ----------
  function renderHero(categories) {
    var slidesEl = document.getElementById('heroSlides');
    var dotsEl = document.getElementById('heroDots');
    var bannerEl = document.getElementById('heroBannerTrack');
    if (!slidesEl || !dotsEl) return;

    var slidesHtml = categories.map(function (c, i) {
      var visual;
      if (c.image) {
        visual =
          '<div class="hero-visual__block hero-visual__block--' + variantFor(i) + '"></div>' +
          '<img src="' + esc(c.image) + '" alt="' + esc(c.name) + '">' +
          '<div class="hero-visual__tag">' + esc(c.name.toUpperCase()) + '</div>';
      } else {
        visual =
          '<div class="hero-visual__block hero-visual__block--' + variantFor(i) + '"></div>' +
          '<span class="hero-visual__word' + (variantFor(i) === 'sand' || variantFor(i) === 'cream' ? ' is-dark' : '') + '">' + esc(c.name.toUpperCase()) + '</span>' +
          '<div class="hero-visual__tag">' + esc(c.tagline || '') + '</div>';
      }
      return (
        '<div class="hero-slide' + (i === 0 ? ' is-active' : '') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + categories.length + ' \u2014 ' + esc(c.name) + '" aria-hidden="' + (i === 0 ? 'false' : 'true') + '">' +
          '<div class="hero-slide__inner">' +
            '<div class="hero__content">' +
              '<span class="eyebrow">' + esc(c.eyebrow || 'Premium Merchandise') + '</span>' +
              '<h1 class="hero__title" style="margin-top:0.6rem;">' + esc(c.tagline || c.name) + '</h1>' +
              '<p class="hero__sub">' + esc(c.description || '') + '</p>' +
              '<div class="hero__actions">' +
                '<a href="catalog.html?cat=' + encodeURIComponent(c.id) + '" class="btn btn-solid">' + esc(c.shopLabel || ('Shop ' + c.name)) + ' ' + ARROW + '</a>' +
                '<a href="#quote" class="btn btn-dark">For Corporates ' + ARROW + '</a>' +
              '</div>' +
            '</div>' +
            '<div class="hero-visual">' + visual + '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
    slidesEl.innerHTML = slidesHtml;

    dotsEl.innerHTML = categories.map(function (c, i) {
      return '<button class="hero-dot' + (i === 0 ? ' is-active' : '') + '" data-slide="' + i + '" role="tab" aria-selected="' + (i === 0 ? 'true' : 'false') + '" aria-label="Go to ' + esc(c.name) + ' slide"></button>';
    }).join('');

    if (bannerEl) {
      bannerEl.innerHTML = categories.map(function (c) {
        return '<a href="catalog.html?cat=' + encodeURIComponent(c.id) + '" class="hero__banner-link">' + esc(c.name) + ' ' + ARROW + '</a>';
      }).join('');
    }
  }

  // ---------- COLLECTION RAIL ----------
  function renderRail(categories) {
    var el = document.getElementById('railTrack');
    if (!el) return;
    el.innerHTML = categories.map(function (c, i) {
      if (c.image) {
        return (
          '<a href="catalog.html?cat=' + encodeURIComponent(c.id) + '" class="rail__item rail__item--photo">' +
            '<img src="' + esc(c.image) + '" alt="' + esc(c.name) + '">' +
            '<span class="rail__name">' + esc(c.name) + '</span>' +
            '<span class="rail__cta">View All ' + ARROW + '</span>' +
          '</a>'
        );
      }
      var v = variantFor(i);
      var textStyle = v === 'deep' ? ' style="color:var(--cream)"' : '';
      return (
        '<a href="catalog.html?cat=' + encodeURIComponent(c.id) + '" class="rail__item rail__item--' + v + '">' +
          '<span class="rail__name"' + textStyle + '>' + esc(c.name) + '</span>' +
          '<span class="rail__cta"' + textStyle + '>View All ' + ARROW + '</span>' +
        '</a>'
      );
    }).join('');
  }

  // ---------- "THE EDIT" FEATURED PRODUCTS ----------
  function renderEdit(products, categories) {
    var el = document.getElementById('editGrid');
    if (!el) return;
    var featured = products.filter(function (p) { return p.featured; });
    if (!featured.length) featured = products.slice(0, 6);

    el.innerHTML = featured.slice(0, 6).map(function (p, i) {
      var cat = byId(categories, p.category);
      var catName = cat ? cat.name : p.category;
      var img = p.images && p.images[0];
      if (img) {
        return (
          '<a href="product.html?id=' + encodeURIComponent(p.id) + '" class="p-card p-card--photo">' +
            '<img src="' + esc(img) + '" alt="' + esc(p.name) + '">' +
            '<span class="p-card__name">' + esc(p.name) + '</span>' +
            '<span class="p-card__price">' + esc(catName) + ' \u00b7 ' + money(p.price) + '</span>' +
          '</a>'
        );
      }
      var v = variantFor(i);
      var nameStyle = v === 'deep' ? ' style="color:var(--cream)"' : '';
      var priceStyle = v === 'deep' ? ' style="color:rgba(250,247,240,0.7)"' : '';
      return (
        '<a href="product.html?id=' + encodeURIComponent(p.id) + '" class="p-card p-card--' + v + '">' +
          '<span class="p-card__name"' + nameStyle + '>' + esc(p.name) + '</span>' +
          '<span class="p-card__price"' + priceStyle + '>' + esc(catName) + ' \u00b7 ' + money(p.price) + '</span>' +
        '</a>'
      );
    }).join('');
  }

  // ---------- FOOTER SHOP LINKS ----------
  function renderFooter(categories) {
    var el = document.getElementById('footerShopLinks');
    if (!el) return;
    el.innerHTML = categories.map(function (c) {
      return '<li><a href="catalog.html?cat=' + encodeURIComponent(c.id) + '">' + esc(c.name) + '</a></li>';
    }).join('');
  }

  // ---------- QUOTE FORM PRODUCT DROPDOWN ----------
  function renderQuoteOptions(categories) {
    var el = document.getElementById('q-product');
    if (!el) return;
    var current = el.value;
    var opts = '<option value="" disabled selected>Select a product</option>' +
      categories.map(function (c) { return '<option>' + esc(c.name) + '</option>'; }).join('') +
      '<option>Welcome Kits / Mixed</option><option>Other</option>';
    el.innerHTML = opts;
    if (current) el.value = current;
  }

  // ---------- CATALOG PAGE (catalog.html only) ----------
  function productCardHtml(p, i, categories) {
    var cat = byId(categories, p.category);
    var catName = cat ? cat.name : p.category;
    var img = p.images && p.images[0];
    var href = 'product.html?id=' + encodeURIComponent(p.id);
    if (img) {
      return (
        '<a href="' + href + '" class="p-card p-card--photo">' +
          '<img src="' + esc(img) + '" alt="' + esc(p.name) + '">' +
          '<span class="p-card__name">' + esc(p.name) + '</span>' +
          '<span class="p-card__price">' + esc(catName) + ' \u00b7 ' + money(p.price) + '</span>' +
        '</a>'
      );
    }
    var v = variantFor(i);
    var nameStyle = v === 'deep' ? ' style="color:var(--cream)"' : '';
    var priceStyle = v === 'deep' ? ' style="color:rgba(250,247,240,0.7)"' : '';
    return (
      '<a href="' + href + '" class="p-card p-card--' + v + '">' +
        '<span class="p-card__name"' + nameStyle + '>' + esc(p.name) + '</span>' +
        '<span class="p-card__price"' + priceStyle + '>' + esc(catName) + ' \u00b7 ' + money(p.price) + '</span>' +
      '</a>'
    );
  }

  function renderCatalogPage(data) {
    var gridEl = document.getElementById('catalogGrid');
    if (!gridEl) return;
    var chipsEl = document.getElementById('filterChips');
    var searchEl = document.getElementById('catalogSearch');
    var countEl = document.getElementById('catalogCount');
    var emptyEl = document.getElementById('catalogEmpty');
    var params = new URLSearchParams(window.location.search);
    var state = {
      cat: (data.catAlias && data.catAlias[params.get('cat')]) || params.get('cat') || 'all',
      q: params.get('search') || ''
    };
    if (searchEl) searchEl.value = state.q;

    function renderChips() {
      var chips = [{ id: 'all', name: 'All' }].concat(data.categories);
      chipsEl.innerHTML = chips.map(function (c) {
        return '<button type="button" class="filter-chip' + (state.cat === c.id ? ' is-active' : '') + '" data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>';
      }).join('');
      Array.prototype.forEach.call(chipsEl.querySelectorAll('.filter-chip'), function (btn) {
        btn.addEventListener('click', function () {
          state.cat = btn.dataset.cat;
          syncUrl();
          renderChips();
          renderGrid();
        });
      });
    }

    function syncUrl() {
      var p = new URLSearchParams();
      if (state.cat && state.cat !== 'all') p.set('cat', state.cat);
      if (state.q) p.set('search', state.q);
      var qs = p.toString();
      history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : ''));
    }

    function renderGrid() {
      var list = data.products.filter(function (p) {
        var matchesCat = state.cat === 'all' || p.category === state.cat;
        var matchesQ = !state.q || (p.name + ' ' + (p.description || '')).toLowerCase().indexOf(state.q.toLowerCase()) !== -1;
        return matchesCat && matchesQ;
      });
      gridEl.innerHTML = list.map(function (p, i) { return productCardHtml(p, i, data.categories); }).join('');
      if (emptyEl) emptyEl.style.display = list.length ? 'none' : 'block';
      if (countEl) countEl.textContent = list.length + (list.length === 1 ? ' product' : ' products') + (state.cat !== 'all' ? (' in ' + (byId(data.categories, state.cat) ? byId(data.categories, state.cat).name : state.cat)) : '');
    }

    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.q = searchEl.value.trim();
        syncUrl();
        renderGrid();
      });
    }

    renderChips();
    renderGrid();
  }

  // ---------- PRODUCT -> QUOTE FORM PREFILL (index.html, via ?product=) ----------
  function prefillQuoteFromProduct(data) {
    var select = document.getElementById('q-product');
    if (!select) return;
    var params = new URLSearchParams(window.location.search);
    var productId = params.get('product');
    if (!productId) return;
    var product = byId(data.products, productId);
    if (!product) return;
    var cat = byId(data.categories, product.category);
    if (cat) {
      Array.prototype.forEach.call(select.options, function (opt) {
        if (opt.textContent === cat.name) select.value = cat.name;
      });
    }
    setTimeout(function () {
      var quoteSection = document.getElementById('quote');
      if (quoteSection) quoteSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 300);
  }

  // ---------- PROMO BANNERS (homepage only, Firestore `banners` collection) ----------
  function renderBanners(banners) {
    var el = document.getElementById('promoBanners');
    if (!el) return;
    var active = (banners || []).filter(function (b) { return b.active !== false; })
      .sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });
    if (!active.length) { el.style.display = 'none'; el.innerHTML = ''; return; }
    el.style.display = '';
    el.innerHTML = '<div class="wrap promo-banners__track">' + active.map(function (b) {
      return (
        '<a href="#quote" class="promo-banner">' +
          (b.image ? '<img src="' + esc(b.image) + '" alt="' + esc(b.title) + '">' : '') +
          '<div class="promo-banner__text">' +
            '<span class="promo-banner__title">' + esc(b.title) + '</span>' +
            (b.subtitle ? '<span class="promo-banner__subtitle">' + esc(b.subtitle) + '</span>' : '') +
          '</div>' +
        '</a>'
      );
    }).join('') + '</div>';
  }

  // ---------- FOOTER SETTINGS (company info, Firestore `settings/main` doc) ----------
  function renderFooterSettings(settings) {
    if (!settings) return; // no doc yet (or static-file mode) — leave the hardcoded fallback markup as-is
    var listEl = document.getElementById('footerContactList');
    if (listEl) {
      var rows = [];
      if (settings.email) rows.push('<li><a href="mailto:' + esc(settings.email) + '">' + esc(settings.email) + '</a></li>');
      if (settings.phone) rows.push('<li><a href="tel:' + esc(settings.phone.replace(/[^+\d]/g, '')) + '">' + esc(settings.phone) + '</a></li>');
      if (settings.whatsapp) rows.push('<li><a href="https://wa.me/' + esc(settings.whatsapp.replace(/[^\d]/g, '')) + '" target="_blank" rel="noopener">WhatsApp</a></li>');
      if (settings.address) rows.push('<li>' + esc(settings.address) + '</li>');
      if (settings.instagram) rows.push('<li><a href="' + esc(settings.instagram) + '" target="_blank" rel="noopener">Instagram</a></li>');
      if (settings.linkedin) rows.push('<li><a href="' + esc(settings.linkedin) + '" target="_blank" rel="noopener">LinkedIn</a></li>');
      if (rows.length) listEl.innerHTML = rows.join('');
    }
    var companyLineEl = document.getElementById('footerCompanyLine');
    if (companyLineEl && settings.companyName) companyLineEl.textContent = 'A brand by ' + settings.companyName;
  }

  // Merge duplicate categories (e.g. "Backpack" / "Backpacks") into one,
  // and hide categories that have no active products.
  function cleanCatalog(data) {
    var counts = {};
    data.products.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
    var keep = {};
    data.categories.forEach(function (c) {
      var k = normName(c.name);
      if (!keep[k] || (counts[c.id] || 0) > (counts[keep[k].id] || 0)) keep[k] = c;
    });
    var alias = {};
    data.categories.forEach(function (c) { alias[c.id] = keep[normName(c.name)].id; });
    data.products = data.products.map(function (p) {
      return alias[p.category] && alias[p.category] !== p.category ? Object.assign({}, p, { category: alias[p.category] }) : p;
    });
    var merged = {};
    data.products.forEach(function (p) { merged[p.category] = true; });
    data.allCategories = data.categories;
    data.categories = data.categories.filter(function (c) { return keep[normName(c.name)] === c && merged[c.id]; });
    data.catAlias = alias;
    return data;
  }

  function renderAll(data) {
    cleanCatalog(data);
    renderNav(data.categories, data.products);
    renderHero(data.categories);
    renderRail(data.categories);
    renderEdit(data.products, data.categories);
    renderFooter(data.categories);
    renderQuoteOptions(data.categories);
    renderCatalogPage(data);
    prefillQuoteFromProduct(data);
    renderBanners(data.banners);
    renderFooterSettings(data.settings);
    document.dispatchEvent(new CustomEvent('catalog:ready', { detail: data }));
  }

  function loadFromFirestore() {
    return db.collection('categories').get().then(function (catSnap) {
      return db.collection('products').get().then(function (prodSnap) {
        return Promise.all([
          db.collection('banners').get().catch(function () { return { docs: [] }; }),
          db.collection('settings').doc('main').get().catch(function () { return { exists: false }; })
        ]).then(function (extra) {
          var bannerSnap = extra[0], settingsDoc = extra[1];
          var products = prodSnap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); })
            .filter(function (p) { return p.active !== false; }); // hide inactive products from the public site
          return {
            categories: catSnap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }),
            products: products,
            banners: bannerSnap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }),
            settings: settingsDoc.exists ? settingsDoc.data() : null
          };
        });
      });
    });
  }

  function loadFromStaticFile() {
    return fetch('data/catalog.json', { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('catalog.json fetch failed: ' + res.status);
      return res.json();
    });
  }

  window.ExcosoCatalog = {
    load: function () {
      // Prefer live Firestore data (instant admin-panel edits) when
      // js/firebase-config.js has been filled in with a real project;
      // otherwise fall back to the bundled data/catalog.json so the site
      // still works out of the box before Firebase is set up.
      var usesFirestore = typeof firebaseReady !== 'undefined' && firebaseReady && typeof db !== 'undefined' && db;
      var loader = usesFirestore ? loadFromFirestore() : loadFromStaticFile();
      return loader
        .then(function (data) {
          if (!data.categories.length && !data.products.length && usesFirestore) {
            // Firestore is reachable but empty (fresh project) — fall back
            // so the site isn't blank while catalog is still being set up.
            return loadFromStaticFile();
          }
          return data;
        })
        .then(function (data) {
          renderAll(data);
          return data;
        })
        .catch(function (err) {
          console.error('Could not load catalog data:', err);
          // If Firestore failed for some reason, still try the static file
          // once before giving up entirely.
          if (usesFirestore) {
            return loadFromStaticFile().then(function (data) { renderAll(data); return data; }).catch(function (err2) {
              showLoadError(err2);
            });
          }
          showLoadError(err);
        });
    },
    esc: esc,
    money: money,
    variantFor: variantFor,
    byId: byId
  };

  function showLoadError(err) {
    console.error(err);
    var note = document.createElement('div');
    note.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#c7480a;color:#faf7f0;font:600 13px/1.4 sans-serif;padding:10px 16px;z-index:9999;text-align:center;';
    note.textContent = 'Could not load catalog data — if you opened this file directly, serve the folder with a local server instead (see README.md).';
    document.body.appendChild(note);
  }

  window.ExcosoCatalog.load();
})();
