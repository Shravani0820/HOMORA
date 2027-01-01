document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".site-nav");

  if (menuToggle && navigation) {
    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isExpanded));
      menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
      navigation.classList.toggle("is-open", !isExpanded);
    });

    navigation.addEventListener("click", (event) => {
      if (event.target instanceof HTMLAnchorElement && window.matchMedia("(max-width: 900px)").matches) {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
        navigation.classList.remove("is-open");
      }
    });
  }

  if (menuToggle && navigation) {
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && navigation.classList.contains("is-open")) {
        menuToggle.click();
        menuToggle.focus();
      }
    });
  }

  document.querySelectorAll("[data-year]").forEach((year) => {
    year.textContent = String(new Date().getFullYear());
  });

  const filterButtons = document.querySelectorAll(".filter-button");
  const listings = document.querySelectorAll(".listing-card");
  const listingCount = document.querySelector("[data-listing-count]");
  const emptyState = document.querySelector(".empty-state");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.getAttribute("data-filter");
      let visibleCount = 0;

      filterButtons.forEach((filterButton) => {
        const isActive = filterButton === button;
        filterButton.classList.toggle("is-active", isActive);
        filterButton.setAttribute("aria-pressed", String(isActive));
      });

      listings.forEach((listing) => {
        const isVisible = category === "all" || listing.getAttribute("data-category") === category;
        listing.hidden = !isVisible;
        if (isVisible) visibleCount += 1;
      });

      if (listingCount) listingCount.textContent = String(visibleCount);
      if (emptyState) emptyState.hidden = visibleCount !== 0;
    });
  });

  const contactForm = document.querySelector(".contact-form");
  if (contactForm) {
    // "required" alone accepts a value made only of spaces.
    contactForm.querySelectorAll("#name, #message").forEach((field) => {
      field.addEventListener("input", () => {
        const blank = field.value !== "" && field.value.trim() === "";
        field.setCustomValidity(blank ? "Please enter some text." : "");
      });
    });

    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const status = contactForm.querySelector(".form-status");
      if (status) status.textContent = "Thanks for stopping by. This demo doesn’t send or store your note.";
      contactForm.reset();
    });
  }
});
