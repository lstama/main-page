// For Collapsible
var coll = document.getElementsByClassName("collapsible");
var i;

for (i = 0; i < coll.length; i++) {
  coll[i].addEventListener("click", function() {
    this.classList.toggle("active");
    var content = this.nextElementSibling;
    var leftChild = this.querySelector(".collapsible-left");
    var rightChild = this.querySelector(".collapsible-right");
    if (content.clientHeight) {
      content.style.height = "0";
      rightChild.style.borderBottomRightRadius = "4px"; //right is the first one
      leftChild.style.borderBottomLeftRadius = "4px";
    } else {
      content.style.height = content.scrollHeight + "px";
      rightChild.style.borderBottomRightRadius = "0px"; //right is the first one
      leftChild.style.borderBottomLeftRadius = "0px";
    }
  });
}

// const card = document.getElementById('card');
// const toggleBtn = document.getElementById('toggle');
// const toggleBackBtn = document.getElementById('toggle-back');
// const front = card.querySelector('.front');
// const back = card.querySelector('.back');

// function adjustHeight() {
//   const visible = card.classList.contains('show-back') ? back : front;
//   card.style.height = visible.scrollHeight + 'px';
// }

// toggleBtn.addEventListener('click', () => {
//   card.classList.toggle('show-back');
//   adjustHeight();
// });

// toggleBackBtn.addEventListener('click', () => {
//   card.classList.toggle('show-back');
//   adjustHeight();
// });

// // Initial height
// window.addEventListener('load', adjustHeight);
// window.addEventListener('resize', adjustHeight);

// const ro = new ResizeObserver(() => adjustHeight());
// ro.observe(front);
// ro.observe(back);


const card = document.getElementById('card');
const toggleBtn = document.getElementById('toggle');
const toggleBackBtn = document.getElementById('toggle-back');
const front = card.querySelector('.front');
const back = card.querySelector('.back');

function adjustHeight() {
  const visible = card.classList.contains('show-back') ? back : front;
  card.style.height = visible.scrollHeight + 'px';
}

function animateSwap() {
  const showingBack = card.classList.contains('show-back');
  const current = showingBack ? back : front;
  const next = showingBack ? front : back;

  // Slide out current
  current.classList.add('anim-slide-out');

  current.addEventListener('animationend', () => {
    current.classList.remove('anim-slide-out');
    card.classList.toggle('show-back');
    adjustHeight();

    // Slide in next
    next.classList.add('anim-slide-in');
    next.addEventListener('animationend', () => {
      next.classList.remove('anim-slide-in');
    }, { once: true });
  }, { once: true });
}

toggleBtn.addEventListener('click', animateSwap);
toggleBackBtn.addEventListener('click', animateSwap);


// Adjust on load and resize
window.addEventListener('load', adjustHeight);
window.addEventListener('resize', adjustHeight);

// Observe for internal height changes
const ro = new ResizeObserver(() => adjustHeight());
ro.observe(front);
ro.observe(back);


// Availability probe for non-static projects.
// A homelab service can be behind Cloudflare with a dead tunnel: the link "works"
// but the page never loads. Clicking such a project first loads a tiny image from
// the same host (cache-busted) and only follows the link once that image loads.
const PROBE_TIMEOUT_MS = 4000;

function probeUrl(src) {
  const separator = src.indexOf("?") === -1 ? "?" : "&";
  return src + separator + "probe=" + Date.now();
}

function showOffline(link, status, target) {
  status.textContent = "";
  status.hidden = false;

  const message = document.createElement("span");
  message.textContent = link.textContent.trim() + " looks offline (homelab unreachable). ";

  const openAnyway = document.createElement("a");
  openAnyway.href = target;
  openAnyway.className = "probe-open-anyway";
  openAnyway.textContent = "Open anyway";

  status.appendChild(message);
  status.appendChild(openAnyway);
}

function startProbe(link) {
  const status = document.getElementById(link.dataset.probeStatus);
  const target = link.dataset.probeTarget || link.href;

  link.dataset.probeState = "checking";
  link.setAttribute("aria-busy", "true");
  if (status) {
    status.hidden = true;
    status.textContent = "";
  }

  const probe = new Image();
  let settled = false;

  const timer = window.setTimeout(() => finish(false), PROBE_TIMEOUT_MS);

  function finish(online) {
    if (settled) return;
    settled = true;
    window.clearTimeout(timer);
    probe.onload = null;
    probe.onerror = null;

    // Reset so a later click probes again.
    delete link.dataset.probeState;
    link.removeAttribute("aria-busy");

    if (online) {
      window.location.assign(target);
      return;
    }
    if (status) showOffline(link, status, target);
  }

  probe.onload = () => finish(true);
  probe.onerror = () => finish(false);
  probe.src = probeUrl(link.dataset.probeSrc);
}

// Delegated in the capture phase: the collapsible row handler is attached to the
// row itself, so it would run before a bubble-phase document handler and toggle
// the description on every project click.
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const link = event.target.closest("a[data-probe-src]");
  if (!link) return;

  // Keep the old behaviour: a click on the project name never toggles its description.
  event.stopPropagation();

  // Modifier or non-primary clicks keep native link behaviour (open in new tab/window).
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

  event.preventDefault();

  // Ignores repeated clicks while a probe for this project is still running.
  if (link.dataset.probeState === "checking") return;

  startProbe(link);
}, true);
