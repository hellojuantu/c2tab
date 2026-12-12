<template>
  <section class="about" aria-labelledby="about-title">
    <h2 id="about-title">
      C2Tab
    </h2>
    <p>Less noise. More focus.</p>
    <p>Open your bookmarks, search the web, or ask an AI assistant from your start page.</p>
    <div class="about-links">
      <a href="https://github.com/hellojuantu/c2tab" target="_blank" rel="noopener noreferrer">GitHub</a>
      <a href="/privacy.html">Privacy policy</a>
      <a href="/terms.html">Terms of service</a>
    </div>
  </section>
</template>

<style scoped>
.about {
  width: min(100%, 1050px);
  margin: 0 auto;
  padding-block: 12px 24px;
  color: var(--text-c);
  font-size: 15px;
}

h2 {
  margin: 0 0 8px;
  font-size: 20px;
}

p {
  margin: 0 0 16px;
  color: var(--text-c-1);
  line-height: 1.5;
}

.about-links { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; }

a {
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
