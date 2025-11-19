import { StoryDB } from "../../data/story-db.js";

export default class OfflineStoriesPage {
  render() {
    return `
      <section class="offline-stories">
        <h1 tabindex="0">📦 Cerita Offline (IndexedDB)</h1>
        <p>Kelola cerita yang tersimpan di perangkat Anda</p>
        
        <div class="offline-actions">
          <button id="refreshOfflineBtn" class="btn-primary">🔄 Refresh Data</button>
          <button id="clearAllBtn" class="btn-danger">🗑️ Hapus Semua</button>
          <span id="offlineCount" class="story-count"></span>
        </div>

        <div class="search-filter">
          <input 
            type="text" 
            id="searchInput" 
            placeholder="🔍 Cari cerita..." 
            aria-label="Search stories"
          />
          <select id="sortSelect" aria-label="Sort stories">
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="name">Nama A-Z</option>
          </select>
        </div>

        <div id="offlineStoryList" class="story-list"></div>
        <div id="offlineMsg" role="status" aria-live="polite"></div>
      </section>
    `;
  }

  async afterRender() {
    await new Promise((r) => requestAnimationFrame(r));

    const listEl = document.getElementById("offlineStoryList");
    const msgEl = document.getElementById("offlineMsg");
    const countEl = document.getElementById("offlineCount");
    const refreshBtn = document.getElementById("refreshOfflineBtn");
    const clearAllBtn = document.getElementById("clearAllBtn");
    const searchInput = document.getElementById("searchInput");
    const sortSelect = document.getElementById("sortSelect");

    let allStories = [];

    // Load initial data
    await this.loadStories();

    // Event Listeners
    refreshBtn.addEventListener("click", () => this.loadStories());
    clearAllBtn.addEventListener("click", () => this.clearAllStories());
    searchInput.addEventListener("input", (e) =>
      this.filterStories(e.target.value)
    );
    sortSelect.addEventListener("change", (e) =>
      this.sortStories(e.target.value)
    );

    // Functions
    async function loadStories() {
      try {
        msgEl.textContent = "Memuat data...";
        listEl.innerHTML = "<p>Loading...</p>";

        allStories = await StoryDB.getAll();
        countEl.textContent = `📊 Total: ${allStories.length} cerita`;

        if (allStories.length === 0) {
          listEl.innerHTML =
            "<p>Belum ada cerita offline. Buka halaman Stories untuk menyimpan data.</p>";
          msgEl.textContent = "";
          return;
        }

        renderStories(allStories);
        msgEl.textContent = "✅ Data berhasil dimuat";
        setTimeout(() => (msgEl.textContent = ""), 2000);
      } catch (error) {
        console.error("Error loading stories:", error);
        msgEl.textContent = "❌ Gagal memuat data";
        listEl.innerHTML = "<p>Error loading stories</p>";
      }
    }

    async function clearAllStories() {
      if (!confirm("Hapus semua cerita offline? Ini tidak bisa dibatalkan.")) {
        return;
      }

      try {
        await StoryDB.clear();
        allStories = [];
        listEl.innerHTML = "<p>Semua cerita telah dihapus</p>";
        countEl.textContent = "📊 Total: 0 cerita";
        msgEl.textContent = "✅ Semua data berhasil dihapus";
      } catch (error) {
        console.error("Error clearing stories:", error);
        msgEl.textContent = "❌ Gagal menghapus data";
      }
    }

    async function deleteStory(id) {
      if (!confirm("Hapus cerita ini?")) return;

      try {
        await StoryDB.delete(id);
        allStories = allStories.filter((s) => s.id !== id);
        renderStories(allStories);
        countEl.textContent = `📊 Total: ${allStories.length} cerita`;
        msgEl.textContent = "✅ Cerita dihapus";
        setTimeout(() => (msgEl.textContent = ""), 2000);
      } catch (error) {
        console.error("Error deleting story:", error);
        msgEl.textContent = "❌ Gagal menghapus cerita";
      }
    }

    function filterStories(query) {
      const filtered = allStories.filter(
        (s) =>
          s.name?.toLowerCase().includes(query.toLowerCase()) ||
          s.description?.toLowerCase().includes(query.toLowerCase())
      );
      renderStories(filtered);
      msgEl.textContent = `Ditemukan ${filtered.length} cerita`;
      setTimeout(() => (msgEl.textContent = ""), 2000);
    }

    function sortStories(sortType) {
      let sorted = [...allStories];

      switch (sortType) {
        case "newest":
          sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          break;
        case "oldest":
          sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
          break;
        case "name":
          sorted.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
          break;
      }

      renderStories(sorted);
      msgEl.textContent = "✅ Data diurutkan";
      setTimeout(() => (msgEl.textContent = ""), 2000);
    }

    function renderStories(stories) {
      if (stories.length === 0) {
        listEl.innerHTML = "<p>Tidak ada cerita yang cocok</p>";
        return;
      }

      listEl.innerHTML = stories
        .map(
          (story) => `
          <article class="story-item" data-id="${story.id}">
            <img 
              src="${story.photoUrl}" 
              alt="${story.description || ""}" 
              class="story-image"
              loading="lazy"
            />
            <div class="story-info">
              <h3>${story.name || "Unknown"}</h3>
              <p>${story.description || "No description"}</p>
              <small>📅 ${new Date(story.createdAt).toLocaleString(
                "id-ID"
              )}</small>
              ${
                story.lat && story.lon
                  ? `<small>📍 ${story.lat.toFixed(4)}, ${story.lon.toFixed(
                      4
                    )}</small>`
                  : ""
              }
            </div>
            <div class="story-actions">
              <button class="btn-delete" data-id="${
                story.id
              }" aria-label="Hapus cerita ${story.name}">
                🗑️ Hapus
              </button>
            </div>
          </article>
        `
        )
        .join("");

      // Attach delete event listeners
      document.querySelectorAll(".btn-delete").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const id = e.target.dataset.id;
          deleteStory(id);
        });
      });
    }

    // Bind functions to this context
    this.loadStories = loadStories;
    this.clearAllStories = clearAllStories;
    this.filterStories = filterStories;
    this.sortStories = sortStories;
  }
}
