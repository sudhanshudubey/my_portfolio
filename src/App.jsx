import gsap from "gsap";
import { Dock, Home, MobileNavbar, Navbar, Welcome } from "#components";
import {
  Contact,
  Finder,
  Photos,
  Resume,
  Safari,
  Terminal,
  TextFile,
  ImageFile,
  MobileSafari,
} from "#windows";

import { Draggable } from "gsap/Draggable";
import MobileContact from "#windows/mobile/Contact";
import MobilePhotos from "#windows/mobile/Photos";
import MobileText from "#windows/mobile/file/Text";
import MobileImage from "#windows/mobile/file/Image";
import MobileHome from "#components/mobile/Home";
import MobileResume from "#windows/mobile/Resume";
import MobileFinder from "#windows/mobile/Finder";
import MobileTerminal from "#windows/mobile/Terminal";
import AnimatedWallpaper from "#components/AnimatedWallpaper";
gsap.registerPlugin(Draggable);

// a still of the ASCII wallpaper's opening frame (aurora, t=0), shown until the live wallpaper has drawn its first
// frame and faded in over it (AnimatedWallpaper)
const poster = `url(${import.meta.env.BASE_URL}images/wallpaper-poster.jpg)`;

const App = () => (
  <main style={{ backgroundColor: "#000", backgroundImage: poster, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}>
    <AnimatedWallpaper />
    <Navbar />
    <MobileNavbar />

    <Welcome />
    <Dock />

    <Terminal />
    <MobileTerminal />

    <Safari />
    <MobileSafari />

    <Resume />
    <MobileResume />

    <Finder />
    <MobileFinder />

    <TextFile />
    <MobileText />

    <ImageFile />
    <MobileImage />

    <Contact />
    <MobileContact />

    <Home />
    <MobileHome />

    <Photos />
    <MobilePhotos />
  </main>
);

export default App;
