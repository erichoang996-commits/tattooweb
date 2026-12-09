const page = document.documentElement;
const translations = Array.from(document.querySelectorAll("[data-en]"), element => ({
  element,
  vietnamese: element.innerHTML,
  english: element.dataset.en
}));
const translatedLabels = Array.from(document.querySelectorAll("[data-en-label]"), element => ({
  element,
  vietnamese: element.getAttribute("aria-label"),
  english: element.dataset.enLabel
}));

const navigation = document.querySelector("#navigation");
const menuButton = document.querySelector(".menu-button");
const menuIcon = menuButton.querySelector("use");
const navLinks = Array.from(navigation.querySelectorAll("a"));
const languageButtons = document.querySelectorAll("[data-language]");
const description = document.querySelector('meta[name="description"]');
const vietnameseDescription = description.content;

const gallery = Array.from(document.querySelectorAll("[data-work]"));
const filters = document.querySelectorAll("[data-filter]");
const lightbox = document.querySelector("#lightbox");
const lightboxImage = lightbox.querySelector("img");
const lightboxTitle = lightbox.querySelector("h3");
const previous = lightbox.querySelector(".previous");
const next = lightbox.querySelector(".next");
const booking = document.querySelector("#booking");
const bookingStatus = document.querySelector("#booking-status");
let currentWork;
let bookingResult;

const isEnglish = () => page.lang === "en";

function setMenu(open) {
  navigation.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open
    ? (isEnglish() ? "Close menu" : "Đóng menu")
    : (isEnglish() ? "Open menu" : "Mở menu"));
  menuIcon.setAttribute("href", open ? "assets/icons.svg#x" : "assets/icons.svg#menu");
}

function updateBookingStatus() {
  if (!bookingResult) return;
  bookingStatus.textContent = bookingResult === "copied"
    ? (isEnglish() ? "Request copied." : "Đã sao chép yêu cầu.")
    : (isEnglish() ? "Clipboard access is unavailable." : "Không thể truy cập bảng nhớ tạm.");
  bookingStatus.hidden = false;
}

function setLanguage(language) {
  page.lang = language;
  const english = isEnglish();
  for (const { element, vietnamese, english: translation } of translations) {
    if (english) element.textContent = translation;
    else element.innerHTML = vietnamese;
  }
  for (const { element, vietnamese, english: translation } of translatedLabels) {
    element.setAttribute("aria-label", english ? translation : vietnamese);
  }
  for (const button of languageButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.language === language));
  }
  navigation.setAttribute("aria-label", english ? "Main navigation" : "Điều hướng chính");
  description.content = english
    ? "Custom tattoos in Cà Mau, serving Bạc Liêu and nearby areas in southern Vietnam."
    : vietnameseDescription;
  setMenu(navigation.classList.contains("open"));
  if (currentWork && lightbox.open) showWork(currentWork);
  updateBookingStatus();
  try {
    localStorage.setItem("muc-den-language", language);
  } catch {
    // The switch still works when browser storage is unavailable.
  }
}

let preferredLanguage;
try {
  preferredLanguage = localStorage.getItem("muc-den-language");
} catch {
  preferredLanguage = "vi";
}
setLanguage(preferredLanguage === "en" ? "en" : "vi");
for (const button of languageButtons) {
  button.addEventListener("click", () => setLanguage(button.dataset.language));
}

menuButton.addEventListener("click", () => setMenu(!navigation.classList.contains("open")));
for (const link of navLinks) {
  link.addEventListener("click", () => setMenu(false));
}
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && navigation.classList.contains("open")) {
    setMenu(false);
    menuButton.focus();
  }
});

const ticker = document.querySelector(".ticker-track");
const tickerGroup = document.createElement("div");
tickerGroup.className = "ticker-group";
const styles = ["BLACK & GREY", "FINE LINE", "BLACKWORK", "CUSTOM TATTOO"];
for (const style of [...styles, ...styles]) {
  const label = document.createElement("span");
  label.textContent = style;
  const separator = new Image(17, 17);
  separator.src = "assets/mark.svg";
  separator.alt = "";
  tickerGroup.append(label, separator);
}
ticker.append(tickerGroup, tickerGroup.cloneNode(true));
ticker.parentElement.addEventListener("pointerenter", () => ticker.style.animationPlayState = "paused");
ticker.parentElement.addEventListener("pointerleave", () => ticker.style.animationPlayState = "");

