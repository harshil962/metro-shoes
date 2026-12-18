function startAboutUs() {
    document.querySelectorAll('.about-us__stats:not([data-ready])').forEach((stats) => {
        stats.dataset.ready = 'true';

        stats.querySelectorAll('.about-us__number').forEach((el) => {
            const final = el.textContent.trim();          // e.g. "120K+"
            const match = final.match(/^(\d+)(.*)$/);     // number + suffix
            if (!match) return;

            const target = Number(match[1]);
            let suffix = match[2];
            if (/k/i.test(suffix)) suffix = 'K';          // show 5K, 10K...

            const values = [];
            for (let i = 5; i < target; i += 5) values.push(i + suffix);
            values.push(final);

            el.innerHTML = `<span class="about-us__track">${values
                .map((value) => `<span>${value}</span>`)
                .join('')}</span>`;
        });

        stats.classList.add('is-waiting');

        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;

            stats.classList.add('is-visible');
            stats.querySelectorAll('.about-us__track').forEach((track) => {
                track.style.transform = `translateY(-${(track.children.length - 1) * 1.2}em)`;
            });
            observer.disconnect();
        }, { threshold: 0.5 });

        observer.observe(stats);
    });
}

startAboutUs();
document.addEventListener('shopify:section:load', startAboutUs);


function startReveal() {
    document.querySelectorAll('.about-us:not([data-reveal])').forEach((section) => {
        section.dataset.reveal = 'true';
        section.classList.add('is-waiting');

        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            section.classList.add('is-visible');
            observer.disconnect();
        }, { threshold: 0.2 });

        observer.observe(section);
    });
}

startReveal();
document.addEventListener('shopify:section:load', startReveal);