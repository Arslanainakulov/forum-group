var WHATSAPP_NUMBER = '77019796928';
var MESSAGE = 'Здравствуйте! Хочу поговорить про вход в БЕСЕДУ.';
var href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(MESSAGE);
document.querySelectorAll('.cta-whatsapp').forEach(function (el) {
  el.setAttribute('href', href);
  el.setAttribute('target', '_blank');
  el.setAttribute('rel', 'noopener');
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