function visibleWorks() {
  return gallery.filter(item => !item.hidden);
}

function showWork(item) {
  currentWork = item;
  const title = item.querySelector("strong").textContent;
  lightboxImage.src = item.querySelector("img").src;
  lightboxImage.alt = title;
  lightboxTitle.textContent = title;
  const singleWork = visibleWorks().length === 1;
  previous.disabled = singleWork;
  next.disabled = singleWork;
}

function moveWork(direction) {
  const items = visibleWorks();
  const index = items.indexOf(currentWork);
  showWork(items[(index + direction + items.length) % items.length]);
}

for (const filter of filters) {
  filter.addEventListener("click", () => {
    for (const button of filters) {
      button.setAttribute("aria-pressed", String(button === filter));
    }
    for (const item of gallery) {
      item.hidden = filter.dataset.filter !== "all" && item.dataset.work !== filter.dataset.filter;
      if (!item.hidden) item.classList.add("visible");
    }
  });
}
for (const item of gallery) {
  item.addEventListener("click", () => {
    showWork(item);
    lightbox.showModal();
  });
}
previous.addEventListener("click", () => moveWork(-1));
next.addEventListener("click", () => moveWork(1));
lightbox.querySelector(".close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", event => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") moveWork(-1);
  if (event.key === "ArrowRight") moveWork(1);
});

booking.addEventListener("submit", async event => {
  event.preventDefault();
  const data = new FormData(booking);
  const fields = [
    [isEnglish() ? "Name" : "Tên", data.get("name").trim()],
    [isEnglish() ? "Style" : "Phong cách", booking.elements.style.selectedOptions[0].text],
    [isEnglish() ? "Tattoo idea" : "Ý tưởng", data.get("idea").trim()]
  ];
  const request = fields.map(([label, value]) => label + ": " + value).join("\n");
  try {
    await navigator.clipboard.writeText(request);
    bookingResult = "copied";
  } catch {
    bookingResult = "unavailable";
  }
  updateBookingStatus();
});

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const reveals = document.querySelectorAll(".reveal");
const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting) {
      target.classList.add("visible");
      observer.unobserve(target);
    }
  }
}, { threshold: 0.12 });

function updateMotion() {
  page.classList.toggle("motion", !motion.matches);
  for (const element of reveals) {
    if (!motion.matches && !element.classList.contains("visible")) observer.observe(element);
    else observer.unobserve(element);
  }
}

const heroImage = document.querySelector(".hero-image");
const studioImage = document.querySelector(".studio-image");
const sections = navLinks.map(link => document.querySelector(link.hash));
let scrollFrame;

function updateScroll() {
  scrollFrame = undefined;
  const pageHeight = page.scrollHeight - innerHeight;
  page.style.setProperty("--progress", pageHeight > 0 ? Math.min(1, Math.max(0, scrollY / pageHeight)) : 0);
  heroImage.style.setProperty("--drift", motion.matches ? "0px" : Math.min(100, scrollY * .19) + "px");
  const studioTop = studioImage.getBoundingClientRect().top;
  const reveal = Math.max(8, Math.min(100, (innerHeight - studioTop) / (innerHeight * .60) * 100));
  studioImage.style.setProperty("--image-reveal", motion.matches ? "100%" : reveal + "%");
  const marker = innerHeight * .42;
  const atBottom = pageHeight > 0 && scrollY >= pageHeight - 4;
  const activeSection = atBottom ? sections.at(-1) : sections.findLast(section => section.getBoundingClientRect().top <= marker) ?? sections[0];
  for (const link of navLinks) {
    const active = link.hash === "#" + activeSection.id;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

function scheduleScrollUpdate() {
  if (scrollFrame === undefined) scrollFrame = requestAnimationFrame(updateScroll);
}

motion.addEventListener("change", () => {
  updateMotion();
  scheduleScrollUpdate();
});
window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
window.addEventListener("resize", scheduleScrollUpdate);
updateMotion();
updateScroll();
document.querySelector("#year").textContent = new Date().getFullYear();
