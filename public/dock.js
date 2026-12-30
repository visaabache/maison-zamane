// The two round buttons that stay at hand, bottom right, in the store and on the blog:
// WhatsApp, and back to the top with a gold ring that shows how far down the page you are.
import { clock } from './foot.js';
const $ = s => document.querySelector(s), RING = 151; // length of the ring, in drawing units
let box = null, about = '';

function build() {
  box = document.createElement('div'); box.className = 'dock';
  box.innerHTML = `<button class="up" type="button" tabindex="-1"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><circle class="ring" cx="26" cy="26" r="24" stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/><path d="M26 34V19m-7 7 7-7 7 7"/></svg></button>
<a class="chat" target="_blank" rel="noopener"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg></a>`;
  document.body.append(box);
  $('.up').onclick = () => { scrollTo({ top: 0 }); $('.up').blur(); };
  addEventListener('scroll', move, { passive: true }); addEventListener('resize', move);
}
// about: the watch on the screen, so that the message already names it
export function dock(watch = about) {
  if (!box) build();
  about = watch;
  const link = $('footer a[href*="wa.me/"]'), fr = document.documentElement.lang === 'fr'; if (!link) { box.hidden = true; return; }
  const hello = fr ? (about ? `Bonjour, j’ai une question sur cette montre : ${about}` : 'Bonjour, j’ai une question.') : (about ? `Hello, I have a question about this watch: ${about}` : 'Hello, I have a question.');
  const a = $('.chat'); a.href = link.href.split('?')[0] + '?text=' + encodeURIComponent(hello.replace(/\u00a0/g, ' ')); $('.chat span').textContent = fr ? 'Écrivez-nous' : 'Write to us'; a.setAttribute('aria-label', fr ? 'Écrivez-nous sur WhatsApp' : 'Write to us on WhatsApp');
  $('.up').setAttribute('aria-label', fr ? 'Retour en haut' : 'Back to the top'); move();
}
function move() {
  // the showroom fills the first screens of the store: the way back up comes after it
  const wall = $('#shop:not([hidden]) #collection'), from = wall ? wall.offsetTop + innerHeight * .6 : innerHeight * .8, all = document.documentElement.scrollHeight - innerHeight;
  const on = scrollY > from; box.classList.toggle('far', on); $('.up').tabIndex = on ? 0 : -1;
  $('.ring').style.strokeDashoffset = (RING * (1 - Math.min(1, scrollY / Math.max(1, all)))).toFixed(1);
}
if ($('body.reading')) { dock(); clock(); } // the blog and the other text pages
