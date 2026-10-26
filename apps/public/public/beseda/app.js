var WHATSAPP_NUMBER = '77019796928';
var MESSAGE = 'Здравствуйте, Арслан. Прочитал про БЕСЕДУ, хочу поговорить.';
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
