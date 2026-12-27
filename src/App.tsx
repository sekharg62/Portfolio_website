import { useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { GlassHero } from './components/hero/GlassHero';
// The "Selected work" strip is hidden (not deleted): re-enable this import and <WorkStrip /> below to show it again.
// import { WorkStrip } from './components/sections/WorkStrip';
import { Stats } from './components/sections/Stats';
import { Experience } from './components/sections/Experience';
import { Skills } from './components/sections/Skills';
// Featured Projects section is hidden for now (not deleted) — re-enable the import and <Projects /> below to show it again.
// import { Projects } from './components/sections/Projects';
import { ClientProjects } from './components/sections/ClientProjects';
import { Creative } from './components/sections/Creative';
import { Contact } from './components/sections/Contact';
import { Footer } from './components/Footer';

function App() {
  // Links like /#creative arrive before React has drawn the section, so jump to it here.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />
      <main>
        <GlassHero />
        <Stats />
        {/* <WorkStrip /> */}
        <Creative />
        <Experience />
        <Skills />
        {/* <Projects /> */}
        <ClientProjects />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

export default App;
