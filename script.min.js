// =======================
// GOOGLE ANALYTICS
// =======================
const GA_MEASUREMENT_ID = "G-GZLGC09784";

window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}

// Live domain only, so local and preview visits are not counted.
if (window.location.hostname === "ymeventvendors.ca") {
  const gaScript = document.createElement("script");
  gaScript.async = true;
  gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(gaScript);
  gtag("js", new Date());
  gtag("config", GA_MEASUREMENT_ID);
}

document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]');
  if (link) gtag("event", "contact_click", { method: link.protocol.slice(0, -1) });
});

// =======================
// EmailJS Init
// =======================
const emailJsConfig = window.EMAILJS_CONFIG || {};

(function () {
  // Only init if the EmailJS SDK is loaded on this page
  if (typeof emailjs !== "undefined" && emailJsConfig.publicKey) {
    emailjs.init(emailJsConfig.publicKey);
  }
})();

if (document.querySelector(".mobile-cta-bar")) {
  document.body.classList.add("has-mobile-cta");
}

// =======================
// CONTACT FORM (only if it exists)
// =======================
const contactForm = document.getElementById("contactForm");

if (contactForm) {
  const queryParams = new URLSearchParams(window.location.search);
  const requestedInterest = queryParams.get("interest");

  if (requestedInterest) {
    const interestField = contactForm.querySelector('[name="service_interest"]');
    const inquiryTypeField = contactForm.querySelector('[name="inquiry_type"]');
    const messageField = contactForm.querySelector('[name="message"]');

    if (interestField) interestField.value = requestedInterest;

    if (inquiryTypeField) {
      inquiryTypeField.value = /brand activation/i.test(requestedInterest)
        ? "Brand Activation"
        : "Photo Booth Rental";
    }

    if (messageField && !messageField.value) {
      messageField.value = `I'm interested in ${requestedInterest}.\n\n`;
    }
  }

  // Rentals need a date; other inquiries need a message.
  const syncRequiredFields = () => {
    const isRental = contactForm.elements.inquiry_type.value === "Photo Booth Rental";
    const message = contactForm.elements.message;
    contactForm.elements.event_date.required = isRental;
    message.required = !isRental;
    message.placeholder = isRental
      ? "Guest count, package, or questions (optional)"
      : "Event details, guest count, and package needs";
  };
  contactForm.elements.inquiry_type.addEventListener("change", syncRequiredFields);
  syncRequiredFields();

  // Validate here: mobile Safari can leave the missing field off screen.
  contactForm.noValidate = true;
  const clearFixedFields = () => {
    contactForm.querySelectorAll('[aria-invalid="true"]').forEach((field) => {
      if (field.validity.valid) field.removeAttribute("aria-invalid");
    });
  };
  contactForm.addEventListener("input", clearFixedFields);
  contactForm.addEventListener("change", clearFixedFields);

  contactForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const invalidFields = [...this.elements].filter((field) => !field.validity.valid);
    if (invalidFields.length) {
      invalidFields.forEach((field) => field.setAttribute("aria-invalid", "true"));
      invalidFields[0].scrollIntoView({ block: "center", behavior: "instant" });
      invalidFields[0].reportValidity();
      return;
    }

    const messageField = this.querySelector('[name="message"]');
    if (messageField && !messageField.dataset.contextAdded) {
      const context = [
        ["Inquiry", this.querySelector('[name="inquiry_type"]')?.value],
        ["Interest", this.querySelector('[name="service_interest"]')?.value],
        ["Event date", this.querySelector('[name="event_date"]')?.value],
        ["Location", this.querySelector('[name="event_location"]')?.value],
        ["Heard about us", this.querySelector('[name="referral_source"]')?.value],
      ]
        .filter(([, value]) => value)
        .map(([label, value]) => `${label}: ${value}`)
        .join("\n");

      if (context) {
        messageField.value = `${context}\n\n${messageField.value}`;
        messageField.dataset.contextAdded = "true";
      }
    }

    const btn = this.querySelector('button[type="submit"]');
    if (!btn) return;

    btn.innerHTML = '<strong>Sending <span class="spinner"></span></strong>';
    btn.classList.add("loading");
    btn.disabled = true;

    if (typeof emailjs === "undefined") {
      alert("Email service loading...");
      btn.innerHTML = "Send inquiry";
      btn.classList.remove("loading");
      btn.disabled = false;
      return;
    }

    const serviceID = emailJsConfig.serviceID || "";
    const contactFormTemplateID = emailJsConfig.contactFormTemplateID || "";

    if (!serviceID || !contactFormTemplateID) {
      alert(
        "Email form is not configured yet. Please add your EmailJS config.",
      );
      btn.innerHTML = "Send inquiry";
      btn.classList.remove("loading");
      btn.disabled = false;
      return;
    }

    emailjs.sendForm(serviceID, contactFormTemplateID, this).then(
      (result) => {
        console.log("SUCCESS!", result.text);
        gtag("event", "generate_lead", {
          inquiry_type: this.elements.inquiry_type.value,
        });

        this.reset();
        syncRequiredFields();
        if (messageField) delete messageField.dataset.contextAdded;

        btn.textContent = "Sent";
        btn.style.background = "#13332e";
        btn.style.color = "#ffb000";
        btn.style.fontWeight = "bold";
        btn.classList.remove("loading");
        btn.disabled = false;

        setTimeout(() => {
          btn.textContent = "Send inquiry";
          btn.style.background = "";
          btn.style.color = "#13332e";
          btn.style.fontWeight = "bold";
        }, 3000);

        alert("Thank you! We'll reply within 24 hours.");
      },
      (error) => {
        console.log(error);

        btn.innerHTML = "Error";
        btn.style.fontWeight = "bold";
        btn.style.color = "white";
        btn.style.background = "red";

        alert("Send failed! Try again or email contact@ymeventvendors.ca");

        setTimeout(() => {
          btn.innerHTML = "Send inquiry";
          btn.style.color = "#13332e";
          btn.style.background = "#ffb000";
          btn.classList.remove("loading");
          btn.disabled = false;
        }, 2000);
      },
    );
  });
}

