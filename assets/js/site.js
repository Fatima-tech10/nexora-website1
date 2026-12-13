(() => {
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#site-links');
  const closeMenu = () => {
    if (!menuButton || !menu) return;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.textContent = 'Menu';
    menu.classList.remove('is-open');
  };

  menuButton?.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.textContent = open ? 'Close' : 'Menu';
    menu.classList.toggle('is-open', open);
  });
  menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      const chatPanel = document.querySelector('#chat-panel');
      if (chatPanel && !chatPanel.hidden) setChatOpen(false);
    }
  });

  const navLinks = [...document.querySelectorAll('#site-links a')];
  const navTargets = navLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && navTargets.length) {
    const activeObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          if (link.getAttribute('href') === '#' + entry.target.id) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      });
    }, { rootMargin: '-22% 0px -62% 0px' });
    navTargets.forEach((target) => activeObserver.observe(target));
  }

  const filterButtons = [...document.querySelectorAll('.filter')];
  const cards = [...document.querySelectorAll('#division-cards .division-card')];
  const detailPanel = document.querySelector('#division-detail');
  const detailTitle = detailPanel?.querySelector('h3');
  const detailText = detailPanel?.querySelector('[data-detail-copy]');
  const detailLink = document.querySelector('#detail-contact');
  const contactSelect = document.querySelector('#interest');
  const interestValues = {
    agriculture: 'Agriculture',
    resources: 'Resources and energy',
    business: 'Business intelligence'
  };

  function clearDivisionDetail() {
    if (detailPanel) detailPanel.hidden = true;
    document.querySelectorAll('#division-cards [data-detail]').forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
    });
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const selected = button.dataset.filter;
      filterButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      cards.forEach((card) => {
        card.hidden = selected !== 'all' && card.dataset.category !== selected;
      });
      clearDivisionDetail();
    });
  });

  document.querySelectorAll('#division-cards [data-detail]').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      const card = button.closest('.division-card');
      const alreadyOpen = !detailPanel.hidden && detailTitle.textContent === button.dataset.title;
      clearDivisionDetail();
      if (alreadyOpen) return;
      detailTitle.textContent = button.dataset.title;
      detailText.textContent = button.dataset.detail;
      detailLink.dataset.interest = card.dataset.category;
      detailPanel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      if (!prefersReducedMotion) detailPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });

  document.querySelectorAll('[data-interest]').forEach((link) => {
    link.addEventListener('click', () => {
      const value = interestValues[link.dataset.interest];
      if (value && contactSelect) contactSelect.value = value;
    });
  });

  document.querySelector('#year').textContent = new Date().getFullYear();

  const contactForm = document.querySelector('#contact-form');
  const contactStatus = document.querySelector('#contact-status');
  if (contactForm) {
    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const values = new FormData(contactForm);
      const submit = contactForm.querySelector('button[type="submit"]');
      if (submit?.disabled) return;
      if (submit) submit.disabled = true;
      contactStatus.textContent = 'Sending your inquiry…';
      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: values.get('name'),
            email: values.get('email'),
            interest: values.get('interest'),
            message: values.get('message'),
            company: values.get('company') || '',
            botField: values.get('bot-field') || ''
          })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'The inquiry could not be submitted. Please email Nexora directly.');
        contactStatus.textContent = result.message || 'Your inquiry has been received.';
        contactForm.reset();
      } catch (error) {
        if (location.hostname.endsWith('.github.io')) {
          const subject = `Nexora inquiry: ${values.get('interest') || 'General'}`;
          const body = `Name: ${values.get('name')}\nEmail: ${values.get('email')}\nInterest: ${values.get('interest')}\n\n${values.get('message')}`;
          location.href = `mailto:monijasikandar688@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
          contactStatus.textContent = 'Your email app should open with a draft. Review it and send it to complete your inquiry.';
        } else {
          contactStatus.textContent = error.message || 'The inquiry could not be submitted. Please email Nexora directly.';
        }
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }

  const model = document.querySelector('.model-shell');
  const modelCore = document.querySelector('.orbital-system');
  const pauseModel = document.querySelector('#pause-model');
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let tiltX = 0;
  let tiltY = 0;

  function setTilt() {
    modelCore.style.setProperty('--tilt-x', tiltX + 'deg');
    modelCore.style.setProperty('--tilt-y', tiltY + 'deg');
  }

  function resetModel() {
    tiltX = 0;
    tiltY = 0;
    setTilt();
  }

  if (model && modelCore) {
    model.addEventListener('pointerdown', (event) => {
      if (event.target.closest('button')) return;
      dragging = true;
      startX = event.clientX;
      startY = event.clientY;
      model.setPointerCapture(event.pointerId);
    });
    model.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      tiltY += (event.clientX - startX) * 0.42;
      tiltX = Math.max(-32, Math.min(32, tiltX - (event.clientY - startY) * 0.32));
      startX = event.clientX;
      startY = event.clientY;
      setTilt();
    });
    const stopDragging = () => { dragging = false; };
    model.addEventListener('pointerup', stopDragging);
    model.addEventListener('pointercancel', stopDragging);
    model.addEventListener('keydown', (event) => {
      const movement = 8;
      if (event.key === 'ArrowLeft') tiltY -= movement;
      else if (event.key === 'ArrowRight') tiltY += movement;
      else if (event.key === 'ArrowUp') tiltX = Math.min(32, tiltX + movement);
      else if (event.key === 'ArrowDown') tiltX = Math.max(-32, tiltX - movement);
      else if (event.key === 'Home') resetModel();
      else return;
      event.preventDefault();
      setTilt();
    });
    pauseModel?.addEventListener('click', () => {
      const paused = model.classList.toggle('is-paused');
      pauseModel.setAttribute('aria-pressed', String(paused));
      pauseModel.setAttribute('aria-label', paused ? 'Resume model rotation' : 'Pause model rotation');
      pauseModel.textContent = paused ? '▶' : 'Ⅱ';
    });
    document.querySelector('#reset-model')?.addEventListener('click', resetModel);
  }

  const chatToggle = document.querySelector('#chat-toggle');
  const chatPanel = document.querySelector('#chat-panel');
  const chatClose = document.querySelector('#chat-close');
  const chatForm = document.querySelector('#chat-form');
  const chatInput = document.querySelector('#chat-input');
  const chatMessages = document.querySelector('#chat-messages');
  const chatStatus = document.querySelector('#chat-status');
  const chatSend = document.querySelector('#chat-send');
  const chatSave = document.querySelector('#chat-save');
  const chatHistory = [];
  let chatConversationId = null;
  chatSave?.addEventListener('change', () => {
    if (!chatSave.checked) chatConversationId = null;
  });

  function addChatMessage(text, role) {
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble ' + (role === 'user' ? 'user' : 'bot');
    bubble.textContent = text;
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function setChatOpen(open) {
    chatPanel.hidden = !open;
    chatToggle.setAttribute('aria-expanded', String(open));
    if (open) chatInput.focus();
    else chatToggle.focus();
  }

  chatToggle.addEventListener('click', () => setChatOpen(chatPanel.hidden));
  chatClose.addEventListener('click', () => setChatOpen(false));

  chatForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = chatInput.value.trim();
    if (!message || chatSend.disabled) return;
    chatInput.value = '';
    chatHistory.push({ role: 'user', content: message });
    if (chatHistory.length > 10) chatHistory.splice(0, chatHistory.length - 10);
    addChatMessage(message, 'user');
    chatStatus.textContent = 'Thinking…';
    chatSend.disabled = true;
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: chatHistory,
          saveConversation: Boolean(chatSave?.checked),
          conversationId: chatConversationId || undefined
        })
      });
      let data = {};
      try { data = await response.json(); } catch {}
      if (!response.ok) throw new Error(data.error || 'The assistant is unavailable. Please try again.');
      if (typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new Error('The assistant could not reply. Please try again.');
      }
      chatHistory.push({ role: 'assistant', content: data.reply });
      if (chatHistory.length > 10) chatHistory.splice(0, chatHistory.length - 10);
      if (data.conversationId) chatConversationId = data.conversationId;
      addChatMessage(data.reply, 'assistant');
      chatStatus.textContent = data.saveNotice || (data.saved ? 'This conversation is saved to your account.' : '');
    } catch (error) {
      chatStatus.textContent = error.message || 'Could not reach the assistant. Please try again.';
    } finally {
      chatSend.disabled = false;
      chatInput.focus();
    }
  });

  chatInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      chatForm.requestSubmit();
    }
  });

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));
  } else {
    document.querySelectorAll('.reveal').forEach((element) => element.classList.add('is-visible'));
  }
})();
