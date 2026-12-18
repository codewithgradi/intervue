
"use client";

interface LandingPageProps {
  nextSectionId: string;
}

const LandingPage = ({ nextSectionId }: LandingPageProps) => {

  // Smoothly scroll to the introduction section.
  const handleScrollDown = () => {
    const nextSection = document.getElementById(nextSectionId);

    nextSection?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <>
      {/* Top announcement bar */}
      <div className="flex h-9 items-center justify-center bg-black px-4 text-center text-[10px] font-medium uppercase tracking-[0.25em] text-white sm:text-xs">
        <nav>Prepare. Practise. Perform.</nav>
      </div>

      {/* Navigation */}
      <header className="relative z-20 flex h-20 items-center justify-between border-b border-neutral-200 bg-white px-6 text-black sm:px-10 lg:px-16">

        <a
          href={`#${nextSectionId}`}
          className="text-xs font-medium uppercase tracking-[0.2em] hover:text-neutral-500"
        >
          Discover
        </a>

        <a
          href="/"
          className="absolute left-1/2 -translate-x-1/2 text-3xl font-light tracking-[0.3em] sm:text-4xl"
        >
          INTERVUE
        </a>

        <a
          href="/login"
          className="text-xs font-medium uppercase tracking-[0.2em] hover:text-neutral-500"
        >
          Log In
        </a>

      </header>

      {/* Main video section */}
      <section
        className="relative flex min-h-[85vh] w-full items-end overflow-hidden bg-black text-white sm:min-h-[90vh]"
        aria-labelledby="intervue-hero-title"
      >

        {/* Background video */}
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/"
          className="absolute inset-0 h-full w-full object-cover"
        >
          <source src="/" type="video/mp4" />
          Your browser does not support the video element.
        </video>

        {/* Dark overlay for readable text */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />

        {/* Hero content */}
        
      </section>

      
    </>
  );
};

export default LandingPage;
