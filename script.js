// Simple moveButton utility (not used when No is floating)
function moveButton(button) {
	const parent = button.parentElement;
	if (!parent) return;
	const parentRect = parent.getBoundingClientRect();
	const btnRect = button.getBoundingClientRect();
	const maxX = Math.max(0, parentRect.width - btnRect.width - 10);
	const maxY = Math.max(0, parentRect.height - btnRect.height - 10);
	const x = Math.random() * maxX;
	const y = Math.random() * maxY;
	button.style.position = 'absolute';
	button.style.left = x + 'px';
	button.style.top = y + 'px';
}

// Accept proposal - triggered by Yes button (passes the button element)
function acceptProposal(button) {
	const confettiContainer = document.getElementById('confetti');
	if (confettiContainer) {
		for (let i = 0; i < 60; i++) {
			const confetti = document.createElement('div');
			confetti.className = 'confetti-piece';
			confetti.style.left = (10 + Math.random() * 80) + '%';
			confetti.style.backgroundColor = ['#e50914', '#ffb3ba', '#ff69b4', '#ff1493'][Math.floor(Math.random() * 4)];
			confetti.style.setProperty('--tx', (Math.random() - 0.5) * 300 + 'px');
			confettiContainer.appendChild(confetti);
			setTimeout(() => confetti.remove(), 3500);
		}
	}

	// disable Yes button to prevent repeated clicks
	if (button) {
		button.disabled = true;
		button.style.opacity = '0.6';
		button.style.cursor = 'default';
	}

	// Add love and promise popup box
	const popup = document.createElement('div');
	popup.className = 'promise-popup';
	popup.innerHTML = `
		<h3>My Promise</h3>
		<p>I promise to love you, to stand by you, and to build a life of joy together.</p>
		<button id="closePromise" class="btn-start">Close</button>
	`;
	document.body.appendChild(popup);

	// center popup and show
	setTimeout(()=> popup.classList.add('show'), 20);

	document.getElementById('closePromise').addEventListener('click', ()=>{
		popup.classList.remove('show');
		setTimeout(()=> popup.remove(), 300);
	});

	// Also append inline promise message inside proposal area
	const proposal = document.querySelector('.proposal-message');
	if (proposal) {
		const msg = document.createElement('div');
		msg.className = 'inline-promise';
		msg.innerHTML = `
			<h4>Forever Starts Now</h4>
			<p>I will always choose you — today, tomorrow, forever.</p>
		`;
		proposal.appendChild(msg);
	}
}

// Make No button appear clickable, but ignore clicks and show playful feedback
(function(){
	const noBtn = document.getElementById('noBtn');
	if (!noBtn) return;
	noBtn.addEventListener('click', (e) => {
		e.preventDefault();
		e.stopPropagation();
		// play a small shake animation as feedback
		noBtn.classList.remove('shake');
		void noBtn.offsetWidth;
		noBtn.classList.add('shake');
	});
})();

// Smooth scroll behavior for all links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
	anchor.addEventListener('click', function (e) {
		e.preventDefault();
		const target = document.querySelector(this.getAttribute('href'));
		if (target) target.scrollIntoView({ behavior: 'smooth' });
	});
});

// Add observer for fade-in animations as user scrolls
const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -100px 0px' };
const observer = new IntersectionObserver((entries) => { entries.forEach(entry => { if (entry.isIntersecting) entry.target.style.opacity = '1'; }); }, observerOptions);
document.querySelectorAll('.timeline-item').forEach(item => observer.observe(item));

// Envelope overlay behaviour
document.addEventListener('DOMContentLoaded', () => {
	const overlay = document.getElementById('envelopeOverlay');
	const envelope = document.getElementById('envelope');
	const flap = document.getElementById('envelopeFlap');
	const enterBtn = document.getElementById('enterSiteBtn');

	// If overlay missing, nothing to do
	if (!overlay || !envelope || !flap) return;

	// Ensure the flap opens when tapped/clicked
	flap.addEventListener('click', () => {
		envelope.classList.add('open');
		// after flap animation, trigger the commitment intro words
		setTimeout(() => {
			try { if (window.playIntro) window.playIntro(); } catch(e){}
		}, 700);
	});

	// Enter site after reading the letter
	if (enterBtn) enterBtn.addEventListener('click', () => {
		// close overlay with fade
		overlay.style.transition = 'opacity 0.45s ease';
		overlay.style.opacity = '0';
		setTimeout(() => { overlay.remove(); window.scrollTo({ top: document.querySelector('.timeline').offsetTop || 0, behavior: 'smooth' }); }, 480);
	});

	// also open flap on any key or touchstart for accessibility
	overlay.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') envelope.classList.add('open'); });
	overlay.addEventListener('touchstart', () => {}, { passive: true });
});