// =======================
// NEWSLETTER FORM (only if it exists)
// =======================
const newsletterForm = document.getElementById("newsletterForm");

if (newsletterForm) {
  newsletterForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const btn = this.querySelector('button[type="submit"]');
    if (!btn) return;

    const originalText = btn.textContent;

    btn.innerHTML = '<strong>Sending <span class="spinner"></span></strong>';
    btn.classList.add("loading");
    btn.disabled = true;

    if (typeof emailjs === "undefined") {
      alert("Loading...");
      btn.innerHTML = originalText;
      btn.classList.remove("loading");
      btn.disabled = false;
      return;
    }

    const serviceID = emailJsConfig.serviceID || "";
    const newsletterTemplateID = emailJsConfig.newsletterTemplateID || "";

    if (!serviceID || !newsletterTemplateID) {
      alert(
        "Newsletter form is not configured yet. Please add your EmailJS config.",
      );
      btn.innerHTML = originalText;
      btn.classList.remove("loading");
      btn.disabled = false;
      return;
    }

    emailjs.sendForm(serviceID, newsletterTemplateID, this).then(
      () => {
        btn.innerHTML = "Subscribed";
        btn.style.fontWeight = "bold";
        btn.style.color = "#ffb000";
        btn.style.background = "#13332e";
        btn.classList.remove("loading");
        btn.disabled = false;

        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.style.fontWeight = "bold";
          btn.style.color = "#13332e";
          btn.style.background = "#ffb000";
        }, 2000);

        this.reset();
      },
      (error) => {
        console.log(error);

        btn.innerHTML = "Error";
        btn.style.fontWeight = "bold";
        btn.style.color = "white";
        btn.style.background = "red";

        alert(
          "Subscription failed! Try again or email contact@ymeventvendors.ca",
        );

        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.style.color = "#13332e";
          btn.style.background = "#ffb000";
          btn.classList.remove("loading");
          btn.disabled = false;
        }, 2000);
      },
    );
  });
}

