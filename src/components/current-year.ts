/**
 * Keeps the year up to date between builds:
 * `<current-year>2026</current-year>`. The text in the HTML is the fallback.
 */
class CurrentYear extends HTMLElement {
  connectedCallback(): void {
    this.textContent = String(new Date().getFullYear());
  }
}

customElements.define("current-year", CurrentYear);
