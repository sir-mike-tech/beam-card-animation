// Minimal JS: adds keyboard focus outline and stops animation if user toggles reduced motion at runtime.
(function(){
  const cards = document.querySelectorAll('.card');

  // ensure cards are keyboard-focusable and accessible, and toggle active state on click/keyboard
  cards.forEach(c => {
    if (!c.hasAttribute('tabindex')) c.setAttribute('tabindex', '0');
    if (!c.hasAttribute('role')) c.setAttribute('role', 'button');
    if (!c.hasAttribute('aria-pressed')) c.setAttribute('aria-pressed', 'false');

    c.addEventListener('click', () => {
      const isActive = c.classList.toggle('active');
      c.setAttribute('aria-pressed', String(!!isActive));
    });

    c.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const isActive = c.classList.toggle('active');
        c.setAttribute('aria-pressed', String(!!isActive));
      }
    });
  });

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  function updateReducedMotion(){
    // set CSS variable used by CSS animation-play-state if desired
    document.documentElement.style.setProperty('--reduced-motion', mq.matches ? 'paused' : 'running');
  }
  if (mq.addEventListener) mq.addEventListener('change', updateReducedMotion);
  else if (mq.addListener) mq.addListener(updateReducedMotion);
  updateReducedMotion();

  // 3D tilt on mouse / touch move (disabled when prefers-reduced-motion)
  cards.forEach(card => {
    let raf = null;
    let rect = null;
    const strength = 12; // degrees max tilt
    const depth = 18; // translateZ for pop (px)

    function handleMove(clientX, clientY){
      if (mq.matches) return; // respect reduced motion
      rect = rect || card.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      const rotY = (x - 0.5) * strength * 2; // left/right -> rotateY
      const rotX = (0.5 - y) * strength * 2; // up/down -> rotateX
      const tilt = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(${depth}px)`;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        card.style.setProperty('--tilt', tilt);
      });
    }

    function onMouseMove(e){ handleMove(e.clientX, e.clientY); }
    function onTouchMove(e){ if (e.touches && e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY); }

    function reset(){
      cancelAnimationFrame(raf);
      // smoothly reset tilt
      card.style.setProperty('--tilt', 'translateZ(0)');
      rect = null;
    }

    card.addEventListener('mousemove', onMouseMove);
    card.addEventListener('mouseleave', reset);
    card.addEventListener('touchmove', onTouchMove, { passive: true });
    card.addEventListener('touchend', reset);

    // keyboard tilt
    card.addEventListener('keydown', (e) => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();
        const step = 2; // degrees per keypress
        // read current transform degrees (simple parsing) or store in dataset
        const cur = card.dataset.tiltX ? {x:+card.dataset.tiltX, y:+card.dataset.tiltY} : {x:0,y:0};
        if (e.key === 'ArrowUp') cur.x = Math.max(cur.x - step, -30);
        if (e.key === 'ArrowDown') cur.x = Math.min(cur.x + step, 30);
        if (e.key === 'ArrowLeft') cur.y = Math.max(cur.y - step, -30);
        if (e.key === 'ArrowRight') cur.y = Math.min(cur.y + step, 30);
        card.dataset.tiltX = cur.x; card.dataset.tiltY = cur.y;
        card.style.setProperty('--tilt', `perspective(800px) rotateX(${cur.x}deg) rotateY(${cur.y}deg) translateZ(18px)`);
      }
    });
  });

  // cleanup on unload
  function removeAllListeners(){
    // detach listeners if you tracked them, or reload page will clear them; minimal example:
    cards.forEach(card=>{
      card.replaceWith(card.cloneNode(true));
    });
  }
  window.addEventListener('pagehide', removeAllListeners);
  window.addEventListener('beforeunload', removeAllListeners);
})();