// =======================
// MOBILE NAV MENU (safe on every page)
// =======================
const menuToggle = document.querySelector(".menu-toggle");
const navMenu = document.querySelector(".nav-menu");
const menuOverlay = document.querySelector(".menu-overlay");
const navLinks = document.querySelectorAll(".nav-link");

function toggleMenu() {
  if (!menuToggle || !navMenu || !menuOverlay) return;
  menuToggle.classList.toggle("active");
  navMenu.classList.toggle("active");
  menuOverlay.classList.toggle("active");
  document.body.classList.toggle("no-scroll");
}

function closeMenu() {
  if (!menuToggle || !navMenu || !menuOverlay) return;
  menuToggle.classList.remove("active");
  navMenu.classList.remove("active");
  menuOverlay.classList.remove("active");
  document.body.classList.remove("no-scroll");
}

function clearCurrentNavState() {
  document
    .querySelectorAll('.nav-link[aria-current], .dropdown-menu a[aria-current]')
    .forEach((link) => link.removeAttribute("aria-current"));
}

function setCurrentNavState(link, value = "page") {
  if (!link) return;
  link.setAttribute("aria-current", value);
}

function getNormalizedPathname() {
  const segments = window.location.pathname.split("/").filter(Boolean);
  const last = segments[segments.length - 1] || "index.html";
  const parent = segments[segments.length - 2] || "";

  if (parent === "blog") {
    return `blog/${last}`;
  }

  return last;
}

function updatePageNavState() {
  clearCurrentNavState();

  const currentPath = getNormalizedPathname();
  const currentLinks = Array.from(document.querySelectorAll(".nav-link"));
  const dropdownLinks = Array.from(document.querySelectorAll(".dropdown-menu a"));
  const locationTrigger = document.querySelector(
    '.dropdown:first-of-type > .nav-link',
  );
  const moreTrigger = document.querySelector(
    '.dropdown:last-of-type > .nav-link',
  );

  const directMatch = currentLinks.find((link) => {
    const href = link.getAttribute("href");
    if (!href || href === "#") return false;
    return href.split("#")[0] === currentPath;
  });

  if (directMatch && currentPath !== "index.html") {
    setCurrentNavState(directMatch);
    return;
  }

  const locationPages = new Set([
    "barrie.html",
    "toronto.html",
    "vaughan.html",
    "brampton.html",
    "mississauga.html",
  ]);
  const morePages = new Set([
    "about.html",
    "blog/index.html",
    "faq.html",
    "contact.html",
  ]);

  const currentDropdownLink = dropdownLinks.find((link) => {
    const href = link.getAttribute("href");
    return href === currentPath;
  });

  if (currentDropdownLink) {
    setCurrentNavState(currentDropdownLink);
  }

  if (locationPages.has(currentPath)) {
    setCurrentNavState(locationTrigger);
    return;
  }

  if (morePages.has(currentPath)) {
    setCurrentNavState(moreTrigger);
    return;
  }

  if (currentPath === "index.html") {
    updateSectionNavState();
  }
}

function updateSectionNavState() {
  if (getNormalizedPathname() !== "index.html") return;

  const sectionLinks = Array.from(
    document.querySelectorAll('.nav-link[href^="#"]:not([href="#"])'),
  );
  if (sectionLinks.length === 0) return;

  const activeSectionLink = sectionLinks.find((link) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return false;
    const rect = target.getBoundingClientRect();
    return rect.top <= 140 && rect.bottom >= 140;
  });

  document
    .querySelectorAll('.nav-link[href^="#"]')
    .forEach((link) => link.removeAttribute("aria-current"));

  if (activeSectionLink) {
    setCurrentNavState(activeSectionLink);
  }
}

if (menuToggle && navMenu && menuOverlay) {
  menuToggle.addEventListener("click", toggleMenu);
  menuOverlay.addEventListener("click", closeMenu);
}

