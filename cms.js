import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  "https://infgtdsdjfxuigptlysz.supabase.co",
  "sb_publishable_exAznldYhzQ66Nkif2Ukyg_aoBusFN7",
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
);

supabase.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") {
    window.location.replace("/admin.html?recovery=1");
  }
});

const byId = (id) => document.getElementById(id);
let content = {};
let language = () => document.documentElement.lang === "ar" ? "ar" : "en";
const safeText = (node, value) => { if (node && typeof value === "string") node.textContent = value; };
const bilingual = (value) => Array.isArray(value) ? (value[language() === "ar" ? 1 : 0] || value[0] || "") : value;

async function loadPublishedContent() {
  const { data, error } = await supabase
    .from("alto_site_content")
    .select("section_key,content")
    .eq("is_published", true);
  if (error) {
    console.warn("ALTO CMS content could not be loaded; showing built-in website content.", error.message);
    return;
  }
  content = Object.fromEntries((data || []).map(row => [row.section_key, row.content || {}]));
  applyContent();
}

function setPageIntro(section) {
  const data = content[section];
  if (!data) return;
  safeText(document.querySelector("#app .pg h1"), data.headline);
  safeText(document.querySelector("#app .pg p"), data.description || data.intro);
}

function applyHome() {
  const hero = content.hero;
  if (hero) {
    safeText(document.querySelector(".hero h1"), hero.headline);
    safeText(document.querySelector(".hero p"), hero.description);
    const buttons = document.querySelectorAll(".hero .ph .btn");
    safeText(buttons[0], hero.primary_cta);
    safeText(buttons[1], hero.secondary_cta);
  }
  const about = content.about;
  const intro = document.querySelector(".hero + .s .w.split");
  if (about && intro) {
    safeText(intro.querySelector("h2"), about.headline);
    const ps = intro.querySelectorAll("p");
    (about.paragraphs || []).slice(0, ps.length).forEach((p, i) => safeText(ps[i], p));
  }
  const services = content.services;
  const serviceSection = [...document.querySelectorAll("#app section.s")].find(s => s.querySelector(".grid.g4"));
  if (services && serviceSection) {
    safeText(serviceSection.querySelector("h2"), services.headline);
    const cards = serviceSection.querySelectorAll(".card");
    (services.items || []).slice(0, cards.length).forEach((item, i) => {
      safeText(cards[i].querySelector("h3"), item.title);
      safeText(cards[i].querySelector("p"), item.description);
    });
  }
  const stats = content.stats;
  if (stats) {
    const statSection = [...document.querySelectorAll("#app section")].find(s => /1983|2023/.test(s.textContent));
    if (statSection) {
      const nodes = statSection.querySelectorAll("[data-stat-value],.stat-value");
      (stats.items || []).slice(0, nodes.length).forEach((item, i) => safeText(nodes[i], item.value));
    }
  }
}

function applyAbout() {
  const data = content.about;
  if (!data) return;
  setPageIntro("about");
  const paragraphs = data.paragraphs || [];
  const nodes = document.querySelectorAll("#app .s .w.split p");
  paragraphs.slice(0, nodes.length).forEach((p, i) => safeText(nodes[i], p));
}

function applyServices() {
  const data = content.services;
  if (!data) return;
  setPageIntro("services");
  const cards = document.querySelectorAll("#app .s .card");
  (data.items || []).slice(0, cards.length).forEach((item, i) => {
    safeText(cards[i].querySelector("h3"), item.title);
    safeText(cards[i].querySelector("p"), item.description);
  });
  applyProcess();
}

function applyProducts() {
  const data = content.products;
  if (!data) return;
  setPageIntro("products");
  safeText(document.querySelector("#app .note"), data.intro);
  const items = data.items || [];
  const aliases = {
    "Lentils & Chickpeas": ["Lentils", "Chickpeas"],
    "Gum Arabic & Hibiscus": ["Gum Arabic", "Hibiscus"],
    "Egyptian Food Products": ["Other Egyptian Food Products", "Tahini", "Sesame Oil", "Peanut Butter"]
  };
  document.querySelectorAll("#app details").forEach(detail => {
    const title = detail.querySelector("summary")?.childNodes?.[0]?.textContent?.trim();
    const item = items.find(x => [x.title, ...(aliases[x.title] || [])]
      .some(name => name && title && name.toLowerCase() === title.toLowerCase()));
    if (item) safeText(detail.querySelector(".db p"), item.description);
  });
}

