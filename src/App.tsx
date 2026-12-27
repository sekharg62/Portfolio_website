import { Navbar } from './components/Navbar';
import { GlassHero } from './components/hero/GlassHero';
import { WorkStrip } from './components/sections/WorkStrip';
import { Stats } from './components/sections/Stats';
import { Experience } from './components/sections/Experience';
import { Skills } from './components/sections/Skills';
// Featured Projects section is hidden for now (not deleted) — re-enable the import and <Projects /> below to show it again.
// import { Projects } from './components/sections/Projects';
import { ClientProjects } from './components/sections/ClientProjects';
import { Contact } from './components/sections/Contact';
import { Footer } from './components/Footer';

function App() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <Navbar />
      <main>
        <GlassHero />
        <Stats />
        <WorkStrip />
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