updatePageNavState();
window.addEventListener("scroll", updateSectionNavState, { passive: true });

// Smooth-scroll ONLY for same-page hash links (#section)
navLinks.forEach((link) => {
  link.addEventListener("click", function (e) {
    const href = this.getAttribute("href");

    // Allow normal navigation for links like:
    // "index.html", "index.html#services", "https://..."
    if (!href || !href.startsWith("#")) {
      closeMenu();
      return;
    }

    const target = document.querySelector(href);
    if (!target) return;

    e.preventDefault();
    closeMenu();

    setTimeout(() => {
      const navHeight = 80;
      const targetPosition =
        target.getBoundingClientRect().top + window.pageYOffset - navHeight;

      window.scrollTo({
        top: targetPosition,
        behavior: "smooth",
      });
    }, 300);
  });
});

// =======================
// FIX HASH SCROLL OFFSET ON PAGE LOAD (cross-page links)
// =======================
if (window.location.hash) {
  // Wait for the page to fully render, then re-scroll with navbar offset
  window.addEventListener("load", function () {
    setTimeout(function () {
      var target = document.querySelector(window.location.hash);
      if (target) {
        var navHeight = 100;
        var targetPosition =
          target.getBoundingClientRect().top + window.pageYOffset - navHeight;
        window.scrollTo({ top: targetPosition, behavior: "smooth" });
      }
    }, 100);
  }, { once: true });
}

// =======================
// MOBILE DROPDOWN TOGGLE (only if dropdown exists)
// =======================
document.querySelectorAll(".dropdown > .nav-link").forEach((link) => {
  link.addEventListener("click", function (e) {
    if (window.innerWidth <= 768) {
      e.preventDefault();
      this.parentElement.classList.toggle("active");
    }
  });
});

// =======================
// MOBILE BACKDROP DECK (index page)
// =======================
const backdropDeck = document.querySelector(".backdrop-grid");

if (backdropDeck) {
  const mobileDeckQuery = window.matchMedia("(max-width: 768px)");
  let startX = 0;
  let startY = 0;
  let isAnimating = false;

  const getCards = () =>
    Array.from(backdropDeck.querySelectorAll(".backdrop-item"));

  function updateDeckClasses() {
    const cards = getCards();

    cards.forEach((card, index) => {
      card.classList.remove(
        "deck-top",
        "deck-second",
        "deck-third",
        "deck-rest",
        "swipe-out-left",
        "swipe-out-right",
        "swipe-in-right",
      );

      if (index === 0) {
        card.classList.add("deck-top");
      } else if (index === 1) {
        card.classList.add("deck-second");
      } else if (index === 2) {
        card.classList.add("deck-third");
      } else {
        card.classList.add("deck-rest");
      }
    });
  }

  function cycleTopCard(direction) {
    if (!mobileDeckQuery.matches || isAnimating) return;

    const cards = getCards();
    if (cards.length < 2) return;

    if (direction > 0) {
      const previousCard = cards[cards.length - 1];
      backdropDeck.insertBefore(previousCard, cards[0]);
      updateDeckClasses();

      const incomingTopCard = backdropDeck.querySelector(
        ".backdrop-item.deck-top",
      );
      if (incomingTopCard) {
        incomingTopCard.classList.add("swipe-in-right");
        incomingTopCard.addEventListener(
          "animationend",
          () => {
            incomingTopCard.classList.remove("swipe-in-right");
          },
          { once: true },
        );
      }

      return;
    }

    const topCard = cards[0];
    const directionClass = "swipe-out-left";

    isAnimating = true;
    topCard.classList.add(directionClass);

    const onAnimationComplete = (event) => {
      if (event.propertyName !== "transform") return;

      topCard.removeEventListener("transitionend", onAnimationComplete);
      topCard.classList.remove(directionClass);
      backdropDeck.appendChild(topCard);
      updateDeckClasses();
      isAnimating = false;
    };

    topCard.addEventListener("transitionend", onAnimationComplete);
  }

  function handleTouchStart(event) {
    if (!mobileDeckQuery.matches) return;

    const firstTouch = event.touches[0];
    if (!firstTouch) return;

    startX = firstTouch.clientX;
    startY = firstTouch.clientY;
  }

  function handleTouchEnd(event) {
    if (!mobileDeckQuery.matches || isAnimating) return;

    const endTouch = event.changedTouches[0];
    if (!endTouch) return;

    const deltaX = endTouch.clientX - startX;
    const deltaY = endTouch.clientY - startY;

    if (Math.abs(deltaX) < 45 || Math.abs(deltaX) < Math.abs(deltaY)) return;

    cycleTopCard(deltaX < 0 ? -1 : 1);
  }

  function handleDeckTap(event) {
    if (!mobileDeckQuery.matches || isAnimating) return;

    const topCard = backdropDeck.querySelector(".backdrop-item.deck-top");
    if (!topCard) return;

    const bounds = topCard.getBoundingClientRect();
    const tapX = event.clientX;
    const relativeX = tapX - bounds.left;

    if (relativeX <= bounds.width * 0.35) {
      cycleTopCard(1);
      return;
    }

    if (relativeX >= bounds.width * 0.65) {
      cycleTopCard(-1);
    }
  }

  function initializeBackdropDeck() {
    if (mobileDeckQuery.matches) {
      updateDeckClasses();
    } else {
      getCards().forEach((card) => {
        card.classList.remove(
          "deck-top",
          "deck-second",
          "deck-third",
          "deck-rest",
          "swipe-out-left",
          "swipe-out-right",
          "swipe-in-right",
        );
      });
    }
  }

  backdropDeck.addEventListener("touchstart", handleTouchStart, {
    passive: true,
  });
  backdropDeck.addEventListener("touchend", handleTouchEnd, { passive: true });
  backdropDeck.addEventListener("click", handleDeckTap);
  mobileDeckQuery.addEventListener("change", initializeBackdropDeck);
  initializeBackdropDeck();
}

