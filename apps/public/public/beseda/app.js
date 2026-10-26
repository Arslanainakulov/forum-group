var WHATSAPP_NUMBER = '77019796928';
var MESSAGE = 'Здравствуйте, Арслан. Я про БЕСЕДУ — хочу поговорить.';
var href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(MESSAGE);
document.querySelectorAll('.cta-whatsapp').forEach(function (el) {
  el.setAttribute('href', href);
});

if ('IntersectionObserver' in window) {
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(function (el) { observer.observe(el); });
}

var stickyCta = document.querySelector('.sticky-cta');
var hero = document.querySelector('.hero');
if (stickyCta && hero && 'IntersectionObserver' in window) {
  var heroPassed = false;
  var ctaVisibleCount = 0;

  var updateStickyCta = function () {
    if (heroPassed && ctaVisibleCount === 0) {
      stickyCta.classList.add('is-visible');
    } else {
      stickyCta.classList.remove('is-visible');
    }
  };

  var heroObserver = new IntersectionObserver(function (entries) {
    heroPassed = !entries[0].isIntersecting && entries[0].boundingClientRect.top < 0;
    updateStickyCta();
  }, { threshold: 0 });
  heroObserver.observe(hero);

  var trackedButtons = document.querySelectorAll('.cta-whatsapp:not(.sticky-cta .cta-whatsapp):not(.nav-write)');
  var ctaObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        ctaVisibleCount++;
      } else {
        ctaVisibleCount = Math.max(0, ctaVisibleCount - 1);
      }
    });
    updateStickyCta();
  }, { threshold: 0.1 });
  trackedButtons.forEach(function (el) { ctaObserver.observe(el); });
}

var navWrite = document.querySelector('.nav-write');
if (navWrite) {
  window.addEventListener('scroll', function () {
    if (window.scrollY > 600 && window.innerWidth > 768) {
      navWrite.classList.add('is-visible');
    } else {
      navWrite.classList.remove('is-visible');
    }
  }, { passive: true });
}
