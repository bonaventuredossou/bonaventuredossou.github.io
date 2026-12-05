if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("motion-entered");
        observer.unobserve(entry.target);
      }
    }
  }, {rootMargin: "0px 0px -10% 0px"});

  document.querySelectorAll("[data-motion]").forEach(figure => observer.observe(figure));
}
