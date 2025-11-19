import { fetchStories } from "../../data/api.js";
import { initMap, addMarkersToMap } from "../../utils/map-utils.js";

export default class StoryListPage {
  render() {
    return `
      <section>
      <h1>Stories</h1>
      <h2>Cerita Terbaru</h2>
       
        <div class="layout">
          <div id="storyList" class="list" role="region" aria-label="Daftar cerita">Loading...</div>
          <div id="storyMap" class="map" role="region" aria-label="Peta cerita"></div>
        </div>
      </section>
    `;
  }

  async afterRender() {
    const listEl = document.getElementById("storyList");
    const mapEl = document.getElementById("storyMap");
    listEl.innerHTML = "Loading stories...";
    try {
      const res = await fetchStories({ page: 1, size: 50, location: 1 });
      const stories = res.listStory || [];
      if (!stories.length) {
        listEl.innerHTML = "<p>No stories with location</p>";
      } else {
        listEl.innerHTML = stories
          .map(
            (s, idx) => `
          <article class="story-item" tabindex="0" data-id="${
            s.id
          }" data-idx="${idx}">
            <img src="${s.photoUrl}" alt="${s.description || ""}" />
            <h3>${s.name}</h3>
            <p>${s.description?.slice(0, 120) || ""}</p>
            <a href="#/story/${s.id}">Detail</a>
          </article>
        `
          )
          .join("");
      }

      const map = initMap(mapEl, { center: [0, 0], zoom: 2 });
      const markers = addMarkersToMap(map, stories);

      listEl.querySelectorAll(".story-item").forEach((item, idx) => {
        item.addEventListener("click", () => {
          if (markers[idx]) {
            markers[idx].openPopup();
            map.setView(markers[idx].getLatLng(), 10);
          }
        });
        item.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") item.click();
        });
      });
    } catch (err) {
      listEl.innerHTML = "<p>Failed to load stories: " + err.message + "</p>";
    }
  }
}