function applyProcess() {
  const data = content.process;
  if (!data) return;
  const steps = document.querySelectorAll("#app .steps .step");
  (data.items || []).slice(0, steps.length).forEach((item, i) => {
    safeText(steps[i].querySelector("b"), item.number);
    safeText(steps[i].querySelector("h3"), item.title);
    safeText(steps[i].querySelector("p"), item.description);
  });
}

function applyOrigins() {
  const data = content.origins;
  if (!data) return;
  setPageIntro("origins");
  const cols = document.querySelectorAll("#app .s .w.split > .grid > div");
  (data.items || []).slice(0, cols.length).forEach((item, i) => {
    safeText(cols[i].querySelector("h3"), item.title);
    safeText(cols[i].querySelector("p"), item.description);
  });
  const note = document.querySelector("#app .note");
  safeText(note, data.note);
  if (data.note && !note) {
    const grid = document.querySelector("#app .s .w.split > .grid");
    if (grid) {
      const p = document.createElement("p");
      p.className = "note";
      p.textContent = data.note;
      grid.appendChild(p);
    }
  }
}

function applyQuality() {
  const data = content.quality;
  if (!data) return;
  setPageIntro("quality");
  const intro = document.querySelector("#app .s .w > p");
  safeText(intro, data.description);
  const cards = document.querySelectorAll("#app .s .card");
  (data.items || []).slice(0, cards.length).forEach((item, i) => {
    safeText(cards[i].querySelector("h3"), item);
  });
  const note = document.querySelector("#app .s .note");
  safeText(note, data.note);
}

function applyContact() {
  const data = content.contact;
  if (!data) return;
  setPageIntro("contact");
  const links = document.querySelectorAll('#app a[href^="mailto:"]');
  links.forEach(link => {
    const email = data.sales_email || data.email;
    if (email) { link.href = "mailto:" + email; link.textContent = email; }
  });
  const linkedin = document.querySelector('#app a[href*="linkedin.com"]');
  if (linkedin && data.linkedin) linkedin.href = data.linkedin;
  const contactIntro = document.querySelector("#app .s .w.split > div");
  if (contactIntro && (data.email || data.sales_email)) {
    const email = data.sales_email || data.email;
    let emailLink = contactIntro.querySelector('a[data-alto-email="true"]');
    if (!emailLink) {
      emailLink = document.createElement("a");
      emailLink.dataset.altoEmail = "true";
      const p = contactIntro.querySelector("p");
      if (p) { p.appendChild(document.createElement("br")); p.appendChild(emailLink); }
    }
    emailLink.href = "mailto:" + email;
    emailLink.textContent = email;
  }
}

function applyFooter() {
  const data = content.footer;
  if (!data) return;
  const footer = document.querySelector("#ft");
  if (footer) {
    const p = footer.querySelector("p");
    safeText(p, data.tagline);
  }
  const seo = content.seo;
  if (seo) {
    if (seo.title) document.title = seo.title;
    const description = document.querySelector('meta[name="description"]');
    if (description && seo.description) description.content = seo.description;
  }
}

function applyContent() {
  const page = location.hash.replace(/^#/, "").split("-")[0] || "home";
  if (page === "home") applyHome();
  if (page === "about") applyAbout();
  if (page === "what") applyServices();
  if (page === "products") applyProducts();
  if (page === "sourcing") applyOrigins();
  if (page === "quality") applyQuality();
  if (page === "contact") applyContact();
  applyFooter();
}

window.addEventListener("hashchange", () => requestAnimationFrame(applyContent));
loadPublishedContent();
