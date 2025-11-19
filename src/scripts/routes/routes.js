import HomePage from "../pages/home/home-page.js";
import AboutPage from "../pages/about/about-page.js";
import LoginPage from "../pages/login/login-page.js";
import RegisterPage from "../pages/register/register-page.js";
import StoryListPage from "../pages/stories/story-list-page.js";
import StoryDetailPage from "../pages/stories/story-detail-page.js";
import AddStoryPage from "../pages/stories/add-story-page.js";
import OfflineStoriesPage from "../pages/offline/offline-stories-page.js"; //

const routes = {
  "/": new HomePage(),
  "/about": new AboutPage(),
  "/login": new LoginPage(),
  "/register": new RegisterPage(),
  "/stories": new StoryListPage(),
  "/story/:id": new StoryDetailPage(),
  "/add": new AddStoryPage(),
  "/offline": new OfflineStoriesPage(), //
};

export default routes;
