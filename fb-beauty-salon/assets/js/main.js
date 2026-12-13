/* FB Beauty Salon — progressive enhancement, price menu, guided booking and analytics. */
(function () {
  "use strict";

  const config = window.FB_SALON_CONFIG || {};
  const services = Array.isArray(config.services) ? config.services : [];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const defaultMessage = config.whatsappMessage ||
    "Hi, I'd like to book an appointment at " + (config.businessName || "FB Beauty Salon") + ".";

  function cleanPhone(value) {
    return String(value || "").replace(/[^\d]/g, "");
  }

  function encodeMessage(message) {
    return encodeURIComponent(message).replace(/'/g, "%27");
  }

  function whatsappUrl(message) {
    return "https://wa.me/" + cleanPhone(config.whatsappNumber) + "?text=" + encodeMessage(message || defaultMessage);
  }

  function serviceById(id) {
    return services.find(function (service) { return service.id === id; }) || null;
  }

  function serviceByName(name) {
    return services.find(function (service) { return service.name === name; }) || null;
  }

  function hasPrice(service) {
    return Boolean(service && service.price !== null && service.price !== "" &&
      Number.isFinite(Number(service.price)) && Number(service.price) >= 0);
  }

  function formatPrice(service) {
    if (!hasPrice(service)) return "Price on enquiry";
    const amount = Number(service.price).toLocaleString("en-IN", { maximumFractionDigits: 2 });
    return "₹" + amount + (service.priceMode === "starting" ? " onwards" : "");
  }

  function priceMessageLine(service) {
    if (!hasPrice(service)) return "Price: Please share the current price";
    const label = service.priceMode === "starting" ? "Starting price: " : "Basic price: ";
    return label + formatPrice(service);
  }

  function friendlyDate(value) {
    if (!value) return "";
    const parsed = new Date(value + "T12:00:00");
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  }

  /* ------------------------- Analytics ------------------------- */
  const analyticsId = String(config.analyticsId || "").trim();
  const hasValidGaId = /^G-[A-Z0-9]{6,}$/i.test(analyticsId) && !/X{4,}/.test(analyticsId);
  const debugAnalytics = Boolean(config.analyticsDebug) ||
    new URLSearchParams(window.location.search).has("debugAnalytics");

  if (hasValidGaId && navigator.doNotTrack !== "1") {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", analyticsId, { anonymize_ip: true });

    const gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(analyticsId);
    document.head.appendChild(gaScript);
  }

  function track(eventName, parameters) {
    const detail = Object.assign({
      page_path: window.location.pathname,
      business_name: config.businessName || "FB Beauty Salon"
    }, parameters || {});

    window.dispatchEvent(new CustomEvent("fb:analytics", {
      detail: Object.assign({ event: eventName }, detail)
    }));
    if (typeof window.gtag === "function") window.gtag("event", eventName, detail);
    if (debugAnalytics && window.console) console.info("[FB analytics]", eventName, detail);
  }

  window.FBAnalytics = {
    track: track,
    enabled: hasValidGaId && navigator.doNotTrack !== "1"
  };

  document.addEventListener("click", function (event) {
    const target = event.target.closest("[data-track]");
    if (!target) return;
    const extra = { link_location: target.getAttribute("data-location") || "unknown" };
    const serviceName = target.getAttribute("data-service");
    const serviceId = target.getAttribute("data-service-id");
    const service = serviceById(serviceId) || serviceByName(serviceName);
    if (serviceName || service) extra.service_name = serviceName || service.name;
    if (serviceId) extra.service_id = serviceId;
    if (service) extra.price_visible = hasPrice(service);
    track(target.getAttribute("data-track"), extra);
  });

  /* --------------------- Config-driven content --------------------- */
  document.querySelectorAll("[data-service-price]").forEach(function (node) {
    const service = serviceById(node.getAttribute("data-service-price"));
    if (!service) return;
    node.textContent = formatPrice(service);
    node.classList.toggle("has-price", hasPrice(service));
    const priceBlock = node.closest(".service-price-block");
    if (priceBlock) priceBlock.classList.toggle("has-price", hasPrice(service));
  });

  document.querySelectorAll(".js-whatsapp-link").forEach(function (link) {
    const serviceName = link.getAttribute("data-service");
    const service = serviceById(link.getAttribute("data-service-id")) || serviceByName(serviceName);
    const customMessage = link.getAttribute("data-message");
    let message = defaultMessage;

    if (customMessage) {
      message = defaultMessage + "\n" + customMessage;
    } else if (service) {
      const lines = [defaultMessage, "Service: " + service.name];
      if (hasPrice(service)) {
        lines.push(priceMessageLine(service), "Please confirm the final price and available slot.");
      } else {
        lines.push("Please share the current price and available slots.");
      }
      message = lines.join("\n");
    } else if (serviceName) {
      message = defaultMessage + "\nService: " + serviceName;
    }

    link.href = whatsappUrl(message);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });

  document.querySelectorAll(".js-call-link").forEach(function (link) {
    link.href = "tel:" + String(config.phone || "").replace(/[^\d+]/g, "");
  });

  const textValues = {
    businessName: config.businessName,
    phoneDisplay: config.phoneDisplay,
    whatsappDisplay: config.whatsappDisplay,
    hours: config.hours && config.hours.display,
    email: config.email
  };
  document.querySelectorAll("[data-config-text]").forEach(function (node) {
    const key = node.getAttribute("data-config-text");
    if (textValues[key]) node.textContent = textValues[key];
  });

  document.querySelectorAll(".js-map-link").forEach(function (link) {
    if (config.maps && config.maps.url) link.href = config.maps.url;
  });
  document.querySelectorAll(".js-directions-link").forEach(function (link) {
    if (config.maps && config.maps.directionsUrl) link.href = config.maps.directionsUrl;
  });
  document.querySelectorAll(".js-year").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });

  /* ------------------------- Mobile menu ------------------------- */
  const navToggle = document.querySelector(".nav-toggle");
  const primaryNav = document.getElementById("primary-nav");

  function closeNav(returnFocus) {
    if (!navToggle || !primaryNav) return;
    navToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
    navToggle.querySelector(".nav-toggle-label").textContent = "Menu";
    if (returnFocus) navToggle.focus();
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", function () {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!isOpen));
      primaryNav.classList.toggle("is-open", !isOpen);
      document.body.classList.toggle("nav-open", !isOpen);
      navToggle.querySelector(".nav-toggle-label").textContent = isOpen ? "Menu" : "Close";
    });

    primaryNav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && primaryNav.classList.contains("is-open")) closeNav(true);
    });
    document.addEventListener("click", function (event) {
      if (!primaryNav.classList.contains("is-open")) return;
      if (!event.target.closest(".header-main")) closeNav(false);
    });

    const desktopQuery = window.matchMedia("(min-width: 960px)");
    const handleDesktopChange = function (event) { if (event.matches) closeNav(false); };
    if (typeof desktopQuery.addEventListener === "function") {
      desktopQuery.addEventListener("change", handleDesktopChange);
    } else if (typeof desktopQuery.addListener === "function") {
      desktopQuery.addListener(handleDesktopChange);
    }
  }

  /* ---------------------- Click-to-load map ---------------------- */
  const mapShell = document.querySelector("[data-map-shell]");
  const mapButton = document.querySelector("[data-load-map]");
  if (mapShell && mapButton) {
    mapButton.addEventListener("click", function () {
      if (mapShell.querySelector("iframe")) return;
      const iframe = document.createElement("iframe");
      iframe.src = (config.maps && config.maps.embedUrl) || mapShell.getAttribute("data-map-src");
      iframe.title = "Google Map showing FB Beauty Salon in SR Nagar, Ameerpet";
      iframe.loading = "lazy";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      iframe.allowFullscreen = true;
      iframe.setAttribute("aria-label", "Interactive Google Map for FB Beauty Salon");
      mapShell.appendChild(iframe);
      mapShell.classList.add("is-loaded");
      track("map_embed_load", { link_location: "contact_map" });
    }, { once: true });
  }

  /* ---------------------- Guided 3-step booking ---------------------- */
  const form = document.querySelector("[data-guided-form]");
  if (!form) return;

  const steps = Array.from(form.querySelectorAll("[data-booking-step]"));
  const progressItems = Array.from(document.querySelectorAll("[data-progress-step]"));
  const serviceInputs = Array.from(form.querySelectorAll('input[name="serviceId"]'));
  const dateInput = form.elements.preferredDate;
  const timeInput = form.elements.preferredTime;
  const flexibleInput = form.elements.flexibleSlot;
  const nameInput = form.elements.name;
  const notesInput = form.elements.notes;
  const announcer = document.getElementById("booking-step-announcer");
  const status = document.getElementById("form-status");
  const fallbackLink = document.getElementById("form-fallback-link");
  const stepNames = { 1: "service", 2: "preferred_visit", 3: "details_and_review" };
  const queryServiceId = new URLSearchParams(window.location.search).get("service");
  let currentStep = 1;
  let flowStarted = false;

  const now = new Date();
  const localToday = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateInput.min = localToday;

  function selectedInput() {
    return form.querySelector('input[name="serviceId"]:checked');
  }

  function selectedService() {
    const input = selectedInput();
    if (!input) return null;
    return serviceById(input.value) || {
      id: "not-sure",
      name: input.getAttribute("data-service-name") || "Not sure — please help me choose",
      price: null
    };
  }

  function markFlowStart(source) {
    if (flowStarted) return;
    flowStarted = true;
    const service = selectedService();
    track("booking_flow_start", {
      source: source,
      service_name: service ? service.name : "not_selected"
    });
  }

  function setStepError(step, message) {
    const error = document.getElementById("step-" + step + "-error");
    if (!error) return;
    error.textContent = message || "";
    error.hidden = !message;
  }

  function updateServiceCards() {
    serviceInputs.forEach(function (input) {
      const label = input.closest(".service-choice");
      if (label) label.classList.toggle("is-selected", input.checked);
    });
  }

  function updateFlexibleState() {
    const flexible = flexibleInput.checked;
    dateInput.disabled = flexible;
    timeInput.disabled = flexible;
    dateInput.required = !flexible;
    timeInput.required = !flexible;
    [dateInput, timeInput].forEach(function (input) {
      const field = input.closest(".field");
      if (field) field.classList.toggle("is-disabled", flexible);
    });
    setStepError(2, "");
    updateReview();
  }

  function updateReview() {
    const service = selectedService();
    const reviewService = document.getElementById("review-service");
    const reviewPrice = document.getElementById("review-price");
    const reviewVisit = document.getElementById("review-visit");
    const reviewName = document.getElementById("review-name");
    const summaryService = document.getElementById("summary-service");
    const summaryPrice = document.getElementById("summary-price");

    if (reviewService) reviewService.textContent = service ? service.name : "Not selected";
    if (reviewPrice) {
      reviewPrice.textContent = !service || service.id === "not-sure"
        ? "Salon will guide you"
        : (hasPrice(service) ? formatPrice(service) + " · confirm on WhatsApp" : "Confirm current price on WhatsApp");
    }
    if (reviewVisit) {
      reviewVisit.textContent = flexibleInput.checked
        ? "Flexible — salon to suggest a slot"
        : (dateInput.value ? friendlyDate(dateInput.value) + " · " + (timeInput.value || "Choose a time") : "Not selected");
    }
    if (reviewName) reviewName.textContent = nameInput.value.trim() || "—";
    if (summaryService) summaryService.textContent = service ? service.name : "Choose a service";
    if (summaryPrice) {
      summaryPrice.textContent = service && service.id !== "not-sure"
        ? formatPrice(service)
        : "We’ll help you choose";
    }
  }

  function showStep(step, options) {
    const settings = Object.assign({ scroll: true, focus: true }, options || {});
    currentStep = step;
    steps.forEach(function (fieldset) {
      fieldset.hidden = Number(fieldset.getAttribute("data-booking-step")) !== step;
    });
    progressItems.forEach(function (item) {
      const number = Number(item.getAttribute("data-progress-step"));
      item.classList.toggle("is-active", number === step);
      item.classList.toggle("is-complete", number < step);
      if (number === step) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    updateReview();

    if (announcer) announcer.textContent = "Step " + step + " of 3: " + stepNames[step].replace(/_/g, " ");
    if (settings.focus) {
      const heading = form.querySelector('[data-booking-step="' + step + '"] .step-title');
      if (heading) heading.focus({ preventScroll: true });
    }
    if (settings.scroll) {
      const wrap = form.closest(".guided-booking");
      if (wrap) wrap.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  }

  function validateStep(step) {
    setStepError(step, "");
    if (step === 1 && !selectedInput()) {
      setStepError(1, "Please choose a service, or select “Not sure” so we can help.");
      serviceInputs[0].reportValidity();
      return false;
    }
    if (step === 2 && !flexibleInput.checked) {
      if (!dateInput.value || dateInput.value < dateInput.min) {
        setStepError(2, "Choose today or a future date, or tick “I’m flexible”.");
        dateInput.reportValidity();
        return false;
      }
      if (!timeInput.value) {
        setStepError(2, "Choose a preferred time, or tick “I’m flexible”.");
        timeInput.reportValidity();
        return false;
      }
    }
    if (step === 3 && !nameInput.value.trim()) {
      setStepError(3, "Please enter your name so the salon knows who is booking.");
      nameInput.reportValidity();
      return false;
    }
    return true;
  }

  serviceInputs.forEach(function (input) {
    input.addEventListener("change", function () {
      setStepError(1, "");
      updateServiceCards();
      updateReview();
    });
  });
  flexibleInput.addEventListener("change", updateFlexibleState);
  [dateInput, timeInput].forEach(function (input) {
    input.addEventListener("input", function () { setStepError(2, ""); updateReview(); });
    input.addEventListener("change", function () { setStepError(2, ""); updateReview(); });
  });
  nameInput.addEventListener("input", function () { setStepError(3, ""); updateReview(); });
  form.addEventListener("focusin", function () { markFlowStart(queryServiceId ? "price_menu" : "guided_form"); });

  form.addEventListener("click", function (event) {
    const next = event.target.closest("[data-next-step]");
    if (next) {
      if (!validateStep(currentStep)) return;
      const service = selectedService();
      track("booking_step_complete", {
        step_number: currentStep,
        step_name: stepNames[currentStep],
        service_name: service ? service.name : "not_selected",
        price_visible: service ? hasPrice(service) : false
      });
      showStep(Number(next.getAttribute("data-next-step")));
      return;
    }
    const go = event.target.closest("[data-go-step]");
    if (go) showStep(Number(go.getAttribute("data-go-step")));
  });

  const resetButton = document.getElementById("reset-booking");
  if (resetButton) {
    resetButton.addEventListener("click", function () {
      form.reset();
      if (status) status.hidden = true;
      updateServiceCards();
      updateFlexibleState();
      showStep(1);
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    // Pressing Enter in step 1 or 2 advances just like the Continue button.
    if (currentStep !== 3) {
      if (validateStep(currentStep)) {
        const service = selectedService();
        track("booking_step_complete", {
          step_number: currentStep,
          step_name: stepNames[currentStep],
          service_name: service ? service.name : "not_selected",
          price_visible: service ? hasPrice(service) : false
        });
        showStep(Math.min(3, currentStep + 1));
      }
      return;
    }
    // Validate earlier hidden steps only after making them visible/focusable.
    if (!selectedInput()) { showStep(1, { scroll: true, focus: false }); validateStep(1); return; }
    if (!flexibleInput.checked && (!dateInput.value || dateInput.value < dateInput.min || !timeInput.value)) {
      showStep(2, { scroll: true, focus: false });
      validateStep(2);
      return;
    }
    if (!validateStep(3)) return;

    const service = selectedService();
    const name = nameInput.value.trim();
    const notes = notesInput.value.trim();
    const lines = [defaultMessage, "", "Booking request:", "Service: " + service.name];

    if (service.id === "not-sure") {
      lines.push("Please help me choose the right service and share the price.");
    } else {
      lines.push(priceMessageLine(service));
    }
    if (flexibleInput.checked) {
      lines.push("Preferred visit: I’m flexible — please suggest a convenient date and time.");
    } else {
      lines.push("Preferred date: " + friendlyDate(dateInput.value));
      lines.push("Preferred time: " + timeInput.value);
    }
    lines.push("Name: " + name);
    if (notes) lines.push("Notes: " + notes);
    lines.push("", "Please confirm the appointment availability and final price.", "Sent from the FB Beauty Salon website.");

    const url = whatsappUrl(lines.join("\n"));
    if (fallbackLink) fallbackLink.href = url;
    if (status) status.hidden = false;

    track("booking_step_complete", {
      step_number: 3,
      step_name: stepNames[3],
      service_name: service.name,
      price_visible: hasPrice(service)
    });
    // Names, notes and full WhatsApp URLs are deliberately excluded from analytics.
    track("form_submission", {
      form_name: "guided_whatsapp_booking",
      service_name: service.name,
      price_visible: hasPrice(service),
      flexible_slot: flexibleInput.checked,
      has_preferred_date: Boolean(dateInput.value && !flexibleInput.checked)
    });
    track("whatsapp_click", {
      link_location: "guided_form_review",
      service_name: service.name,
      price_visible: hasPrice(service)
    });

    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (opened) opened.opener = null;
    if (!opened && status && !reduceMotion) status.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  // Deep link from any price-menu card: service is already chosen, so start at visit time.
  const preselectedInput = serviceInputs.find(function (input) { return input.value === queryServiceId; });
  updateFlexibleState();
  if (preselectedInput) {
    preselectedInput.checked = true;
    updateServiceCards();
    showStep(2, { scroll: false, focus: false });
    markFlowStart("price_menu");
  } else {
    showStep(1, { scroll: false, focus: false });
  }
})();
