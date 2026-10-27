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