// =======================
// HOMEPAGE BLOG PREVIEW SORT (newest first)
// =======================
const blogPreviewGrid = document.querySelector(".blog-preview .grid");

if (blogPreviewGrid) {
  const previewCards = Array.from(
    blogPreviewGrid.querySelectorAll(".blog-preview-card"),
  );

  previewCards
    .sort((firstCard, secondCard) => {
      const firstDate = Date.parse(firstCard.dataset.published || "1970-01-01");
      const secondDate = Date.parse(
        secondCard.dataset.published || "1970-01-01",
      );

      return secondDate - firstDate;
    })
    .forEach((card) => {
      blogPreviewGrid.appendChild(card);
    });
}

// =======================
// BENTO GALLERY (CSS Grid Based)
// =======================
const bentoGalleryContainer = document.getElementById("bentoGallery");

if (bentoGalleryContainer) {
  // Modal elements
  const modalOverlay = document.getElementById("bentoModalOverlay");
  const modalImage = document.getElementById("bentoModalImage");
  const modalClose = document.getElementById("bentoModalClose");

  // Open modal — show full-quality jpg on expand
  function openModal(item) {
    modalImage.src = item.dataset.full;
    modalImage.alt = item.querySelector("img").alt;
    modalOverlay.classList.add("active");
  }

  // Close modal
  function closeModal() {
    modalOverlay.classList.remove("active");
  }

  // Gallery item interactions — use delegation so elements exist when handler fires
  bentoGalleryContainer.addEventListener("click", (e) => {
    const item = e.target.closest(".bento-item");
    if (!item) return;
    openModal(item);
  });

  bentoGalleryContainer.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const item = e.target.closest(".bento-item");
    if (!item) return;
    e.preventDefault();
    openModal(item);
  });

  // Modal close handlers
  modalClose.addEventListener("click", closeModal);
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) {
      closeModal();
    }
  });

  // Keyboard close (Escape)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalOverlay.classList.contains("active")) {
      closeModal();
    }
  });
}
