/* Image frames follow the shape of the uploaded photo.
   When a product/category photo loads, its frame takes the photo's
   width:height ratio, so the whole image shows without cropping. */
(function () {
  var FRAMES = '.p-card--photo, .rail__item--photo, .product-gallery__main, .product-gallery__thumb,' +
               '.a-gallery__item, .a-uploader__preview, .a-card__thumb';
  function fit(img) {
    if (!img || img.tagName !== 'IMG' || !img.naturalWidth) return;
    var frame = img.closest(FRAMES);
    if (!frame) return;
    var r = img.naturalWidth / img.naturalHeight;
    r = Math.min(Math.max(r, 0.5), 2);           // keep very tall/wide photos sensible
    frame.style.aspectRatio = r.toFixed(4);
    frame.style.height = 'auto';
  }
  document.addEventListener('load', function (e) { fit(e.target); }, true);
  function scan() { document.querySelectorAll('img').forEach(function (i) { if (i.complete) fit(i); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
})();
